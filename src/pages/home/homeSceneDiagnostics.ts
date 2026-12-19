import { gsap, ScrollTrigger } from '@/hooks/useGsapScrollTrigger';
import type { HomePinSession } from './sectionScrollPin';

type DiagTimeline = gsap.core.Timeline;

const GSAP_DIAG_REF = gsap;

/** HOME SCENE 03·04 진단 (localStorage.rvHomeDiag === '1' 또는 ?rvHomeDiag=1) */
export const HOME_DIAG_STORAGE_KEY = 'rvHomeDiag';

const MAX_EVENTS = 500;

export type HomeDiagScene = 'hero' | 'lifestyle' | 'display' | 'trust' | 'newsroom' | 'explore' | 'pin' | 'system';

type DiagEvent = {
  perfMs: number;
  scene: HomeDiagScene;
  event: string;
  detail?: Record<string, unknown>;
};

type DiagCounters = {
  display: {
    startWheelSession: number;
    onPinned: number;
    attachWheelPlay: number;
    finishDisplay: number;
    onScrollPlay: number;
    useGsapCleanup: number;
  };
  trust: {
    startWheelSession: number;
    onPinned: number;
    attachWheelPlay: number;
    finishTrust: number;
    onScrollPlay: number;
    canStartBlocked: number;
  };
  lifestyle: { finishLifestyle: number };
  pin: {
    tryBeginOk: number;
    tryBeginFail: number;
    completeSession: number;
    endIfSession: number;
    forceCleanup: number;
    freeze: number;
    unfreeze: number;
    scrollTo: number;
  };
  engage: {
    tryEngageSkipped: number;
    tryEngagePinSuccess: number;
    onScrollPlay: number;
    refresh: number;
    retryEngage: number;
  };
  wheelPlay: {
    attach: number;
    detach: number;
    onCancelled: number;
    tryCompleteSession: number;
    timelineRegression: number;
  };
};

const counters: DiagCounters = {
  display: {
    startWheelSession: 0,
    onPinned: 0,
    attachWheelPlay: 0,
    finishDisplay: 0,
    onScrollPlay: 0,
    useGsapCleanup: 0,
  },
  trust: {
    startWheelSession: 0,
    onPinned: 0,
    attachWheelPlay: 0,
    finishTrust: 0,
    onScrollPlay: 0,
    canStartBlocked: 0,
  },
  lifestyle: { finishLifestyle: 0 },
  pin: {
    tryBeginOk: 0,
    tryBeginFail: 0,
    completeSession: 0,
    endIfSession: 0,
    forceCleanup: 0,
    freeze: 0,
    unfreeze: 0,
    scrollTo: 0,
  },
  engage: {
    tryEngageSkipped: 0,
    tryEngagePinSuccess: 0,
    onScrollPlay: 0,
    refresh: 0,
    retryEngage: 0,
  },
  wheelPlay: {
    attach: 0,
    detach: 0,
    onCancelled: 0,
    tryCompleteSession: 0,
    timelineRegression: 0,
  },
};

const events: DiagEvent[] = [];
let scrollTriggerRefreshPatched = false;
let nextTimelineId = 0;

let stateSnapshot: (() => Record<string, unknown>) | null = null;

export function isHomeSceneDiagEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(HOME_DIAG_STORAGE_KEY) === '1') return true;
    return new URLSearchParams(window.location.search).get('rvHomeDiag') === '1';
  } catch {
    return false;
  }
}

export function homeDiagSetStateProvider(provider: () => Record<string, unknown>): void {
  if (!isHomeSceneDiagEnabled()) return;
  stateSnapshot = provider;
}

function snapshotPin(): Record<string, unknown> {
  const hero = document.querySelector<HTMLElement>('.home-hero');
  return {
    scrollY: Math.round(window.scrollY),
    heroScrollLocked: hero?.dataset.scrollLocked === 'true',
    htmlFrozen: document.documentElement.classList.contains('rv-home-viewport-frozen'),
    ...(stateSnapshot?.() ?? {}),
  };
}

export function homeDiagRecord(
  scene: HomeDiagScene,
  event: string,
  detail?: Record<string, unknown>,
  counter?: { bucket: keyof DiagCounters; field: string },
): void {
  if (!isHomeSceneDiagEnabled()) return;
  if (counter) {
    const bucket = counters[counter.bucket] as Record<string, number>;
    if (bucket && typeof bucket[counter.field] === 'number') {
      bucket[counter.field] += 1;
    }
  }
  const row: DiagEvent = {
    perfMs: Math.round(performance.now()),
    scene,
    event,
    detail: { ...snapshotPin(), ...detail },
  };
  events.push(row);
  if (events.length > MAX_EVENTS) {
    events.splice(0, events.length - MAX_EVENTS);
  }
  console.info(`[rv-home-diag] ${event}`, row.detail);
}

export function homeDiagNextTimelineId(scene: string): number {
  nextTimelineId += 1;
  homeDiagRecord('system', 'timeline-created', { scene, timelineId: nextTimelineId });
  return nextTimelineId;
}

