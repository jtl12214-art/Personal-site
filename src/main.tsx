import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'pretendard/dist/web/variable/pretendardvariable.css';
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

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>
);
