/** 모바일(<768px) — 스크롤·Pin 애니메이션 경량화, HERO 수동 전환 */
export const HOME_MOBILE_LIGHT_MQ = '(max-width: 767px)';

/** PC 레이아웃·Pin 최소 너비 */
export const HOME_PC_LAYOUT_MQ = '(min-width: 1200px)';

/** 마우스·정밀 포인터(휠·Pin) 환경 */
export const HOME_FINE_POINTER_MQ = '(hover: hover) and (pointer: fine)';

export function isHomeMobileLightExperience(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(HOME_MOBILE_LIGHT_MQ).matches;
}

/** ≥1200px이면서 hover·fine pointer — PC Pin·HERO 잠금·자동재생 풀 경험 */
export function supportsHomePcRichInteraction(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia(HOME_PC_LAYOUT_MQ).matches &&
    window.matchMedia(HOME_FINE_POINTER_MQ).matches
  );
}

export function supportsHomeHeroTouchSwipe(): boolean {
  return !supportsHomePcRichInteraction();
}