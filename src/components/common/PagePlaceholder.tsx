import './PagePlaceholder.css';

interface PagePlaceholderProps {
  title: string;
  /** 오버레이 헤더 가독성 검수용 임시 배경 (실제 HERO 아님) */
  reviewBackdrop?: boolean;
}

export function PagePlaceholder({ title, reviewBackdrop = false }: PagePlaceholderProps) {
  return (
    <main
      className={`rv-placeholder${reviewBackdrop ? ' rv-placeholder--backdrop' : ''}`}
    >
      <p className="rv-placeholder__text">{title} — 개발 예정</p>
    </main>
  );
}
