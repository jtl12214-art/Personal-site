import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getHeaderTheme } from '@/constants/navigation';

export function RootLayout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return (
    <div className="rv-app">
      <Header theme={getHeaderTheme(pathname)} />
      <Outlet />
      <Footer />
    </div>
  );
}
