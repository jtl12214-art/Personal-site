/** 뷰포트 상·하단 여백 (헤더·브라우저 UI 감안, px) */
export const FRAME_VIEWPORT_TOP = 64;
export const FRAME_VIEWPORT_BOTTOM = 40;

/** 라이프스타일(2페이지) 핀: H1과 뷰포트 상단 사이 간격 (px) */
export const LIFESTYLE_PIN_H1_VIEWPORT_TOP = 36;

/** 라이프스타일(2페이지) 핀: 카드 그리드 하단과 뷰포트 하단 사이 간격 (px) */
export const LIFESTYLE_PIN_VIEWPORT_BOTTOM = 20;

/** 예전 정지 구간(1080~1092) 대비 핀 목표 보정 허용 (px) */
export const LIFESTYLE_PIN_ALIGN_OVERSHOOT_MAX = 128;

/** 디스플레이(3페이지) 핀: 와이드 배너 상단 최소 여백 (px, 균형 계산 하한) */
export const DISPLAY_PIN_MIN_VIEWPORT_TOP = 32;

/** 디스플레이(3페이지) 핀: 그리드 하단 최소 여백 (px) */
export const DISPLAY_PIN_MIN_VIEWPORT_BOTTOM = 20;

/** 디스플레이 핀: 빠른 휠 overshoot scrollTo 보정 허용 (px) */
export const DISPLAY_PIN_ALIGN_OVERSHOOT_MAX = 128;

/** TRUST(4페이지) 핀: 상단·하단 최소 여백 (px) */
export const TRUST_PIN_MIN_VIEWPORT_TOP = 48;
export const TRUST_PIN_MIN_VIEWPORT_BOTTOM = 24;
export const TRUST_PIN_ALIGN_OVERSHOOT_MAX = 128;

/** 목표 scrollY와 실제 scrollY 허용 오차 (px) */
export const SCROLL_ALIGN_TOLERANCE = 3;

export type SectionFrameMetrics = {
  viewportHeight: number;
  scrollY: number;
  blockTop: number;
  blockBottom: number;
  blockHeight: number;
  fitsInViewport: boolean;
  ready: boolean;
};

function measureBlock(block: HTMLElement): Omit<SectionFrameMetrics, 'ready'> {
  const viewportHeight = window.innerHeight;
  const scrollY = window.scrollY;
  const rect = block.getBoundingClientRect();
  const available = viewportHeight - FRAME_VIEWPORT_TOP - FRAME_VIEWPORT_BOTTOM;
  const fitsInViewport = rect.height <= available + 1;
  return {
    viewportHeight,
    scrollY,
    blockTop: rect.top,
    blockBottom: rect.bottom,
    blockHeight: rect.height,
    fitsInViewport,
  };
}

/** 제목·설명·카드 3열이 뷰포트 안에 들어온 뒤 true */
export function isLifestyleIntroFrameReady(section: HTMLElement): boolean {
  const block = section.querySelector<HTMLElement>('.home-container');
  if (!block) return false;
  const m = measureBlock(block);
  if (m.fitsInViewport) {
    return m.blockTop >= FRAME_VIEWPORT_TOP && m.blockBottom <= m.viewportHeight - FRAME_VIEWPORT_BOTTOM;
  }
  const head = section.querySelector<HTMLElement>('.home-section-head');
  const grid = section.querySelector<HTMLElement>('.home-lifestyle__grid');
  if (!head || !grid) return false;
  const headRect = head.getBoundingClientRect();
  const gridRect = grid.getBoundingClientRect();
  return (
    headRect.top >= FRAME_VIEWPORT_TOP &&
    gridRect.bottom <= m.viewportHeight - FRAME_VIEWPORT_BOTTOM &&
    gridRect.top >= FRAME_VIEWPORT_TOP
  );
}

export function getLifestyleFrameMetrics(section: HTMLElement): SectionFrameMetrics {
  const block = section.querySelector<HTMLElement>('.home-container');
  if (!block) {
    return {
      viewportHeight: window.innerHeight,
      scrollY: window.scrollY,
      blockTop: 0,
      blockBottom: 0,
      blockHeight: 0,
      fitsInViewport: false,
      ready: false,
    };
  }
  const base = measureBlock(block);
  return { ...base, ready: isLifestyleIntroFrameReady(section) };
}

