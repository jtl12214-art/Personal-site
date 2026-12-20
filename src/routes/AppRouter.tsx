import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AboutPage } from '@/pages/about/AboutPage';
import { ESGPage } from '@/pages/esg/ESGPage';
import { Flow18Page } from '@/pages/flow18/Flow18Page';
import { HomePage } from '@/pages/home/HomePage';
import { NewsroomPage } from '@/pages/newsroom/NewsroomPage';
import { Pivot27Page } from '@/pages/pivot27/Pivot27Page';
import { PartnershipPage } from '@/pages/partnership/PartnershipPage';
import { SupportPage } from '@/pages/support/SupportPage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { RootLayout } from '@/components/layout/RootLayout';
import { ROUTES } from '@/constants/routes';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<RootLayout />}>
          <Route path={ROUTES.ROOT} element={<HomePage />} />
          <Route path={ROUTES.ABOUT} element={<AboutPage />} />
          <Route path={ROUTES.FLOW18} element={<Flow18Page />} />
          <Route path={ROUTES.PIVOT27} element={<Pivot27Page />} />
          <Route path={ROUTES.ESG} element={<ESGPage />} />
          <Route path={ROUTES.NEWSROOM} element={<NewsroomPage />} />
          <Route path={ROUTES.SUPPORT} element={<SupportPage />} />
          <Route path={ROUTES.PARTNERSHIP} element={<PartnershipPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
