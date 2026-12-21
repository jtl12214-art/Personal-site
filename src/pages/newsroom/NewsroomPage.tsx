import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { normalizeMetaDescription } from '@/seo/documentMeta';
import { NEWSROOM_LIST_DOCUMENT_META } from '@/seo/routeMeta';
import { ROUTES } from '@/constants/routes';
import { useDocumentMeta } from '@/seo/useDocumentMeta';
import { articles, type NewsArticle } from './articles';
import './newsroom.css';

const YEARS = ['2026', '2025', '2024', '2023', '2022'];
const IMAGE_ROOT = '/assets/images/newsroom/';

function useRevealOnView<T extends HTMLElement>(options?: { threshold?: number; rootMargin?: string }) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  });
  const threshold = options?.threshold ?? 0.05;
  const rootMargin = options?.rootMargin ?? '0px';

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
            setVisible(true);
            observer.unobserve(entry.target);
            break;
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, threshold, rootMargin]);

  return { ref, visible };
}

function ArticleDetail({
  article,
  onReturn,
  onExitAnimationEnd,
}: {
  article: NewsArticle;
  onReturn: () => void;
  onExitAnimationEnd: () => void;
}) {
  return (
    <div
      className="news-detail__inner"
      data-date={article.date}
      onAnimationEnd={(event) => {
        if (event.animationName === 'newsDetailSlideUp') {
          onExitAnimationEnd();
        }
      }}
    >
      <header className="news-detail__header">
        <h2 id="news-headline">{article.headline}</h2>
        <time dateTime={article.date.replaceAll('.', '-')}>{article.date.replaceAll('.', '. ')}</time>
        <p>{article.introduction}</p>
      </header>
      <div className="news-detail__photos">
        {article.photos.map(({ file, caption, alt }, photoIndex) => (
          <figure key={file}>
            <img
              src={IMAGE_ROOT + file}
              width={768}
              height={576}
              alt={alt}
              {...(photoIndex > 0 ? { loading: 'lazy' as const } : {})}
            />
            <figcaption><span aria-hidden="true">▶ </span>{caption}</figcaption>
          </figure>
        ))}
      </div>
      <h3>{article.subheading}</h3>
      <p className="news-detail__body">{article.body}</p>
      <div className="news-detail__source">
        {article.sourceUrl ? (
          <a href={article.sourceUrl}>기사 원문 보기</a>
        ) : (
          <span role="link" aria-disabled="true">기사 원문 보기</span>
        )}
      </div>
      <button className="news-detail__return" type="button" onClick={onReturn}>
        <svg width="16" height="14" viewBox="0 0 18 16" aria-hidden="true">
          <path d="M16 8H1M8 15L1 8L8 1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        뉴스룸 목록
      </button>
    </div>
  );
}

