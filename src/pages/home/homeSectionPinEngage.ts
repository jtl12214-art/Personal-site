import { ScrollTrigger } from '@/hooks/useGsapScrollTrigger';
import { SCROLL_ALIGN_TOLERANCE } from './homeSectionFrame';
import { homeDiagRecord } from './homeSceneDiagnostics';
import type { HomePinSession } from './sectionScrollPin';
import type { createHomePinOrchestrator } from './sectionScrollPin';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

export type ScenePinEngageHandle = {
  kill: () => void;
  refresh: () => void;
  /** 목표 정렬 재시도 (이전 섹션 핀 해제 직후 등) */
  retryEngage: () => void;
};

/** align-only: 목표 scrollY에 자연 스크롤로 도달한 뒤에만 핀 (훅 스냅·구간 휠 가로채기 없음) */
export function registerScenePinEngage(options: {
  section: HTMLElement;
  sessionId: HomePinSession;
  orchestrator: Orchestrator;
  getTargetScrollY: () => number | null;
  supportsPin: () => boolean;
  isComplete: () => boolean;
  canStart: () => boolean;
  /** engageWheel은 넘기지 않음 — 핀 직후 첫 카드가 스냅 휠과 함께 뜨지 않도록 */
  onPinned: (targetScrollY: number) => void;
  /** 1024px 미만 일반 스크롤: 섹션 진입 시 1회 재생 (`false` 반환 시 재시도 허용) */
  onScrollPlay?: () => void | boolean;
  /** 일반 스크롤: 재생 완료 전 이탈 시 최종 표시 상태로 고정 */
  onScrollSettle?: () => void;
  scrollTriggerStart?: string;
  pinMode?: 'align-only' | 'catch-overshoot';
  /** align-only: 목표보다 아래로 스크롤한(px) 경우 scrollTo 보정 허용 상한 */
  alignOvershootMax?: number;
}): ScenePinEngageHandle {
  const pinMode = options.pinMode ?? 'align-only';
  const alignOvershootMax = options.alignOvershootMax ?? 48;
  const startLine = options.scrollTriggerStart ?? 'top 72%';
  const diagScene =
    options.sessionId === 'display'
      ? 'display'
      : options.sessionId === 'trust'
        ? 'trust'
        : 'lifestyle';
  let killed = false;
  let engaging = false;
  let pinnedOnce = false;
  let scrollPlayStarted = false;
  let enterSt: ScrollTrigger | undefined;
  let scrollListener: (() => void) | undefined;

  const tryEngageScrollPlay = () => {
    if (killed || scrollPlayStarted || options.isComplete()) return;
    if (!options.canStart()) return;
    if (options.orchestrator.heroLocked()) return;
    if (options.supportsPin()) return;
    if (enterSt && !enterSt.isActive) return;
    homeDiagRecord(diagScene, 'engage.onScrollPlay', { reason: 'supportsPin-false-enter' }, {
      bucket: 'engage',
      field: 'onScrollPlay',
    });
    const started = options.onScrollPlay?.();
    if (started !== false) {
      scrollPlayStarted = true;
    }
  };

  const tryEngageWhenAligned = () => {
    if (killed || engaging || pinnedOnce) return;
    if (!options.canStart() || options.isComplete()) return;
    if (options.orchestrator.heroLocked()) return;
    if (
      options.orchestrator.getSession() !== null &&
      options.orchestrator.getSession() !== options.sessionId
    ) {
      return;
    }

    if (!options.supportsPin()) {
      return;
    }

    const target = options.getTargetScrollY();
    if (target === null) {
      homeDiagRecord(diagScene, 'engage.onScrollPlay', { reason: 'target-null' }, {
        bucket: 'engage',
        field: 'onScrollPlay',
      });
      options.onScrollPlay?.();
      return;
    }

    let y = window.scrollY;
    let aligned = Math.abs(y - target) <= SCROLL_ALIGN_TOLERANCE;

    if (!aligned) {
      const skew = y - target;
      const mayCorrect =
        (pinMode === 'catch-overshoot' &&
          Math.abs(skew) > SCROLL_ALIGN_TOLERANCE) ||
        (pinMode === 'align-only' &&
          Math.abs(skew) > SCROLL_ALIGN_TOLERANCE &&
          Math.abs(skew) <= alignOvershootMax);
      if (!mayCorrect) {
        homeDiagRecord(diagScene, 'engage.align-skip', { skew, target }, {
          bucket: 'engage',
          field: 'tryEngageSkipped',
        });
        return;
      }
      homeDiagRecord('pin', 'engage.scrollTo-align', { target, sessionId: options.sessionId });
      window.scrollTo(0, target);
      y = window.scrollY;
      aligned = Math.abs(y - target) <= SCROLL_ALIGN_TOLERANCE;
      if (!aligned) return;
    }

    engaging = true;
    try {
      const began = options.orchestrator.tryBeginAt(options.sessionId, target);
      if (
        !began &&
        !(
          options.orchestrator.getSession() === options.sessionId &&
          options.orchestrator.isViewportFrozen()
        )
      ) {
        homeDiagRecord(diagScene, 'engage.tryBegin-abort', {
          began,
          pinSession: options.orchestrator.getSession(),
          frozen: options.orchestrator.isViewportFrozen(),
        }, { bucket: 'engage', field: 'tryEngageSkipped' });
        return;
      }
      if (!began) {
        homeDiagRecord(diagScene, 'engage.onPinned-without-tryBegin', {
          pinSession: options.orchestrator.getSession(),
          frozen: options.orchestrator.isViewportFrozen(),
          stack: new Error().stack,
        });
      }
      pinnedOnce = true;
      homeDiagRecord(diagScene, 'engage.onPinned', { target, began, pinnedOnceBefore: false }, {
        bucket: diagScene === 'display' ? 'display' : diagScene === 'trust' ? 'trust' : 'lifestyle',
        field: 'onPinned',
      });
      homeDiagRecord(diagScene, 'engage.tryEngage-pin-success', { target, began }, {
        bucket: 'engage',
        field: 'tryEngagePinSuccess',
      });
      options.onPinned(target);
    } finally {
      engaging = false;
    }
  };

  enterSt = ScrollTrigger.create({
    trigger: options.section,
    start: startLine,
    end: 'bottom top',
    onEnter: () => {
      if (options.orchestrator.isViewportFrozen()) return;
      tryEngageScrollPlay();
    },
    onLeave: () => {
      if (options.supportsPin() || options.isComplete()) return;
      homeDiagRecord(diagScene, 'engage.onScrollSettle', { reason: 'leave-down' }, {
        bucket: 'engage',
        field: 'onScrollSettle',
      });
      options.onScrollSettle?.();
    },
    onLeaveBack: () => {
      if (options.supportsPin() || options.isComplete()) return;
      homeDiagRecord(diagScene, 'engage.onScrollSettle', { reason: 'leave-up' }, {
        bucket: 'engage',
        field: 'onScrollSettle',
      });
      options.onScrollSettle?.();
    },
  });

  const onScroll = () => {
    if (options.orchestrator.isViewportFrozen()) return;
    if (!options.supportsPin()) {
      tryEngageScrollPlay();
      return;
    }
    tryEngageWhenAligned();
  };

  scrollListener = onScroll;
  window.addEventListener('scroll', scrollListener, { passive: true });

  return {
    kill: () => {
      killed = true;
      enterSt?.kill();
      enterSt = undefined;
      if (scrollListener) {
        window.removeEventListener('scroll', scrollListener);
        scrollListener = undefined;
      }
    },
    refresh: () => {
      homeDiagRecord(diagScene, 'engage.handle.refresh', { sessionId: options.sessionId });
      ScrollTrigger.refresh();
      if (!options.supportsPin()) {
        tryEngageScrollPlay();
      }
    },
    retryEngage: () => {
      if (options.orchestrator.isViewportFrozen()) return;
      homeDiagRecord(diagScene, 'engage.retryEngage', {}, { bucket: 'engage', field: 'retryEngage' });
      if (options.supportsPin()) {
        tryEngageWhenAligned();
      } else {
        tryEngageScrollPlay();
      }
    },
  };
}