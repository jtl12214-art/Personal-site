/** 뷰포트 상·하단 여백 (헤더·브라우저 UI 감안, px) */
export const FRAME_VIEWPORT_TOP = 64;
export const FRAME_VIEWPORT_BOTTOM = 40;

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

/** 블록 상단이 FRAME_VIEWPORT_TOP에 오도록 하는 절대 scrollY */
export function computeTargetScrollYForBlock(block: HTMLElement): number {
  const rect = block.getBoundingClientRect();
  return Math.round(window.scrollY + rect.top - FRAME_VIEWPORT_TOP);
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
  const block = section.querySelector<HTMLElement>('.home-container');
  if (!block) return null;
  return computeTargetScrollYForBlock(block);
}

/** 디스플레이 핀: 섹션 루트 기준 (padding-top 53px — 그리드만 맞추면 프레임이 위로 붙어 보임) */
export function getDisplayTargetScrollY(section: HTMLElement): number | null {
  if (!supportsDisplayPinExperience(section)) return null;
  return computeTargetScrollYForBlock(section);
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