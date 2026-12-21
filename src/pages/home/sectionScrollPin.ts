import { ScrollTrigger } from '@/hooks/useGsapScrollTrigger';
import {
  homeDiagRecord,
  homeDiagRecordLayoutReady,
  homeDiagRecordScrollTo,
} from './homeSceneDiagnostics';

export type HomePinSession = 'lifestyle' | 'display' | 'trust';

type SavedBodyStyle = [string, string];
type SavedHtmlStyle = [string, string];

const HOME_VIEWPORT_FROZEN_CLASS = 'rv-home-viewport-frozen';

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
      if (img.complete) {
        tick();
        return;
      }
      // loading="lazy": width/height + CSS reserve layout; do not wait for fetch/load (native lazy timing is not aligned with scroll position here).
      if (img.getAttribute('loading') === 'lazy') {
        tick();
        return;
      }
      img.addEventListener('load', tick, { once: true });
      img.addEventListener('error', tick, { once: true });
    });
  })).then(() => {
    homeDiagRecordLayoutReady(section.className || 'section', 'images-done');
    ScrollTrigger.clearScrollMemory?.();
    ScrollTrigger.refresh();
    homeDiagRecordLayoutReady(section.className || 'section', 'refresh');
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
  const savedHtml: SavedHtmlStyle[] = [];

  function heroLocked() {
    const hero = document.querySelector<HTMLElement>(heroSelector);
    return hero?.dataset.scrollLocked === 'true';
  }

  function saveBody(prop: string, value: string) {
    savedBody.push([prop, document.body.style.getPropertyValue(prop)]);
    document.body.style.setProperty(prop, value);
  }

  function saveHtml(prop: string, value: string) {
    savedHtml.push([prop, document.documentElement.style.getPropertyValue(prop)]);
    document.documentElement.style.setProperty(prop, value);
  }

  function applyFrozenViewport() {
    const docEl = document.documentElement;
    if (viewportFrozen) {
      document.body.style.top = `-${frozenScrollY}px`;
      homeDiagRecordScrollTo('applyFrozenViewport-frozen', frozenScrollY);
      window.scrollTo(0, frozenScrollY);
      return;
    }
    const lockDocHeight = docEl.scrollHeight;
    saveBody('position', 'fixed');
    saveBody('top', `-${frozenScrollY}px`);
    saveBody('left', '0');
    saveBody('width', '100%');
    saveHtml('min-height', `${lockDocHeight}px`);
    saveHtml('overflow-y', 'scroll');
    saveHtml('scrollbar-gutter', 'stable');
    docEl.classList.add(HOME_VIEWPORT_FROZEN_CLASS);
    viewportFrozen = true;
    homeDiagRecordScrollTo('applyFrozenViewport-init', frozenScrollY);
    window.scrollTo(0, frozenScrollY);
    homeDiagRecord('pin', 'viewport.freeze', { frozenScrollY, session }, {
      bucket: 'pin',
      field: 'freeze',
    });
  }

  function freezeViewportAt(scrollY: number) {
    frozenScrollY = Math.max(0, Math.round(scrollY));
    if (!viewportFrozen && Math.abs(window.scrollY - frozenScrollY) > 1) {
      homeDiagRecordScrollTo('freezeViewportAt', frozenScrollY);
      window.scrollTo(0, frozenScrollY);
    }
    applyFrozenViewport();
  }

  function unfreezeViewport() {
    if (!viewportFrozen) return;
    homeDiagRecord('pin', 'viewport.unfreeze', { frozenScrollY, session }, {
      bucket: 'pin',
      field: 'unfreeze',
    });
    for (const [prop, value] of savedBody.splice(0).reverse()) {
      if (value) document.body.style.setProperty(prop, value);
      else document.body.style.removeProperty(prop);
    }
    document.documentElement.classList.remove(HOME_VIEWPORT_FROZEN_CLASS);
    for (const [prop, value] of savedHtml.splice(0).reverse()) {
      if (value) document.documentElement.style.setProperty(prop, value);
      else document.documentElement.style.removeProperty(prop);
    }
    viewportFrozen = false;
    homeDiagRecordScrollTo('unfreezeViewport', frozenScrollY);
    window.scrollTo(0, frozenScrollY);
  }

  function onScrollClamp() {
    if (heroLocked() || !viewportFrozen || session === null) return;
    if (Math.abs(window.scrollY - frozenScrollY) > 1) {
      homeDiagRecordScrollTo('onScrollClamp', frozenScrollY);
      window.scrollTo(0, frozenScrollY);
    }
  }

  let sessionWheelHandler: ((event: WheelEvent) => void) | null = null;

  function onWheel(event: WheelEvent) {
    if (viewportFrozen && session !== null) {
      sessionWheelHandler?.(event);
      event.preventDefault();
      return;
    }
    if (heroLocked()) return;
    if (sessionWheelHandler) {
      sessionWheelHandler(event);
    }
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
    if (heroLocked() || session !== null) {
      homeDiagRecord('pin', 'tryBeginAt.fail', {
        id,
        scrollY,
        heroLocked: heroLocked(),
        activeSession: session,
      }, { bucket: 'pin', field: 'tryBeginFail' });
      return false;
    }
    session = id;
    homeDiagRecord('pin', 'tryBeginAt.ok', { id, scrollY }, { bucket: 'pin', field: 'tryBeginOk' });
    freezeViewportAt(scrollY);
    if (depth === 0) {
      depth = 1;
      controller = new AbortController();
      const signal = controller.signal;
      window.addEventListener('wheel', onWheel, { passive: false, signal });
      window.addEventListener('scroll', onScrollClamp, { passive: false, signal });
      window.addEventListener('touchmove', onTouch, { passive: false, signal });
      window.addEventListener('keydown', onKey, { signal });
    }
    return true;
  }

  function completeSession() {
    const ended = session;
    homeDiagRecord('pin', 'completeSession', { ended }, { bucket: 'pin', field: 'completeSession' });
    sessionWheelHandler = null;
    releaseLock();
    session = null;
    if (ended === 'lifestyle' || ended === 'display') {
      queueMicrotask(() => {
        window.dispatchEvent(new CustomEvent('rv-home-pin-ended', { detail: ended }));
      });
    }
  }

  function endIfSession(id: HomePinSession) {
    if (session !== id) return;
    homeDiagRecord('pin', 'endIfSession', { id }, { bucket: 'pin', field: 'endIfSession' });
    completeSession();
  }

  function forceCleanup() {
    homeDiagRecord('pin', 'forceCleanup', {}, { bucket: 'pin', field: 'forceCleanup' });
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