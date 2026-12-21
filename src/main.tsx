import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import '@/styles/normalize.css';
import '@/styles/reset.css';
import '@/styles/commons.css';
import '@/styles/style.css';
import '@/hooks/useGsapScrollTrigger';
import { App } from '@/App';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element (#root) was not found.');
}

/** dev HMR / 새로고침 중 body fixed가 남으면 빈 화면이 될 수 있음 */
function resetOrphanedHomeScrollLock() {
  const hadFixed = document.body.style.position === 'fixed';
  const topRaw = document.body.style.top;
  const scrollY = topRaw ? Math.abs(parseInt(topRaw, 10) || 0) : 0;
  document.body.style.removeProperty('position');
  document.body.style.removeProperty('top');
  document.body.style.removeProperty('left');
  document.body.style.removeProperty('width');
  document.documentElement.style.removeProperty('overflow');
  document.documentElement.style.removeProperty('overflow-y');
  document.documentElement.style.removeProperty('min-height');
  document.documentElement.style.removeProperty('scrollbar-gutter');
  document.documentElement.classList.remove('rv-home-viewport-frozen');
  document.body.style.removeProperty('overflow');
  document.body.style.removeProperty('overflow-y');
  document.querySelector('.home-hero')?.removeAttribute('data-scroll-locked');
  if (hadFixed && scrollY > 0) {
    window.scrollTo(0, scrollY);
  }
}

resetOrphanedHomeScrollLock();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