/** 와이드·하단 그리드가 의도된 프레임에 들어온 뒤 true */
export function isDisplayGridFrameReady(section: HTMLElement): boolean {
  const grid = section.querySelector<HTMLElement>('.home-display__grid');
  if (!grid) return false;
  const sectionRect = section.getBoundingClientRect();
  const m = measureBlock(section);
  if (m.fitsInViewport) {
    return (
      sectionRect.top >= FRAME_VIEWPORT_TOP &&
      sectionRect.bottom <= m.viewportHeight - FRAME_VIEWPORT_BOTTOM
    );
  }
  const wide = section.querySelector<HTMLElement>('.home-display__wide');
  const right = section.querySelector<HTMLElement>('.home-display__right');
  if (!wide || !right) return false;
  const wideRect = wide.getBoundingClientRect();
  const rightRect = right.getBoundingClientRect();
  const sectionAnchored = sectionRect.top >= FRAME_VIEWPORT_TOP - 2;
  const wideFits =
    wideRect.top >= FRAME_VIEWPORT_TOP + 40 &&
    wideRect.bottom <= m.viewportHeight * 0.58;
  const bottomVisible = rightRect.bottom <= m.viewportHeight - FRAME_VIEWPORT_BOTTOM;
  return sectionAnchored && wideFits && bottomVisible;
}

function availableViewportHeight(): number {
  return window.innerHeight - FRAME_VIEWPORT_TOP - FRAME_VIEWPORT_BOTTOM;
}

/** 블록 상단이 viewportTop에 오도록 하는 절대 scrollY */
export function computeTargetScrollYForBlock(
  block: HTMLElement,
  viewportTop: number = FRAME_VIEWPORT_TOP,
): number {
  const rect = block.getBoundingClientRect();
  return Math.round(window.scrollY + rect.top - viewportTop);
}

export function isAlignedAtTargetScrollY(targetScrollY: number): boolean {
  return Math.abs(window.scrollY - targetScrollY) <= SCROLL_ALIGN_TOLERANCE;
}

/** 데스크톱(≥1024px)에서만 body fixed 핀 — 높이 1px 차이로 핀만 꺼지는 경우(125% 배율 등) 방지 */
const DESKTOP_SECTION_PIN_MQ = '(min-width: 1024px)';

export function supportsLifestylePinExperience(section: HTMLElement): boolean {
  if (!window.matchMedia(DESKTOP_SECTION_PIN_MQ).matches) return false;
  return !!section.querySelector<HTMLElement>('.home-container');
}

export function supportsDisplayPinExperience(section: HTMLElement): boolean {
  if (!window.matchMedia(DESKTOP_SECTION_PIN_MQ).matches) return false;
  return !!section.querySelector<HTMLElement>('.home-display__grid');
}

/** 콘텐츠 블록이 여백 포함 뷰포트 안에 들어가는지 (디버그·프레임 판정용) */
export function lifestyleBlockFitsInViewport(section: HTMLElement): boolean {
  const block = section.querySelector<HTMLElement>('.home-container');
  if (!block) return false;
  return block.getBoundingClientRect().height <= availableViewportHeight() + 1;
}

export function displayBlockFitsInViewport(section: HTMLElement): boolean {
  const grid = section.querySelector<HTMLElement>('.home-display__grid');
  if (!grid) return false;
  return grid.getBoundingClientRect().height <= availableViewportHeight() + 1;
}

export function getLifestyleTargetScrollY(section: HTMLElement): number | null {
  if (!supportsLifestylePinExperience(section)) return null;
  const title = section.querySelector<HTMLElement>('.home-section-title');
  const grid = section.querySelector<HTMLElement>('.home-lifestyle__grid');
  if (!title || !grid) return null;

  const scrollY = window.scrollY;
  const viewportHeight = window.innerHeight;
  const titleRect = title.getBoundingClientRect();
  const gridRect = grid.getBoundingClientRect();

  let target = Math.round(scrollY + titleRect.top - LIFESTYLE_PIN_H1_VIEWPORT_TOP);

  const gridBottomAtTarget =
    gridRect.bottom - titleRect.top + LIFESTYLE_PIN_H1_VIEWPORT_TOP;
  const maxGridBottom = viewportHeight - LIFESTYLE_PIN_VIEWPORT_BOTTOM;
  if (gridBottomAtTarget > maxGridBottom) {
    target += Math.ceil(gridBottomAtTarget - maxGridBottom);
  }

  return target;
}

/**
 * 디스플레이 핀: 와이드 배너 top ~ 그리드 bottom이 뷰포트에 들어올 때
 * 상·하 여백이 균형을 이루도록 scrollY 계산. 초과 높이면 null(핀 없음).
 */
