/** FLOW 18 HERO LCP — preload href와 <img src>가 동일 경로를 사용해야 함 */
export const FLOW18_HERO_LCP_SRC = '/assets/images/flow18/1P.webp';

export const FLOW18_HERO_LCP_PRELOAD_HREF = encodeURI(FLOW18_HERO_LCP_SRC);

const PRELOAD_MARKER = 'data-rv-hero-lcp-preload';

/** HEAD에 LCP HERO preload 링크 1회만 추가 (직접 접속·인라인 스크립트와 중복 방지) */
export function ensureFlow18HeroPreloadLink(): void {
  if (typeof document === 'undefined') return;
  const href = FLOW18_HERO_LCP_PRELOAD_HREF;
  if (document.head.querySelector(`link[${PRELOAD_MARKER}="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = href;
  link.setAttribute('fetchpriority', 'high');
  link.setAttribute(PRELOAD_MARKER, href);
  document.head.appendChild(link);
}