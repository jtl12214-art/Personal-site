import type { createHomePinOrchestrator } from './sectionScrollPin';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

/** 핀 상태에서 휠 아래 1회 → 디스플레이 마스터 타임라인을 끝까지 재생 (휠 스크럽 없음) */
export function attachDisplayWheelPlay(options: {
  orchestrator: Orchestrator;
  timeline: gsap.core.Timeline;
  onCancelled?: () => void;
}): { detach: () => void } {
  let detached = false;
  let playStarted = false;

  const detach = () => {
    if (detached) return;
    detached = true;
    options.orchestrator.setSessionWheelHandler(null);
  };

  const handler = (event: WheelEvent) => {
    if (detached || options.orchestrator.getSession() !== 'display') return;
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      return;
    }

    if (event.deltaY < 0) {
      if (!playStarted && !options.timeline.isActive()) {
        options.onCancelled?.();
        options.orchestrator.completeSession();
        detach();
      }
      event.preventDefault();
      return;
    }

    event.preventDefault();

    if (playStarted || options.timeline.isActive()) {
      return;
    }

    playStarted = true;
    options.timeline.restart(true);
  };

  options.orchestrator.setSessionWheelHandler(handler);

  return { detach };
}