export function NewsroomPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const articleParam = searchParams.get('article');
  const paramArticle = articleParam
    ? articles.find((article) => article.date === articleParam)
    : undefined;
  const initialArticle = paramArticle ?? articles[0];
  const [year] = useState(YEARS[0]);
  const [yearNoticeOpen, setYearNoticeOpen] = useState(false);
  const yearTrigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState(initialArticle);
  const [listOnlyMode, setListOnlyMode] = useState(() => !paramArticle);
  const [detailKey, setDetailKey] = useState(0);
  const [isReturning, setIsReturning] = useState(false);
  const list = useRef<HTMLElement>(null);
  const detail = useRef<HTMLElement>(null);
  const returnTimerRef = useRef<number | null>(null);
  const previousArticleParam = useRef<string | null>(articleParam);
  const { ref: headerRef, visible: headerVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.05,
  });
  const { ref: gridRef, visible: gridVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.05,
  });
  const { ref: detailRevealRef, visible: detailVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.05,
    rootMargin: '0px 0px -60px 0px',
  });
  const results = articles.filter((article) => article.date.startsWith(year));

  useEffect(() => {
    if (!yearNoticeOpen) return;
    const trigger = yearTrigger.current;
    confirmButton.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setYearNoticeOpen(false);
      if (event.key !== 'Tab') return;
      const first = closeButton.current;
      const last = confirmButton.current;
      if (document.activeElement !== (event.shiftKey ? last : first)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      trigger?.focus();
    };
  }, [yearNoticeOpen]);

  useLayoutEffect(() => {
    if (!articleParam) return;
    const target = articles.find((article) => article.date === articleParam);
    if (!target) return;
    setSelected(target);
    setListOnlyMode(false);
    setDetailKey((prev) => prev + 1);
    detail.current?.scrollIntoView({ behavior: 'instant' });
  }, [articleParam]);

  useEffect(() => {
    if (previousArticleParam.current && !articleParam) {
      setListOnlyMode(true);
    }
    previousArticleParam.current = articleParam;
  }, [articleParam]);

  const newsroomDocumentMeta = useMemo(() => {
    if (listOnlyMode || isReturning) {
      return { ...NEWSROOM_LIST_DOCUMENT_META, canonicalPath: ROUTES.NEWSROOM };
    }
    const articleKey = articleParam ?? selected.date;
    return {
      title: `${selected.headline} | RV`,
      description: normalizeMetaDescription(selected.introduction),
      ogType: 'article' as const,
      canonicalPath: `${ROUTES.NEWSROOM}?article=${encodeURIComponent(articleKey)}`,
    };
  }, [
    articleParam,
    isReturning,
    listOnlyMode,
    selected.date,
    selected.headline,
    selected.introduction,
  ]);

  useDocumentMeta(newsroomDocumentMeta);

  useEffect(() => {
    return () => {
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
      }
    };
  }, []);

  function completeReturn() {
    if (returnTimerRef.current !== null) {
      window.clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }
    setIsReturning(false);
    setSelected(articles[0]);
    setListOnlyMode(true);
    if (articleParam) {
      setSearchParams({}, { replace: true });
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.current?.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }

  function openArticle(article: NewsArticle) {
    if (returnTimerRef.current !== null) {
      window.clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }
    setIsReturning(false);
    setSelected(article);
    setListOnlyMode(false);
    setDetailKey((prev) => prev + 1);
    detail.current?.focus({ preventScroll: true });
    detail.current?.scrollIntoView();
  }

  function handleReturnToList() {
    if (isReturning) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      completeReturn();
      return;
    }
    setIsReturning(true);
    returnTimerRef.current = window.setTimeout(completeReturn, 700);
  }

  function handleYearClick(value: string, trigger: HTMLButtonElement) {
    if (value === '2026') return;
    yearTrigger.current = trigger;
    setYearNoticeOpen(true);
  }

  return (
    <main className="newsroom">
      <section className="news-list" aria-labelledby="news-title">
        <header
          ref={headerRef}
          className={`news-list__header${headerVisible ? ' is-visible' : ''}`}
        >
          <h1 id="news-title">RV의 소식을 전합니다.</h1>
          <p>기술과 브랜드, 기업의 새로운 이야기를 만나보세요.</p>
        </header>
        <div ref={gridRef} className={`news-list__grid${gridVisible ? ' is-visible' : ''}`}>
          <div className="news-list__column">
            <nav ref={list} tabIndex={-1} aria-label="뉴스룸 목록">
              <ol>
                {results.map((article, index) => (
                  <li
                    key={article.date}
                    style={{ '--item-delay': `${index * 110}ms` } as CSSProperties}
                  >
                    <button type="button" onClick={() => openArticle(article)} aria-controls="news-article">
                      {article.title}
                      <time dateTime={article.date.replaceAll('.', '-')}>{article.date}</time>
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
                        <path d="M2 14L14 2M3 2H14V13" stroke="currentColor" strokeWidth="2" fill="none" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ol>
              {!results.length && <p role="status">등록된 기사가 없습니다.</p>}
            </nav>
            <div className="news-list__years" role="group" aria-label="연도별 필터">
              {YEARS.map((value) => (
                <button key={value} type="button" aria-pressed={value === year} onClick={(event) => handleYearClick(value, event.currentTarget)}>
                  {value}
                </button>
              ))}
            </div>
          </div>
          {results.length > 0 && (
            <button type="button" className="news-list__cover" onClick={() => openArticle(articles[0])} aria-label={articles[0].headline}>
              <img src={IMAGE_ROOT + '1P.webp'} width={636} height={570} alt="" />
            </button>
          )}
        </div>
      </section>
      {results.length > 0 && (
        <article
          id="news-article"
          ref={(node) => {
            detail.current = node;
            detailRevealRef.current = node as HTMLDivElement | null;
          }}
          tabIndex={-1}
          aria-labelledby="news-headline"
          className={`news-detail${detailVisible ? ' is-visible' : ''}${isReturning ? ' is-returning' : ''}`}
        >
          <ArticleDetail
            key={detailKey}
            article={selected}
            onReturn={handleReturnToList}
            onExitAnimationEnd={completeReturn}
          />
        </article>
      )}
      {yearNoticeOpen && (
        <div
          className="newsroom-modal-backdrop"
          role="presentation"
          onClick={() => setYearNoticeOpen(false)}
        >
          <div
            className="newsroom-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="newsroom-notice-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="newsroom-modal__header">
              <h2 id="newsroom-notice-title">RV PORTFOLIO 안내</h2>
              <button
                type="button"
                ref={closeButton}
                className="newsroom-modal__close"
                aria-label="닫기"
                onClick={() => setYearNoticeOpen(false)}
              >
                ×
              </button>
            </div>
            <p className="newsroom-modal__body">
              본 페이지에 소개된 뉴스룸 콘텐츠는 RV의 가상 포트폴리오입니다.
              <br />
              현재 등록된 콘텐츠는 2026년 자료이며, 다른 연도의 게시물은 제공되지 않습니다.
            </p>
            <div className="newsroom-modal__actions">
              <button
                type="button"
                ref={confirmButton}
                className="newsroom-modal__confirm"
                onClick={() => setYearNoticeOpen(false)}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
