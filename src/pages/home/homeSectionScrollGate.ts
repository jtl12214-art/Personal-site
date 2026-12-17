import { ScrollTrigger } from '@/hooks/useGsapScrollTrigger';
import {
  getDisplayTargetScrollY,
  getLifestyleTargetScrollY,
  isAlignedAtTargetScrollY,
  SCROLL_ALIGN_TOLERANCE,
  supportsDisplayPinExperience,
  supportsLifestylePinExperience,
} from './homeSectionFrame';
import {
  type HomePinSession,
  type createHomePinOrchestrator,
  whenHomeLayoutReady,
} from './sectionScrollPin';

export type SectionScrollPhase =
  | 'idle'
  | 'approaching'
  | 'aligned'
  | 'locked'
  | 'animating'
  | 'completed'
  | 'released';

type Orchestrator = ReturnType<typeof createHomePinOrchestrator>;

type SectionId = HomePinSession;

type SectionBinding = {
  element: HTMLElement;
  getTargetScrollY: () => number | null;
  supportsPin: () => boolean;
  isComplete: () => boolean;
  /** 목표 scrollY에서 body fixed 직후 — 휠 구동 세션 시작 (자동 재생 없음) */
  onPinLocked: (engageWheel?: WheelEvent) => void;
  /** pin 불가 환경에서 스크롤 진입 시 (잠금 없음) */
  playScrollFallback?: () => void;
};

function isHomeScrollDebug(): boolean {
  try {
    if (localStorage.getItem('rvHomeScrollDebug') === '1') return true;
    return new URLSearchParams(window.location.search).has('homeScrollDebug');
  } catch {
    return false;
  }
}

