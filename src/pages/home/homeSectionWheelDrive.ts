import { gsap } from '@/hooks/useGsapScrollTrigger';
import type { createHomePinOrchestrator, HomePinSession } from './sectionScrollPin';

const WHEEL_PIXELS_PER_SLIDE = 1200;
const MAX_WHEEL_PIXELS_PER_EVENT = 360;

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

const WHEEL_PIXELS_PER_TIMELINE_SECOND = WHEEL_PIXELS_PER_SLIDE / 3;

function wheelDeltaPixels(event: WheelEvent): number {
  const scale =
    event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
  const raw = event.deltaY * scale;
  return Math.max(-MAX_WHEEL_PIXELS_PER_EVENT, Math.min(MAX_WHEEL_PIXELS_PER_EVENT, raw));
}

export type WheelTimelineDrive = {
  detach: () => void;
  /** 핀 직후 첫 휠 1회를 애니메이션에 반영 */
  applyWheel: (event: WheelEvent) => void;
};

/** body fixed 상태에서 휠 입력을 타임라인 progress에 매핑 (HERO와 동일한 픽셀 감도) */
export function attachWheelTimelineDrive(options: {
  orchestrator: Orchestrator;
  sessionId: HomePinSession;
  timeline: gsap.core.Timeline;
  onFinished: () => void;
  onCancelled?: () => void;
  wheelPixelsTotal?: number;
}): WheelTimelineDrive {
  const pixelsTotal =
    options.wheelPixelsTotal ??
    Math.max(720, options.timeline.totalDuration() * WHEEL_PIXELS_PER_TIMELINE_SECOND * 0.75);

  const progress = { value: 0, target: 0 };
  let detached = false;
  let exitForwardPx = 0;

  const tick = () => {
    if (detached) return;
    if (Math.abs(progress.value - progress.target) < 1e-4) {
      options.timeline.progress(progress.target);
      return;
    }
    const step = Math.min(Math.abs(progress.target - progress.value), 0.08);
    progress.value += Math.sign(progress.target - progress.value) * step;
    options.timeline.progress(progress.value);
    if (progress.value >= 1 - 1e-3 && progress.target >= 1 - 1e-3) {
      options.timeline.progress(1);
    }
  };
  gsap.ticker.add(tick);

  const finish = () => {
    if (detached) return;
    detached = true;
    gsap.ticker.remove(tick);
    options.timeline.progress(1);
    options.orchestrator.setSessionWheelHandler(null);
    options.onFinished();
    if (exitForwardPx > 0) {
      window.scrollBy(0, exitForwardPx);
      exitForwardPx = 0;
    }
  };

  const applyDelta = (delta: number): boolean => {
    if (detached || delta === 0) return true;

    if (delta < 0 && progress.target <= 0) {
      options.onCancelled?.();
      options.orchestrator.completeSession();
      detach();
      return false;
    }

    const nextTarget = Math.max(0, Math.min(1, progress.target + delta / pixelsTotal));
    progress.target = nextTarget;

    if (delta > 0 && progress.target >= 1 - 1e-3) {
      progress.target = 1;
      exitForwardPx = Math.min(1200, exitForwardPx + Math.max(0, delta));
      finish();
      return true;
    }
    return true;
  };

  const handler = (event: WheelEvent) => {
    if (options.orchestrator.getSession() !== options.sessionId) return;
    if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      return;
    }
    const delta = wheelDeltaPixels(event);
    const consumed = applyDelta(delta);
    if (consumed) event.preventDefault();
  };

  const detach = () => {
    if (detached) return;
    detached = true;
    gsap.ticker.remove(tick);
    options.orchestrator.setSessionWheelHandler(null);
  };

  options.orchestrator.setSessionWheelHandler(handler);

  return {
    detach,
    applyWheel: (event: WheelEvent) => {
      const delta = wheelDeltaPixels(event);
      if (applyDelta(delta)) event.preventDefault();
    },
  };
}