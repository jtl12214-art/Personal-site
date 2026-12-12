import { useRef, useState } from 'react';
import { articles, type NewsArticle } from './articles';
import './newsroom.css';

const YEARS = ['2026', '2025', '2024', '2023', '2022'];
const IMAGE_ROOT = '/assets/images/newsroom/';

function ArticleDetail({ article, onReturn }: { article: NewsArticle; onReturn: () => void }) {
  return (
    <div className="news-detail__inner" data-date={article.date}>
      <header className="news-detail__header">
        <h2 id="news-headline">{article.headline}</h2>
        <time dateTime={article.date.replaceAll('.', '-')}>{article.date.replaceAll('.', '. ')}</time>
        <span>NEWSROOM / 기업 소식</span>
        <p>{article.introduction}</p>
      </header>
      <div className="news-detail__photos">
        {article.photos.map(({ file, caption }) => (
          <figure key={file}>
            <img src={IMAGE_ROOT + file} width={768} height={576} alt="" />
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
        <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true">
          <path d="M16 8H1M8 15L1 8L8 1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        뉴스룸 목록
      </button>
    </div>
  );
}

export function NewsroomPage() {
  const [year, setYear] = useState(YEARS[0]);
  const [selected, setSelected] = useState(articles[0]);
  const list = useRef<HTMLElement>(null);
  const detail = useRef<HTMLElement>(null);
  const results = articles.filter((article) => article.date.startsWith(year));

  function openArticle(article: NewsArticle) {
    setSelected(article);
    detail.current?.focus({ preventScroll: true });
    detail.current?.scrollIntoView();
  }

  return (
    <main className="newsroom">
      <section className="news-list" aria-labelledby="news-title">
        <header className="news-list__header">
          <p>RV NEWSROOM</p>
          <h1 id="news-title">RV의 소식을 전합니다.</h1>
          <p>기술과 브랜드, 기업의 새로운 이야기를 만나보세요.</p>
        </header>
        <div className="news-list__grid">
          <div className="news-list__column">
            <nav ref={list} tabIndex={-1} aria-label="뉴스룸 목록">
              <ol>
                {results.map((article) => (
                  <li key={article.date}>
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
                <button key={value} type="button" aria-pressed={value === year} onClick={() => setYear(value)}>
                  {value}
                </button>
              ))}
            </div>
          </div>
          {results.length > 0 && (
            <button type="button" className="news-list__cover" onClick={() => openArticle(articles[0])} aria-label={articles[0].headline}>
              <img src={IMAGE_ROOT + '1P.png'} width={636} height={570} alt="" />
            </button>
          )}
        </div>
      </section>
      {results.length > 0 && (
        <article id="news-article" ref={detail} tabIndex={-1} aria-labelledby="news-headline" className="news-detail">
          <ArticleDetail article={selected} onReturn={() => {
            list.current?.focus({ preventScroll: true });
            window.scrollTo(0, 0);
          }} />
        </article>
      )}
    </main>
  );
}