export function createHomeSectionScrollGate(orchestrator: Orchestrator) {
  const debug = isHomeScrollDebug();
  const phases: Record<SectionId, SectionScrollPhase> = {
    lifestyle: 'idle',
    display: 'idle',
    trust: 'idle',
  };
  const bindings: Partial<Record<SectionId, SectionBinding>> = {};
  let started = false;
  let engaging = false;
  let controller: AbortController | undefined;
  let fallbackSt: ScrollTrigger[] = [];
  let pinEngageSt: ScrollTrigger[] = [];

  const log = (...args: unknown[]) => {
    if (debug) console.info('[rv-home-scroll]', ...args);
  };

  const setPhase = (id: SectionId, phase: SectionScrollPhase) => {
    phases[id] = phase;
    log('phase', id, phase, {
      owner: orchestrator.getSession(),
      frozenY: orchestrator.getFrozenScrollY(),
      scrollY: window.scrollY,
      vh: window.innerHeight,
    });
  };

  const ordered: SectionId[] = ['lifestyle', 'display'];

  const getBinding = (id: SectionId) => bindings[id];

  const activeIncompletePinSection = (): SectionId | null => {
    const lifestyle = getBinding('lifestyle');
    for (const id of ordered) {
      const b = getBinding(id);
      if (!b || b.isComplete()) continue;
      if (id === 'display' && lifestyle && !lifestyle.isComplete()) break;
      if (!b.supportsPin()) continue;
      return id;
    }
    return null;
  };

  const snapToTarget = (target: number) => {
    if (!isAlignedAtTargetScrollY(target)) {
      window.scrollTo(0, target);
    }
  };

  const engage = (id: SectionId, target: number, engageWheel?: WheelEvent) => {
    if (engaging) return;
    const b = getBinding(id);
    if (!b || b.isComplete()) return;
    if (id === 'display') {
      const life = getBinding('lifestyle');
      if (life && !life.isComplete()) return;
    }
    const phase = phases[id];
    if (phase === 'completed' || phase === 'released' || phase === 'locked') {
      return;
    }

    engaging = true;
    try {
      setPhase(id, 'approaching');
      const actualBefore = window.scrollY;
      snapToTarget(target);
      setPhase(id, 'aligned');
      log('align', id, {
        targetScrollY: target,
        actualScrollY: window.scrollY,
        delta: window.scrollY - target,
        beforeSnap: actualBefore,
      });

      if (!orchestrator.tryBeginAt(id, target)) {
        setPhase(id, 'idle');
        requestAnimationFrame(() => checkApproachAndOvershoot());
        return;
      }
      setPhase(id, 'locked');
      log('pin-locked', id, { targetScrollY: target });
      b.onPinLocked(engageWheel);
    } finally {
      engaging = false;
    }
  };

  const checkApproachAndOvershoot = () => {
    if (orchestrator.isViewportFrozen() || orchestrator.heroLocked()) return;
    if (engaging) return;

    const id = activeIncompletePinSection();
    if (!id) return;
    const b = getBinding(id);
    if (!b) return;
    const target = b.getTargetScrollY();
    if (target === null) return;

    const y = window.scrollY;
    const overshot = y > target + SCROLL_ALIGN_TOLERANCE;
    const inWindow =
      y >= target - SCROLL_ALIGN_TOLERANCE && y <= target + SCROLL_ALIGN_TOLERANCE;
    if (overshot || inWindow) {
      engage(id, target);
    }
  };

  const markSectionAnimating = (id: SectionId) => {
    setPhase(id, 'animating');
  };

  const resetPinPhase = (id: SectionId) => {
    if (phases[id] === 'locked' || phases[id] === 'animating') {
      setPhase(id, 'idle');
    }
  };

  const onWheel = (event: WheelEvent) => {
    if (orchestrator.heroLocked()) return;
    if (orchestrator.isViewportFrozen()) return;
    if (engaging) {
      event.preventDefault();
      return;
    }

    const id = activeIncompletePinSection();
    if (!id) return;
    const b = getBinding(id);
    if (!b) return;
    const target = b.getTargetScrollY();
    if (target === null) return;

    const y = window.scrollY;
    if (event.deltaY <= 0) {
      if (y < target - window.innerHeight * 0.5) return;
      return;
    }

    const band = Math.min(520, window.innerHeight * 0.6);
    const inApproachBand = y >= target - band && y <= target + band;
    const wouldReachTarget = y + event.deltaY >= target - SCROLL_ALIGN_TOLERANCE;
    const alreadyPast = y > target + SCROLL_ALIGN_TOLERANCE;

    if (inApproachBand && (wouldReachTarget || alreadyPast || y >= target - 120)) {
      event.preventDefault();
      engage(id, target, event);
    }
  };

  const onScroll = () => {
    checkApproachAndOvershoot();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (orchestrator.heroLocked() || orchestrator.isViewportFrozen()) return;
    const id = activeIncompletePinSection();
    if (!id) return;
    const b = getBinding(id);
    const target = b?.getTargetScrollY();
    if (target === null || target === undefined) return;

    const scrollKeys = [' ', 'PageDown', 'ArrowDown', 'End'];
    if (!scrollKeys.includes(event.key)) return;

    const y = window.scrollY;
    if (event.key === 'End' || y + 400 >= target - SCROLL_ALIGN_TOLERANCE) {
      event.preventDefault();
      engage(id, target);
    }
  };

  const registerPinEngageWatcher = (id: SectionId, b: SectionBinding) => {
    if (!b.supportsPin()) return;
    const st = ScrollTrigger.create({
      trigger: b.element,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: () => {
        if (orchestrator.heroLocked()) return;
        if (phases[id] === 'locked' || phases[id] === 'animating') return;
        if (b.isComplete()) return;
        if (id === 'display' && !getBinding('lifestyle')?.isComplete()) return;
        const target = b.getTargetScrollY();
        if (target === null) return;
        const y = window.scrollY;
        if (y > target + SCROLL_ALIGN_TOLERANCE || Math.abs(y - target) <= SCROLL_ALIGN_TOLERANCE * 4) {
          engage(id, target);
        }
      },
    });
    pinEngageSt.push(st);
  };

  const registerFallback = (id: SectionId, b: SectionBinding) => {
    if (b.supportsPin()) return;
    const st = ScrollTrigger.create({
      trigger: b.element,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        if (b.isComplete()) return;
        if (id === 'display' && !getBinding('lifestyle')?.isComplete()) return;
        log('fallback-enter', id);
        setPhase(id, 'completed');
        b.playScrollFallback?.();
      },
    });
    fallbackSt.push(st);
  };

  const refreshSection = (id: SectionId) => {
    const b = getBinding(id);
    if (!b) return;
    const target = b.getTargetScrollY();
    log('refresh', id, { targetScrollY: target, supportsPin: b.supportsPin() });
    if (!started || orchestrator.isViewportFrozen()) return;
    requestAnimationFrame(() => checkApproachAndOvershoot());
  };

  const bindSection = (id: SectionId, binding: SectionBinding) => {
    bindings[id] = binding;
    setPhase(id, 'idle');
    registerPinEngageWatcher(id, binding);
    registerFallback(id, binding);
  };

  const markSectionComplete = (id: SectionId) => {
    setPhase(id, 'completed');
    if (orchestrator.getSession() === id) {
      orchestrator.completeSession();
    }
    setPhase(id, 'released');
    log('timeline-end', id, {
      scrollY: window.scrollY,
      frozenY: orchestrator.getFrozenScrollY(),
    });
    requestAnimationFrame(() => checkApproachAndOvershoot());
  };

  const start = () => {
    if (started) return;
    started = true;
    controller = new AbortController();
    const { signal } = controller;
    window.addEventListener('wheel', onWheel, { passive: false, capture: true, signal });
    window.addEventListener('scroll', onScroll, { passive: true, signal });
    window.addEventListener('keydown', onKeyDown, { capture: true, signal });
    window.addEventListener('resize', () => {
      ordered.forEach((id) => refreshSection(id));
    }, { signal });
    log('gate-start');
    requestAnimationFrame(() => checkApproachAndOvershoot());
  };

  const stop = () => {
    started = false;
    controller?.abort();
    controller = undefined;
    fallbackSt.forEach((st) => st.kill());
    fallbackSt = [];
    pinEngageSt.forEach((st) => st.kill());
    pinEngageSt = [];
    engaging = false;
    orchestrator.forceCleanup();
    ordered.forEach((id) => setPhase(id, 'idle'));
  };

  const afterLayoutReady = (id: SectionId, element: HTMLElement) =>
    whenHomeLayoutReady(element).then(() => {
      refreshSection(id);
    });

  return {
    bindSection,
    markSectionComplete,
    markSectionAnimating,
    resetPinPhase,
    start,
    stop,
    refreshSection,
    afterLayoutReady,
    getPhase: (id: SectionId) => phases[id],
    logState: () => {
      ordered.forEach((id) => {
        const b = getBinding(id);
        log('state-dump', id, {
          phase: phases[id],
          target: b?.getTargetScrollY() ?? null,
          complete: b?.isComplete() ?? null,
          scrollY: window.scrollY,
        });
      });
    },
  };
}

export function createLifestyleBinding(
  section: HTMLElement,
  opts: {
    isComplete: () => boolean;
    onPinLocked: (engageWheel?: WheelEvent) => void;
    playScrollFallback: () => void;
  },
): SectionBinding {
  return {
    element: section,
    getTargetScrollY: () => getLifestyleTargetScrollY(section),
    supportsPin: () => supportsLifestylePinExperience(section),
    isComplete: opts.isComplete,
    onPinLocked: opts.onPinLocked,
    playScrollFallback: opts.playScrollFallback,
  };
}

export function createDisplayBinding(
  section: HTMLElement,
  opts: {
    isComplete: () => boolean;
    onPinLocked: (engageWheel?: WheelEvent) => void;
    playScrollFallback: () => void;
  },
): SectionBinding {
  return {
    element: section,
    getTargetScrollY: () => getDisplayTargetScrollY(section),
    supportsPin: () => supportsDisplayPinExperience(section),
    isComplete: opts.isComplete,
    onPinLocked: opts.onPinLocked,
    playScrollFallback: opts.playScrollFallback,
  };
}