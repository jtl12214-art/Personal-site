import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { ROUTE_DOCUMENT_META } from './routeMeta';
import { useDocumentMeta } from './useDocumentMeta';

export function RouteDocumentMeta() {
  const { pathname } = useLocation();

  const meta = useMemo(() => {
    if (pathname === ROUTES.NEWSROOM) {
      return null;
    }
    const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    const base = ROUTE_DOCUMENT_META[normalized];
    if (!base) return null;
    const canonicalPath = normalized === ROUTES.ROOT ? ROUTES.ROOT : normalized;
    return { ...base, canonicalPath };
  }, [pathname]);

  useDocumentMeta(meta);

  return null;
}