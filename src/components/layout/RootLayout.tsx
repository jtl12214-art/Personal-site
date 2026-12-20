import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getHeaderTheme } from '@/constants/navigation';
import { RouteDocumentMeta } from '@/seo/RouteDocumentMeta';

export function RootLayout() {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return (
    <div className="rv-app">
      <RouteDocumentMeta />
      <Header theme={getHeaderTheme(pathname)} />
      <Outlet />
      <Footer />
    </div>
  );
}
