import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { NOT_FOUND_DOCUMENT_META } from '@/seo/routeMeta';
import { useDocumentMeta } from '@/seo/useDocumentMeta';
import './not-found.css';

export function NotFoundPage() {
  const { pathname, search } = useLocation();
  const notFoundMeta = useMemo(
    () => ({
      ...NOT_FOUND_DOCUMENT_META,
      canonicalPath: `${pathname}${search}`,
    }),
    [pathname, search],
  );
  useDocumentMeta(notFoundMeta);

  return (
    <main className="rv-not-found">
      <div className="rv-container rv-not-found__inner">
        <p className="rv-not-found__code" aria-hidden="true">
          404
        </p>
        <h1 className="rv-not-found__title">페이지를 찾을 수 없습니다.</h1>
        <p className="rv-not-found__desc">
          요청하신 페이지가 존재하지 않거나 주소가 변경되었을 수 있습니다.
        </p>
        <Link to={ROUTES.ROOT} className="rv-not-found__home">
          홈으로 돌아가기
        </Link>
      </div>
    </main>
  );
}