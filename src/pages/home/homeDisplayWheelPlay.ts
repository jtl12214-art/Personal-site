import { gsap } from '@/hooks/useGsapScrollTrigger';
import {
  homeDiagRecord,
  homeDiagRecordCommittedSegment,
  homeDiagRecordWheelTimeRegression,
  isHomeSceneDiagEnabled,
} from './homeSceneDiagnostics';
import type { createHomePinOrchestrator, HomePinSession } from './sectionScrollPin';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

const MAX_WHEEL_PIXELS_PER_EVENT = 360;
const WHEEL_RESPONSIVENESS = 0.05;
const MIN_VISUAL_COMPLETE_SEC = 5;
const VALUE_LERP_TAU_MS = 340;
const TIMELINE_PLAYBACK_RATE = 1.12;
const SEGMENT_DONE_EPS_SEC = 0.035;
const PROGRESS_COMPLETE_EPS = 0.008;

function segmentAutoDebugEnabled(): boolean {
  try {
    return localStorage.getItem('rvSegmentAutoDebug') === '1';
  } catch {
    return false;
  }
}

export type SegmentWheelProgressOptions = {
  orchestrator: Orchestrator;
  sessionId: HomePinSession;
  timeline: gsap.core.Timeline;
  segmentEndTimes: number[];
  completeAtTime: number;
  /** 핀 직후 첫 구간 자동 커밋 (TRUST GROUP 01) */
  autoCommitFirstSegment?: boolean;
  /** 구간 모션 완료 후 다음 구간까지 자동 대기(ms). SCENE 03·04 전용 */
  segmentAutoDwellMs?: number;
  /** 지정 세그먼트만 타임라인 선형 실시간 재생 (스크럽 ease 제외). DISPLAY GROUP 03 등 */
  segmentRealtimeSpans?: Array<{ segmentIndex: number; fromSec: number; toSec: number }>;
  onSessionComplete: () => void;
  onCancelled?: () => void;
};

export type DisplayWheelProgressOptions = SegmentWheelProgressOptions;

function playedSegmentIndex(timelineSec: number, segmentEndTimes: number[]): number {
  let idx = -1;
  for (let i = 0; i < segmentEndTimes.length; i++) {
    if (timelineSec >= segmentEndTimes[i] - SEGMENT_DONE_EPS_SEC) idx = i;
  }
  return idx;
}

/** 구간 내 진행(0~1)에 따른 target 자동 재생 배율 — 시작·끝에서 급격한 변화 완화 */
function segmentPlaybackEase(localProgress: number): number {
  let factor = 1;
  if (localProgress < 0.12) {
    factor = 0.45 + (localProgress / 0.12) * 0.55;
  }
  if (localProgress > 0.82) {
    const tail = (localProgress - 0.82) / 0.18;
    factor = Math.min(factor, 1 - tail * 0.55);
  }
  return Math.max(0.35, factor);
}

