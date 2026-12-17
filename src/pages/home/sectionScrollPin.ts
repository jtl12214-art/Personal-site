import { ScrollTrigger } from '@/hooks/useGsapScrollTrigger';

export type HomePinSession = 'lifestyle' | 'display';

type SavedBodyStyle = [string, string];

/** 폰트·섹션 이미지 로드 후 ScrollTrigger 기준 좌표 1회 안정화 */
export function whenHomeLayoutReady(section: HTMLElement): Promise<void> {
  return document.fonts.ready.then(() => new Promise((resolve) => {
    const images = section.querySelectorAll('img');
    if (images.length === 0) {
      requestAnimationFrame(() => resolve(undefined));
      return;
    }
    let waiting = images.length;
    const tick = () => {
      waiting -= 1;
      if (waiting <= 0) requestAnimationFrame(() => resolve(undefined));
    };
    images.forEach((img) => {
      if (img.complete) tick();
      else {
        img.addEventListener('load', tick, { once: true });
        img.addEventListener('error', tick, { once: true });
      }
    });
  })).then(() => {
    ScrollTrigger.clearScrollMemory?.();
    ScrollTrigger.refresh();
  });
}

/**
 * HERO와 분리된 HOME 섹션 재생 잠금.
 * ScrollTrigger pin-spacer 대신 현재 scrollY에서 뷰포트를 고정해 좌표 어긋남·섹션 겹침을 방지.
 */
export function createHomePinOrchestrator(heroSelector = '.home-hero') {
  let depth = 0;
  let controller: AbortController | undefined;
  let session: HomePinSession | null = null;
  let frozenScrollY = 0;
  let viewportFrozen = false;
  const savedBody: SavedBodyStyle[] = [];

  function heroLocked() {
    const hero = document.querySelector<HTMLElement>(heroSelector);
    return hero?.dataset.scrollLocked === 'true';
  }

  function saveBody(prop: string, value: string) {
    savedBody.push([prop, document.body.style.getPropertyValue(prop)]);
    document.body.style.setProperty(prop, value);
  }

  function applyFrozenViewport() {
    if (viewportFrozen) {
      document.body.style.top = `-${frozenScrollY}px`;
      return;
    }
    saveBody('position', 'fixed');
    saveBody('top', `-${frozenScrollY}px`);
    saveBody('left', '0');
    saveBody('width', '100%');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    viewportFrozen = true;
  }

  function freezeViewportAt(scrollY: number) {
    frozenScrollY = Math.max(0, Math.round(scrollY));
    if (!viewportFrozen && Math.abs(window.scrollY - frozenScrollY) > 1) {
      window.scrollTo(0, frozenScrollY);
    }
    applyFrozenViewport();
  }

  function unfreezeViewport() {
    if (!viewportFrozen) return;
    for (const [prop, value] of savedBody.splice(0).reverse()) {
      if (value) document.body.style.setProperty(prop, value);
      else document.body.style.removeProperty(prop);
    }
    document.documentElement.style.removeProperty('overflow');
    document.body.style.removeProperty('overflow');
    viewportFrozen = false;
    window.scrollTo(0, frozenScrollY);
  }

  let sessionWheelHandler: ((event: WheelEvent) => void) | null = null;

  function onWheel(event: WheelEvent) {
    if (heroLocked()) return;
    if (viewportFrozen && session !== null) {
      sessionWheelHandler?.(event);
      event.preventDefault();
      return;
    }
    if (sessionWheelHandler) {
      sessionWheelHandler(event);
      return;
    }
    event.preventDefault();
  }

  function setSessionWheelHandler(handler: ((event: WheelEvent) => void) | null) {
    sessionWheelHandler = handler;
  }

  function onTouch(event: TouchEvent) {
    if (heroLocked()) return;
    event.preventDefault();
  }

  function onKey(event: KeyboardEvent) {
    if (heroLocked()) return;
    if (
      event.key === ' ' || event.key === 'PageDown' || event.key === 'PageUp' ||
      event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'End' || event.key === 'Home'
    ) {
      event.preventDefault();
    }
  }

  function releaseLock() {
    depth = Math.max(0, depth - 1);
    if (depth === 0) {
      controller?.abort();
      controller = undefined;
      unfreezeViewport();
    }
  }

  function isBusy() {
    return session !== null;
  }

  function tryBegin(id: HomePinSession): boolean {
    return tryBeginAt(id, window.scrollY);
  }

  function tryBeginAt(id: HomePinSession, scrollY: number): boolean {
    if (heroLocked() || session !== null) return false;
    session = id;
    freezeViewportAt(scrollY);
    if (depth === 0) {
      depth = 1;
      controller = new AbortController();
      const signal = controller.signal;
      window.addEventListener('wheel', onWheel, { passive: false, signal });
      window.addEventListener('touchmove', onTouch, { passive: false, signal });
      window.addEventListener('keydown', onKey, { signal });
    }
    return true;
  }

  function completeSession() {
    sessionWheelHandler = null;
    releaseLock();
    session = null;
  }

  function endIfSession(id: HomePinSession) {
    if (session !== id) return;
    completeSession();
  }

  function forceCleanup() {
    sessionWheelHandler = null;
    controller?.abort();
    controller = undefined;
    depth = 0;
    session = null;
    unfreezeViewport();
  }

  return {
    tryBegin,
    tryBeginAt,
    completeSession,
    endIfSession,
    forceCleanup,
    isBusy,
    heroLocked,
    isViewportFrozen: () => viewportFrozen,
    getSession: () => session,
    getFrozenScrollY: () => frozenScrollY,
    setSessionWheelHandler,
  };
}