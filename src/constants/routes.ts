export const ROUTES = {
  ROOT: '/',
  ABOUT: '/about',
  FLOW18: '/flow18',
  PIVOT27: '/pivot27',
  ESG: '/esg',
  NEWSROOM: '/newsroom',
  SUPPORT: '/support',
  PARTNERSHIP: '/partnership',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];
