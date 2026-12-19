import { gsap } from '@/hooks/useGsapScrollTrigger';
import type { createHomePinOrchestrator } from './sectionScrollPin';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

const CARD_DURATION = 0.95;
const CARD_DELAY_FIRST = 0.12;
const CARD_EASE = 'power2.out';
/** 카드 등장 모션 onComplete 이후 다음 카드까지 감상 대기(ms) */
const CARD_DWELL_MS = 1000;

function wheelDeltaY(event: WheelEvent): number {
  return event.deltaY;
}

/** 핀 상태에서 MOVE → FIT → STAY 순차 등장 (자동 재생 + 휠로 감상 대기 생략) */
export function attachLifestyleWheelSteps(options: {
  orchestrator: Orchestrator;
  cards: HTMLElement[];
  onAllCardsShown: () => void;
  onCancelled?: () => void;
  /** Pin 직후 MOVE 카드 1장 자동 등장 (추가 휠 없음) */
  revealFirstCardOnAttach?: boolean;
}): { detach: () => void; revealFirstCard: () => void } {
  let nextIndex = 0;
  let cardBusy = false;
  let detached = false;
  let dwellTimerId: ReturnType<typeof window.setTimeout> | null = null;
  let skipDwellPending = false;

  const clearDwellTimer = () => {
    if (dwellTimerId !== null) {
      window.clearTimeout(dwellTimerId);
      dwellTimerId = null;
    }
  };

  const detach = () => {
    if (detached) return;
    detached = true;
    clearDwellTimer();
    skipDwellPending = false;
    gsap.killTweensOf(options.cards);
    cardBusy = false;
    options.orchestrator.setSessionWheelHandler(null);
  };

  const scheduleDwellThenReveal = () => {
    clearDwellTimer();
    dwellTimerId = window.setTimeout(() => {
      dwellTimerId = null;
      if (detached) return;
      revealNextCard();
    }, CARD_DWELL_MS);
  };

  const afterCardMotionComplete = () => {
    if (detached) return;
    cardBusy = false;
    nextIndex += 1;
    if (nextIndex >= options.cards.length) {
      options.onAllCardsShown();
      return;
    }
    if (skipDwellPending) {
      skipDwellPending = false;
      revealNextCard();
      return;
    }
    scheduleDwellThenReveal();
  };

  const revealNextCard = () => {
    clearDwellTimer();
    if (detached || cardBusy || nextIndex >= options.cards.length) return;
    cardBusy = true;
    const card = options.cards[nextIndex];
    gsap.to(card, {
      y: 0,
      opacity: 1,
      duration: CARD_DURATION,
      delay: nextIndex === 0 ? CARD_DELAY_FIRST : 0,
      ease: CARD_EASE,
      onComplete: afterCardMotionComplete,
    });
  };

  const handler = (event: WheelEvent) => {
    if (detached || options.orchestrator.getSession() !== 'lifestyle') return;
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      return;
    }

    if (wheelDeltaY(event) < 0) {
      if (nextIndex <= 0 && !cardBusy) {
        options.onCancelled?.();
        options.orchestrator.completeSession();
        detach();
      }
      event.preventDefault();
      return;
    }

    if (nextIndex >= options.cards.length && !cardBusy) {
      return;
    }

    event.preventDefault();

    if (cardBusy) {
      if (!skipDwellPending) {
        skipDwellPending = true;
      }
      return;
    }

    if (nextIndex < options.cards.length) {
      revealNextCard();
    }
  };

  options.orchestrator.setSessionWheelHandler(handler);

  const revealFirstCard = () => {
    if (detached || options.orchestrator.getSession() !== 'lifestyle') return;
    revealNextCard();
  };

  if (options.revealFirstCardOnAttach) {
    revealFirstCard();
  }

  return { detach, revealFirstCard };
}