export function homeDiagProbeTimeline(
  timeline: DiagTimeline,
  meta: { scene: HomeDiagScene; timelineId: number },
): void {
  if (!isHomeSceneDiagEnabled()) return;
  const markReset = (method: string, args: unknown[]) => {
    const first = args[0];
    const isReset =
      method === 'restart' ||
      (method === 'play' && (first === 0 || first === '+=0')) ||
      (method === 'progress' && typeof first === 'number' && first <= 0.001) ||
      (method === 'time' && typeof first === 'number' && first <= 0.001);
    if (!isReset) return;
    homeDiagRecord(meta.scene, `timeline.${method}`, {
      timelineId: meta.timelineId,
      args: JSON.stringify(args),
      stack: new Error().stack,
    });
  };

  const bind =
    <K extends 'progress' | 'time' | 'play' | 'restart' | 'pause' | 'invalidate'>(
      method: K,
    ): DiagTimeline[K] => {
      const original = timeline[method].bind(timeline) as (...a: unknown[]) => unknown;
      return ((...args: unknown[]) => {
        markReset(method, args);
        return original(...args);
      }) as DiagTimeline[K];
    };

  timeline.progress = bind('progress');
  timeline.time = bind('time');
  timeline.play = bind('play');
  timeline.restart = bind('restart');
  timeline.pause = bind('pause');
  timeline.invalidate = bind('invalidate');
}

export function homeDiagRecordWheelTimeRegression(
  scene: HomeDiagScene,
  detail: Record<string, unknown>,
): void {
  homeDiagRecord(scene, 'wheelPlay.timeline-regression', detail, {
    bucket: 'wheelPlay',
    field: 'timelineRegression',
  });
}

export function homeDiagRecordCommittedSegment(
  sessionId: HomePinSession,
  from: number,
  to: number,
  reason: string,
): void {
  if (from === to) return;
  homeDiagRecord(sessionId === 'trust' ? 'trust' : 'display', 'wheelPlay.committedSegment', {
    from,
    to,
    reason,
  });
}

export function homeDiagRecordLayoutReady(section: string, phase: 'images-done' | 'refresh'): void {
  homeDiagRecord('system', `layout-ready.${phase}`, { section });
}

export function homeDiagRecordScrollTo(source: string, y: number): void {
  homeDiagRecord('pin', 'scrollTo', { source, y }, { bucket: 'pin', field: 'scrollTo' });
}

function buildExportPayload(): object {
  return {
    exportedAt: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    href: typeof location !== 'undefined' ? location.href : '',
    counters: { ...counters },
    events: [...events],
    gsapVersion: GSAP_DIAG_REF.version,
    flags: {
      rvHomeDiag: isHomeSceneDiagEnabled(),
      rvSegmentAutoDebug:
        typeof localStorage !== 'undefined' && localStorage.getItem('rvSegmentAutoDebug') === '1',
      rvHomeScrollDebug:
        typeof localStorage !== 'undefined' && localStorage.getItem('rvHomeScrollDebug') === '1',
    },
  };
}

export function installHomeSceneDiagnostics(): void {
  if (typeof window === 'undefined') return;

  const api = {
    enable: () => {
      localStorage.setItem(HOME_DIAG_STORAGE_KEY, '1');
      return 'rvHomeDiag enabled — hard refresh the page, then reproduce the issue.';
    },
    disable: () => {
      localStorage.removeItem(HOME_DIAG_STORAGE_KEY);
      return 'rvHomeDiag disabled.';
    },
    clear: () => {
      events.length = 0;
      return 'rvHomeDiag event buffer cleared.';
    },
    status: () => ({
      enabled: isHomeSceneDiagEnabled(),
      eventCount: events.length,
      counters,
    }),
    export: () => JSON.stringify(buildExportPayload(), null, 2),
    copy: async () => {
      const text = JSON.stringify(buildExportPayload(), null, 2);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return `Copied ${events.length} events to clipboard.`;
      }
      return text;
    },
  };

  window.rvHomeDiag = api;

  if (!isHomeSceneDiagEnabled() || scrollTriggerRefreshPatched) return;
  scrollTriggerRefreshPatched = true;
  const originalRefresh = ScrollTrigger.refresh.bind(ScrollTrigger);
  ScrollTrigger.refresh = ((...args: Parameters<typeof ScrollTrigger.refresh>) => {
    homeDiagRecord('system', 'ScrollTrigger.refresh', {
      stack: new Error().stack?.split('\n').slice(1, 6).join('\n'),
    });
    counters.engage.refresh += 1;
    return originalRefresh(...args);
  }) as typeof ScrollTrigger.refresh;

  const originalClear = ScrollTrigger.clearScrollMemory?.bind(ScrollTrigger);
  if (originalClear) {
    ScrollTrigger.clearScrollMemory = () => {
      homeDiagRecord('system', 'ScrollTrigger.clearScrollMemory', {});
      return originalClear();
    };
  }
}

declare global {
  interface Window {
    rvHomeDiag?: {
      enable: () => string;
      disable: () => string;
      clear: () => string;
      status: () => { enabled: boolean; eventCount: number; counters: DiagCounters };
      export: () => string;
      copy: () => Promise<string>;
    };
  }
}