export function attachDisplayWheelPlay(options: SegmentWheelProgressOptions): { detach: () => void } {
  const diagScene = options.sessionId === 'trust' ? 'trust' : 'display';
  let detached = false;
  let sessionEnded = false;
  let lastFrame = performance.now();
  let lastAppliedTime = -1;
  let committedSegment = options.autoCommitFirstSegment ? 0 : -1;
  let dwellTimerId: ReturnType<typeof window.setTimeout> | null = null;
  let dwelling = false;
  let skipDwellPending = false;
  let segmentCompletionHandled = -1;
  let segmentPlaybackBoostFrames = 0;
  let realtimeSegment = -1;
  let realtimeTween: gsap.core.Tween | null = null;
  const segmentAutoDwell =
    options.segmentAutoDwellMs !== undefined && options.segmentAutoDwellMs >= 0
      ? options.segmentAutoDwellMs
      : null;
  const debugAuto = segmentAutoDebugEnabled();
  const debugScene = options.sessionId;

  const logAuto = (message: string, detail?: Record<string, unknown>) => {
    if (!debugAuto) return;
    const payload = {
      scene: debugScene,
      t: Math.round(performance.now()),
      seg: committedSegment,
      tl: Number(lastAppliedTime.toFixed(3)),
      ...detail,
    };
    console.log(`[rv-segment-auto] ${message}`, payload);
  };

  const totalDuration = Math.max(options.timeline.duration(), 0.001);
  const completeProgress = Math.min(1, options.completeAtTime / totalDuration);
  const segmentEndTimes = options.segmentEndTimes.filter((t) => t > 0 && t <= options.completeAtTime);
  if (segmentEndTimes.length === 0) {
    segmentEndTimes.push(options.completeAtTime);
  }

  const segmentTargetRate = TIMELINE_PLAYBACK_RATE / totalDuration;
  const maxVisualProgressPerSec = Math.max(
    completeProgress / MIN_VISUAL_COMPLETE_SEC,
    segmentTargetRate * 1.05,
  );

  const progress = { value: 0, target: 0 };

  const segmentStartProgress = (segmentIndex: number) => {
    if (segmentIndex <= 0) return 0;
    return segmentEndTimes[segmentIndex - 1] / totalDuration;
  };

  const playbackCeilingProgress = () => {
    if (committedSegment < 0) return 0;
    const endSec = segmentEndTimes[committedSegment];
    return Math.min(completeProgress, endSec / totalDuration);
  };

  const segmentEndProgress = (segIndex: number) =>
    Math.min(completeProgress, segmentEndTimes[segIndex] / totalDuration);

  const isSegmentMotionComplete = (segIndex: number) => {
    if (segIndex < 0) return false;
    if (segmentAutoDwell !== null) {
      return lastAppliedTime >= segmentEndTimes[segIndex] - SEGMENT_DONE_EPS_SEC;
    }
    const endProg = segmentEndProgress(segIndex);
    return (
      progress.value >= endProg - PROGRESS_COMPLETE_EPS &&
      progress.target >= endProg - PROGRESS_COMPLETE_EPS
    );
  };

  const snapProgressToCeiling = () => {
    const ceiling = playbackCeilingProgress();
    if (ceiling <= progress.target + 1e-6 && progress.value < ceiling - PROGRESS_COMPLETE_EPS) {
      progress.value = ceiling;
      applyToTimeline();
    }
  };

  const clearDwellTimer = () => {
    if (dwellTimerId !== null) {
      window.clearTimeout(dwellTimerId);
      dwellTimerId = null;
    }
  };

  const stopRealtimeSpan = () => {
    if (realtimeTween) {
      realtimeTween.kill();
      realtimeTween = null;
    }
    realtimeSegment = -1;
  };

  const startRealtimeSpan = (span: { segmentIndex: number; fromSec: number; toSec: number }) => {
    stopRealtimeSpan();
    const fromP = span.fromSec / totalDuration;
    const toP = Math.min(completeProgress, span.toSec / totalDuration);
    progress.value = progress.target = fromP;
    applyToTimeline();
    realtimeSegment = span.segmentIndex;
    logAuto('realtime-span-start', { fromSec: span.fromSec, toSec: span.toSec });
    const dur = Math.max(0.001, (span.toSec - span.fromSec) / TIMELINE_PLAYBACK_RATE);
    realtimeTween = gsap.to(progress, {
      value: toP,
      duration: dur,
      ease: 'none',
      onUpdate: () => {
        progress.target = progress.value;
        applyToTimeline();
      },
      onComplete: () => {
        realtimeTween = null;
        realtimeSegment = -1;
        progress.value = progress.target = toP;
        applyToTimeline();
        logAuto('realtime-span-end', { toSec: span.toSec });
      },
    });
  };

  const commitNextSegment = () => {
    clearDwellTimer();
    dwelling = false;
    if (detached || sessionEnded) return;
    if (committedSegment >= segmentEndTimes.length - 1) {
      tryCompleteSession();
      return;
    }
    const advanced = segmentAutoDwell !== null ? commitForwardForced() : commitForward();
    if (advanced) {
      const realtimeSpan = options.segmentRealtimeSpans?.find(
        (span) => span.segmentIndex === committedSegment,
      );
      if (realtimeSpan) {
        startRealtimeSpan(realtimeSpan);
      } else {
        segmentPlaybackBoostFrames = 3;
      }
      logAuto('segment-committed', {
        from: committedSegment - 1,
        to: committedSegment,
        endSec: segmentEndTimes[committedSegment],
      });
    } else {
      logAuto('segment-commit-failed', { atSec: lastAppliedTime });
    }
  };

  const applyToTimeline = () => {
    const t = Math.min(totalDuration, Math.max(0, progress.value * totalDuration));
    if (Math.abs(t - lastAppliedTime) < 0.0002) return;
    const prevT = lastAppliedTime;
    if (
      isHomeSceneDiagEnabled() &&
      segmentAutoDwell !== null &&
      prevT >= 0 &&
      t < prevT - 0.02
    ) {
      homeDiagRecordWheelTimeRegression(diagScene, {
        sessionId: options.sessionId,
        fromSec: Number(prevT.toFixed(3)),
        toSec: Number(t.toFixed(3)),
        committedSegment,
        progressValue: progress.value,
        progressTarget: progress.target,
        realtimeSegment,
        stack: new Error().stack,
      });
    }
    lastAppliedTime = t;
    options.timeline.time(t, false);
  };

  const tryCompleteSession = () => {
    if (sessionEnded) return;
    if (segmentAutoDwell !== null) {
      snapProgressToCeiling();
      if (lastAppliedTime < options.completeAtTime - SEGMENT_DONE_EPS_SEC) {
        return;
      }
    } else if (progress.value < completeProgress - 0.012) {
      return;
    }
    sessionEnded = true;
    homeDiagRecord(diagScene, 'wheelPlay.tryCompleteSession', {
      sessionId: options.sessionId,
      lastAppliedTime,
      completeAtTime: options.completeAtTime,
    }, { bucket: 'wheelPlay', field: 'tryCompleteSession' });
    progress.value = progress.target = completeProgress;
    applyToTimeline();
    options.onSessionComplete();
    detach();
  };

  const detach = () => {
    if (detached) return;
    detached = true;
    homeDiagRecord(diagScene, 'wheelPlay.detach', { sessionId: options.sessionId }, {
      bucket: 'wheelPlay',
      field: 'detach',
    });
    logAuto('detach');
    clearDwellTimer();
    stopRealtimeSpan();
    dwelling = false;
    skipDwellPending = false;
    gsap.ticker.remove(tick);
    options.orchestrator.setSessionWheelHandler(null);
  };

  const handleSegmentAutoAdvance = () => {
    if (segmentAutoDwell === null || detached || sessionEnded || committedSegment < 0) return;
    if (segmentCompletionHandled >= committedSegment) return;
    if (!isSegmentMotionComplete(committedSegment)) return;

    segmentCompletionHandled = committedSegment;
    logAuto('motion-complete', { endSec: segmentEndTimes[committedSegment] });
    const isLast = committedSegment >= segmentEndTimes.length - 1;
    if (isLast) {
      tryCompleteSession();
      return;
    }
    if (skipDwellPending) {
      skipDwellPending = false;
      logAuto('dwell-skipped-pending');
      commitNextSegment();
      return;
    }
    dwelling = true;
    clearDwellTimer();
    logAuto('dwell-start', {
      dwellMs: segmentAutoDwell,
      endSec: segmentEndTimes[committedSegment],
    });
    dwellTimerId = window.setTimeout(() => {
      dwellTimerId = null;
      dwelling = false;
      if (detached) return;
      logAuto('dwell-end');
      commitNextSegment();
    }, segmentAutoDwell);
  };

  const commitForwardForced = (): boolean => {
    if (committedSegment >= segmentEndTimes.length - 1) return false;
    const from = committedSegment;
    committedSegment += 1;
    homeDiagRecordCommittedSegment(options.sessionId, from, committedSegment, 'commitForwardForced');
    return true;
  };

  const commitForward = (): boolean => {
    const played = playedSegmentIndex(progress.value * totalDuration, segmentEndTimes);
    const maxCommit = Math.min(segmentEndTimes.length - 1, played + 1);
    if (committedSegment >= maxCommit) return false;
    const from = committedSegment;
    committedSegment += 1;
    homeDiagRecordCommittedSegment(options.sessionId, from, committedSegment, 'commitForward');
    return true;
  };

  const tick = () => {
    const elapsed = Math.max(0, Math.min(48, performance.now() - lastFrame));
    lastFrame = performance.now();
    if (detached) return;

    const ceiling = playbackCeilingProgress();
    if (realtimeSegment === committedSegment) {
      if (!sessionEnded) {
        tryCompleteSession();
        handleSegmentAutoAdvance();
      }
      return;
    }

    if (committedSegment >= 0 && ceiling > progress.target + 1e-5) {
      const segStart = segmentStartProgress(committedSegment);
      const segEnd = segmentEndTimes[committedSegment] / totalDuration;
      const segLen = Math.max(segEnd - segStart, 0.001);
      const local = Math.min(1, Math.max(0, (progress.target - segStart) / segLen));
      const easeFactor =
        segmentAutoDwell !== null && segmentPlaybackBoostFrames > 0
          ? 1
          : segmentPlaybackEase(local);
      if (segmentPlaybackBoostFrames > 0) {
        segmentPlaybackBoostFrames -= 1;
      }
      const playStep =
        ((TIMELINE_PLAYBACK_RATE * elapsed) / 1000 / totalDuration) * easeFactor;
      progress.target = Math.min(ceiling, progress.target + playStep);
    } else if (segmentAutoDwell !== null) {
      snapProgressToCeiling();
    }

    const delta = progress.target - progress.value;
    if (Math.abs(delta) > 1e-5) {
      const alpha = 1 - Math.exp(-elapsed / VALUE_LERP_TAU_MS);
      const maxVisualStep = (maxVisualProgressPerSec * elapsed) / 1000;
      const step = Math.min(Math.abs(delta), Math.abs(delta) * alpha, maxVisualStep);
      progress.value += Math.sign(delta) * step;
      applyToTimeline();
    }

    if (!sessionEnded) {
      tryCompleteSession();
      handleSegmentAutoAdvance();
    }
  };

  gsap.ticker.add(tick);

  const handler = (event: WheelEvent) => {
    if (detached || options.orchestrator.getSession() !== options.sessionId) return;
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      return;
    }

    const raw =
      event.deltaY *
      (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    const delta = Math.max(-MAX_WHEEL_PIXELS_PER_EVENT, Math.min(MAX_WHEEL_PIXELS_PER_EVENT, raw));

    if (delta < 0) {
      event.preventDefault();
      if (progress.target <= 0.002 && progress.value <= 0.002 && committedSegment < 0) {
        homeDiagRecord(diagScene, 'wheelPlay.onCancelled-wheel-up', {}, {
          bucket: 'wheelPlay',
          field: 'onCancelled',
        });
        options.onCancelled?.();
        options.orchestrator.completeSession();
        detach();
        return;
      }
      const played = playedSegmentIndex(progress.value * totalDuration, segmentEndTimes);
      if (committedSegment > played) {
        const from = committedSegment;
        committedSegment = Math.max(played, committedSegment - 1);
        homeDiagRecordCommittedSegment(options.sessionId, from, committedSegment, 'wheel-reverse');
        segmentCompletionHandled = Math.min(segmentCompletionHandled, committedSegment - 1);
      }
      const ceiling = playbackCeilingProgress();
      progress.target = Math.max(ceiling, progress.target - WHEEL_RESPONSIVENESS * 0.5);
      return;
    }

    if (progress.value >= completeProgress - 0.012 && !sessionEnded) {
      tryCompleteSession();
      return;
    }

    if (segmentAutoDwell !== null) {
      event.preventDefault();

      if (progress.target >= completeProgress - 0.002) {
        tryCompleteSession();
        return;
      }

      if (dwelling || dwellTimerId !== null) {
        clearDwellTimer();
        dwelling = false;
        commitNextSegment();
        return;
      }

      if (
        committedSegment >= 0 &&
        isSegmentMotionComplete(committedSegment) &&
        committedSegment < segmentEndTimes.length - 1
      ) {
        segmentCompletionHandled = committedSegment;
        commitNextSegment();
        return;
      }

      if (committedSegment >= 0 && !isSegmentMotionComplete(committedSegment)) {
        if (!skipDwellPending) {
          skipDwellPending = true;
        }
        return;
      }

      return;
    }

    event.preventDefault();

    if (progress.value >= completeProgress - 0.012) {
      tryCompleteSession();
      /* HERO와 동일: 잠금 중 누적 delta를 scrollBy로 일괄 전달하지 않음 */
      return;
    }

    if (progress.target >= completeProgress - 0.002) {
      tryCompleteSession();
      return;
    }

    commitForward();
    progress.target = Math.min(
      completeProgress,
      progress.target + WHEEL_RESPONSIVENESS * 0.3,
    );
  };

  options.orchestrator.setSessionWheelHandler(handler);
  homeDiagRecord(diagScene, 'wheelPlay.attach', {
    sessionId: options.sessionId,
    totalDuration,
    completeAtTime: options.completeAtTime,
    segmentEndTimes,
    autoCommitFirstSegment: options.autoCommitFirstSegment,
  }, {
    bucket: diagScene === 'trust' ? 'trust' : 'display',
    field: 'attachWheelPlay',
  });
  homeDiagRecord(diagScene, 'wheelPlay.attach-ticker', {}, { bucket: 'wheelPlay', field: 'attach' });
  options.timeline.pause();
  applyToTimeline();
  if (segmentAutoDwell !== null && options.autoCommitFirstSegment) {
    logAuto('attach', {
      dwellMs: segmentAutoDwell,
      segmentEnds: segmentEndTimes,
      completeAt: options.completeAtTime,
      totalDur: totalDuration,
    });
  }

  return { detach };
}

export const attachSegmentWheelPlay = attachDisplayWheelPlay;