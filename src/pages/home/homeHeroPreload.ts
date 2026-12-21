import { HERO_SLIDES } from './homeData';

/** 최초 활성 HERO 슬라이드(LCP 후보) — preload href와 <img src>가 동일 경로를 사용해야 함 */
export const HOME_HERO_LCP_SRC = HERO_SLIDES[0].image;

export const HOME_HERO_LCP_PRELOAD_HREF = encodeURI(HOME_HERO_LCP_SRC);

const PRELOAD_MARKER = 'data-rv-hero-lcp-preload';

/** HEAD에 LCP HERO preload 링크 1회만 추가 (SPA 재진입·인라인 스크립트와 중복 방지) */
export function ensureHomeHeroPreloadLink(): void {
  if (typeof document === 'undefined') return;
  const href = HOME_HERO_LCP_PRELOAD_HREF;
  if (document.head.querySelector(`link[${PRELOAD_MARKER}="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = href;
  link.setAttribute('fetchpriority', 'high');
  link.setAttribute(PRELOAD_MARKER, href);
  document.head.appendChild(link);
}