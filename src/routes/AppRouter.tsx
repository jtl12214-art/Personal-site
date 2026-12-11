import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { RootLayout } from '@/components/layout/RootLayout';
import { ROUTES } from '@/constants/routes';

function SetupStatusView() {
  return (
    <main className="rv-setup-status">
      <p className="rv-setup-status__message">RV — 개발 환경 구축 완료</p>
    </main>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RootLayout />}>
          <Route path={ROUTES.ROOT} element={<SetupStatusView />} />
          <Route path="*" element={<SetupStatusView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
