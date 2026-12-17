import { gsap } from '@/hooks/useGsapScrollTrigger';
import type { createHomePinOrchestrator, HomePinSession } from './sectionScrollPin';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

const MAX_WHEEL_PIXELS_PER_EVENT = 360;
const WHEEL_RESPONSIVENESS = 0.05;
const MIN_VISUAL_COMPLETE_SEC = 5;
const VALUE_LERP_TAU_MS = 340;
const TIMELINE_PLAYBACK_RATE = 1.12;
const SEGMENT_DONE_EPS_SEC = 0.035;

export type SegmentWheelProgressOptions = {
  orchestrator: Orchestrator;
  sessionId: HomePinSession;
  timeline: gsap.core.Timeline;
  segmentEndTimes: number[];
  completeAtTime: number;
  /** 핀 직후 첫 구간 자동 커밋 (TRUST GROUP 01) */
  autoCommitFirstSegment?: boolean;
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
  let detached = false;
  let sessionEnded = false;
  let lastFrame = performance.now();
  let lastAppliedTime = -1;
  let committedSegment = options.autoCommitFirstSegment ? 0 : -1;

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

  const applyToTimeline = () => {
    const t = Math.min(totalDuration, Math.max(0, progress.value * totalDuration));
    if (Math.abs(t - lastAppliedTime) < 0.0002) return;
    lastAppliedTime = t;
    options.timeline.time(t, false);
  };

  const tryCompleteSession = () => {
    if (sessionEnded) return;
    if (progress.value < completeProgress - 0.012) return;
    sessionEnded = true;
    progress.value = progress.target = completeProgress;
    applyToTimeline();
    options.onSessionComplete();
    detach();
  };

  const detach = () => {
    if (detached) return;
    detached = true;
    gsap.ticker.remove(tick);
    options.orchestrator.setSessionWheelHandler(null);
  };

  const commitForward = (): boolean => {
    const played = playedSegmentIndex(progress.value * totalDuration, segmentEndTimes);
    const maxCommit = Math.min(segmentEndTimes.length - 1, played + 1);
    if (committedSegment >= maxCommit) return false;
    committedSegment += 1;
    return true;
  };

  const tick = () => {
    const elapsed = Math.max(0, Math.min(48, performance.now() - lastFrame));
    lastFrame = performance.now();
    if (detached) return;

    const ceiling = playbackCeilingProgress();
    if (committedSegment >= 0 && ceiling > progress.target + 1e-5) {
      const segStart = segmentStartProgress(committedSegment);
      const segEnd = segmentEndTimes[committedSegment] / totalDuration;
      const segLen = Math.max(segEnd - segStart, 0.001);
      const local = Math.min(1, Math.max(0, (progress.target - segStart) / segLen));
      const playStep =
        ((TIMELINE_PLAYBACK_RATE * elapsed) / 1000 / totalDuration) *
        segmentPlaybackEase(local);
      progress.target = Math.min(ceiling, progress.target + playStep);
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
        options.onCancelled?.();
        options.orchestrator.completeSession();
        detach();
        return;
      }
      const played = playedSegmentIndex(progress.value * totalDuration, segmentEndTimes);
      if (committedSegment > played) {
        committedSegment = Math.max(played, committedSegment - 1);
      }
      const ceiling = playbackCeilingProgress();
      progress.target = Math.max(ceiling, progress.target - WHEEL_RESPONSIVENESS * 0.5);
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
  options.timeline.pause();
  applyToTimeline();

  return { detach };
}

export const attachSegmentWheelPlay = attachDisplayWheelPlay;