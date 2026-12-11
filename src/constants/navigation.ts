import { ROUTES } from '@/constants/routes';

export type HeaderTheme = 'overlay' | 'light';

export interface NavItem {
  label: string;
  to: string;
}

/** Header GNB (design order) */
export const GNB_ITEMS: readonly NavItem[] = [
  { label: 'About Us', to: ROUTES.ABOUT },
  { label: 'FLOW 18', to: ROUTES.FLOW18 },
  { label: 'PIVOT 27', to: ROUTES.PIVOT27 },
  { label: 'ESG', to: ROUTES.ESG },
  { label: '뉴스룸', to: ROUTES.NEWSROOM },
  { label: '고객지원', to: ROUTES.SUPPORT },
];

/** Footer links (as shown in the RV_브랜드.svg footer) */
export const FOOTER_ITEMS: readonly NavItem[] = [
  { label: '브랜드', to: ROUTES.ABOUT },
  { label: 'FLOW 18', to: ROUTES.FLOW18 },
  { label: 'PIVOT 27', to: ROUTES.PIVOT27 },
  { label: 'ESG', to: ROUTES.ESG },
  { label: '뉴스룸', to: ROUTES.NEWSROOM },
  { label: '고객지원', to: ROUTES.SUPPORT },
];

/** TYPE A (overlay on HERO) pages. Every other path uses TYPE B (light). */
export const OVERLAY_HEADER_PATHS: readonly string[] = [
  ROUTES.ABOUT,
  ROUTES.FLOW18,
  ROUTES.PIVOT27,
  ROUTES.ESG,
];

export function getHeaderTheme(pathname: string): HeaderTheme {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return OVERLAY_HEADER_PATHS.includes(normalized) ? 'overlay' : 'light';
}