export function getDisplayTargetScrollY(section: HTMLElement): number | null {
  if (!supportsDisplayPinExperience(section)) return null;
  const grid = section.querySelector<HTMLElement>('.home-display__grid');
  const wide = section.querySelector<HTMLElement>('.home-display__wide');
  if (!grid || !wide) return null;

  const scrollY = window.scrollY;
  const viewportHeight = window.innerHeight;
  const wideRect = wide.getBoundingClientRect();
  const gridRect = grid.getBoundingClientRect();

  const contentSpan = gridRect.bottom - wideRect.top;
  const available =
    viewportHeight - DISPLAY_PIN_MIN_VIEWPORT_TOP - DISPLAY_PIN_MIN_VIEWPORT_BOTTOM;
  if (contentSpan > available + 1) {
    return null;
  }

  let topMargin = Math.round((viewportHeight - contentSpan) / 2);
  const maxTop = viewportHeight - DISPLAY_PIN_MIN_VIEWPORT_BOTTOM - contentSpan;
  topMargin = Math.max(DISPLAY_PIN_MIN_VIEWPORT_TOP, Math.min(topMargin, maxTop));

  let target = Math.round(scrollY + wideRect.top - topMargin);

  const gridBottomAtTarget =
    gridRect.bottom - wideRect.top + topMargin;
  const maxGridBottom = viewportHeight - DISPLAY_PIN_MIN_VIEWPORT_BOTTOM;
  if (gridBottomAtTarget > maxGridBottom) {
    target += Math.ceil(gridBottomAtTarget - maxGridBottom);
  }

  const prev = section.previousElementSibling;
  if (prev instanceof HTMLElement) {
    const prevBottom = prev.getBoundingClientRect().bottom;
    if (prevBottom > 0) {
      target = Math.max(target, Math.ceil(scrollY + prevBottom));
    }
  }

  return target;
}

export function supportsTrustPinExperience(section: HTMLElement): boolean {
  if (!window.matchMedia(DESKTOP_SECTION_PIN_MQ).matches) return false;
  return !!section.querySelector<HTMLElement>('.home-trust__panel');
}

export function getTrustTargetScrollY(section: HTMLElement): number | null {
  if (!supportsTrustPinExperience(section)) return null;
  const head = section.querySelector<HTMLElement>('.home-trust__head');
  const panel = section.querySelector<HTMLElement>('.home-trust__panel');
  if (!head || !panel) return null;

  const scrollY = window.scrollY;
  const viewportHeight = window.innerHeight;
  const headRect = head.getBoundingClientRect();
  const panelRect = panel.getBoundingClientRect();

  const contentSpan = panelRect.bottom - headRect.top;
  const available =
    viewportHeight - TRUST_PIN_MIN_VIEWPORT_TOP - TRUST_PIN_MIN_VIEWPORT_BOTTOM;
  if (contentSpan > available + 1) {
    return null;
  }

  let topMargin = Math.round((viewportHeight - contentSpan) / 2);
  const maxTop = viewportHeight - TRUST_PIN_MIN_VIEWPORT_BOTTOM - contentSpan;
  topMargin = Math.max(TRUST_PIN_MIN_VIEWPORT_TOP, Math.min(topMargin, maxTop));

  let target = Math.round(scrollY + headRect.top - topMargin);

  const panelBottomAtTarget = panelRect.bottom - headRect.top + topMargin;
  const maxPanelBottom = viewportHeight - TRUST_PIN_MIN_VIEWPORT_BOTTOM;
  if (panelBottomAtTarget > maxPanelBottom) {
    target += Math.ceil(panelBottomAtTarget - maxPanelBottom);
  }

  const prev = section.previousElementSibling;
  if (prev instanceof HTMLElement) {
    const prevBottom = prev.getBoundingClientRect().bottom;
    if (prevBottom > 0) {
      target = Math.max(target, Math.ceil(scrollY + prevBottom));
    }
  }

  return target;
}

export function getDisplayFrameMetrics(section: HTMLElement): SectionFrameMetrics {
  const grid = section.querySelector<HTMLElement>('.home-display__grid');
  if (!grid) {
    return {
      viewportHeight: window.innerHeight,
      scrollY: window.scrollY,
      blockTop: 0,
      blockBottom: 0,
      blockHeight: 0,
      fitsInViewport: false,
      ready: false,
    };
  }
  const base = measureBlock(grid);
  return { ...base, ready: isDisplayGridFrameReady(section) };
}