const SWIPE_MIN_PX = 50;
const SWIPE_HORIZONTAL_RATIO = 1.5;
const SWIPE_DECIDE_PX = 12;

/** HERO 가로 스와이프/드래그 (touch·pen·모바일·태블릿 반응형 마우스; PC rich 경로에는 미부착) */
export function attachHeroTouchSwipe(options: {
  root: HTMLElement;
  onSwipeNext: () => void;
  onSwipePrev: () => void;
  signal?: AbortSignal;
}): () => void {
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let tracking = false;
  let decided = false;
  let horizontal = false;

  const reset = () => {
    tracking = false;
    decided = false;
    horizontal = false;
    pointerId = null;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (
      event.pointerType !== 'touch' &&
      event.pointerType !== 'pen' &&
      event.pointerType !== 'mouse'
    ) {
      return;
    }
    if (!event.isPrimary) return;
    tracking = true;
    decided = false;
    horizontal = false;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!tracking || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!decided && (Math.abs(dx) > SWIPE_DECIDE_PX || Math.abs(dy) > SWIPE_DECIDE_PX)) {
      decided = true;
      horizontal = Math.abs(dx) >= Math.abs(dy) * SWIPE_HORIZONTAL_RATIO;
    }
  };

  const onPointerEnd = (event: PointerEvent) => {
    if (!tracking || event.pointerId !== pointerId) {
      return;
    }
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const isSwipe =
      decided &&
      horizontal &&
      Math.abs(dx) >= SWIPE_MIN_PX &&
      Math.abs(dx) >= Math.abs(dy) * SWIPE_HORIZONTAL_RATIO;
    if (isSwipe) {
      if (dx < 0) options.onSwipeNext();
      else options.onSwipePrev();
    }
    reset();
  };

  const listenerOpts: AddEventListenerOptions = { passive: true, signal: options.signal };
  options.root.addEventListener('pointerdown', onPointerDown, listenerOpts);
  options.root.addEventListener('pointermove', onPointerMove, listenerOpts);
  options.root.addEventListener('pointerup', onPointerEnd, listenerOpts);
  options.root.addEventListener('pointercancel', onPointerEnd, listenerOpts);

  return reset;
}