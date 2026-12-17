import { gsap } from '@/hooks/useGsapScrollTrigger';
import type { createHomePinOrchestrator } from './sectionScrollPin';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

const CARD_DURATION = 0.95;
const CARD_DELAY_FIRST = 0.12;
const CARD_EASE = 'power2.out';

function wheelDeltaY(event: WheelEvent): number {
  return event.deltaY;
}

/** 핀 상태에서 휠 1회(아래)마다 MOVE → FIT → STAY 카드 1장씩 등장 */
export function attachLifestyleWheelSteps(options: {
  orchestrator: Orchestrator;
  cards: HTMLElement[];
  onAllCardsShown: () => void;
  onCancelled?: () => void;
}): { detach: () => void } {
  let nextIndex = 0;
  let cardBusy = false;
  let detached = false;
  let exitAfterComplete = false;

  const detach = () => {
    if (detached) return;
    detached = true;
    options.orchestrator.setSessionWheelHandler(null);
  };

  const revealNextCard = () => {
    if (detached || cardBusy || nextIndex >= options.cards.length) return;
    cardBusy = true;
    const card = options.cards[nextIndex];
    gsap.to(card, {
      y: 0,
      opacity: 1,
      duration: CARD_DURATION,
      delay: nextIndex === 0 ? CARD_DELAY_FIRST : 0,
      ease: CARD_EASE,
      onComplete: () => {
        cardBusy = false;
        nextIndex += 1;
        if (nextIndex >= options.cards.length) {
          options.onAllCardsShown();
        }
      },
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

    event.preventDefault();

    if (exitAfterComplete) {
      options.onAllCardsShown();
      detach();
      return;
    }

    if (nextIndex >= options.cards.length && !cardBusy) {
      exitAfterComplete = true;
      return;
    }

    if (!cardBusy && nextIndex < options.cards.length) {
      revealNextCard();
    }
  };

  options.orchestrator.setSessionWheelHandler(handler);

  return { detach };
}