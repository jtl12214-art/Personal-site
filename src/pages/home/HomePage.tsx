import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import {
  DISPLAY_SPECS,
  EXPLORE_LINKS,
  HERO_SLIDES,
  HOME_NEWS_ITEMS,
  LIFESTYLE_CARDS,
  TRUST_STATS,
} from './homeData';
import './home.css';
import { HomePageErrorBoundary } from './HomePageErrorBoundary';
import { ensureHomeHeroPreloadLink } from './homeHeroPreload';
import { useHomeAnimations } from './useHomeAnimations';

function ArrowIcon() {
  return (
    <svg width="16" height="12" viewBox="0 0 14 11" fill="none" aria-hidden="true">
      <path
        d="M0 5.5H14M7.875 11L14 5.5L7.875 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeroArrowIcon({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <svg width="14" height="26" viewBox="0 0 14 26" fill="none" aria-hidden="true">
      <path
        d={direction === 'prev' ? 'M12 2L2 13L12 24' : 'M2 2L12 13L2 24'}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HomePageContent() {
  const heroRef = useRef<HTMLElement>(null);
  const lifestyleRef = useRef<HTMLElement>(null);
  const displayRef = useRef<HTMLElement>(null);
  const trustRef = useRef<HTMLElement>(null);
  const newsroomRef = useRef<HTMLElement>(null);
  const exploreRef = useRef<HTMLElement>(null);
  const { activeSlideIndex, selectSlide } = useHomeAnimations(
    heroRef,
    lifestyleRef,
    displayRef,
    trustRef,
    newsroomRef,
    exploreRef,
  );
  const heroTabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useLayoutEffect(() => {
    ensureHomeHeroPreloadLink();
  }, []);

  function activateHeroTab(index: number, moveFocus: boolean) {
    selectSlide(index);
    if (moveFocus) heroTabRefs.current[index]?.focus();
  }

  function handleHeroTabListKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const count = HERO_SLIDES.length;

    switch (event.key) {
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        activateHeroTab((activeSlideIndex - 1 + count) % count, true);
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        activateHeroTab((activeSlideIndex + 1) % count, true);
        break;
      case 'Home':
        event.preventDefault();
        activateHeroTab(0, true);
        break;
      case 'End':
        event.preventDefault();
        activateHeroTab(count - 1, true);
        break;
      default:
        break;
    }
  }

  return (
    <main className="home">
      {/* SECTION 01 — HERO */}
      <section ref={heroRef} className="home-hero" aria-label="RV 메인 비주얼">
        <div className="home-hero__visuals" aria-hidden="true">
          {HERO_SLIDES.map((slide, index) => (
            <div className="home-hero__visual" key={slide.id}>
              <img
                className="home-hero__bg"
                src={slide.image}
                alt=""
                width={1920}
                height={1080}
                {...(index === 0
                  ? { fetchPriority: 'high' as const }
                  : { fetchPriority: 'low' as const })}
              />
              <div className="home-hero__glow" />
              {index === 0 && <div className="home-hero__ripples"><span /><span /><span /></div>}
            </div>
          ))}
        </div>
        <div className="home-hero__overlay" aria-hidden="true" />

        <button
          type="button"
          className="home-hero__arrow home-hero__arrow--prev"
          aria-label="이전 슬라이드"
          onClick={() => selectSlide((activeSlideIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        >
          <HeroArrowIcon direction="prev" />
        </button>

        <button
          type="button"
          className="home-hero__arrow home-hero__arrow--next"
          aria-label="다음 슬라이드"
          onClick={() => selectSlide((activeSlideIndex + 1) % HERO_SLIDES.length)}
        >
          <HeroArrowIcon direction="next" />
        </button>

        <div className="home-hero__inner">
          <div className="home-hero__content">
            <div className="home-hero__copies" aria-live="off">
              {HERO_SLIDES.map((slide, index) => (
                <div className="home-hero__copy" key={slide.id} id={`hero-panel-${index}`}
                  role="tabpanel" aria-labelledby={`hero-tab-${index}`} aria-hidden={index !== activeSlideIndex}>
                  <h1 className="home-hero__title">
                    {slide.title.map((line, lineIndex) => <span className="home-hero__line" key={lineIndex}><span className="home-hero__line-motion">{line}</span></span>)}
                  </h1>
                  <p className="home-hero__desc">
                    {slide.description.map((line, lineIndex) => <span className="home-hero__line" key={lineIndex}><span className="home-hero__line-motion">{line}</span></span>)}
                  </p>
                </div>
              ))}
            </div>

            <div
              className="home-hero__indicators"
              role="tablist"
              aria-label="메인 슬라이드 선택"
              onKeyDown={handleHeroTabListKeyDown}
            >
              {HERO_SLIDES.map((slide, index) => (
                <button
                  key={slide.id}
                  ref={(node) => {
                    heroTabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`hero-tab-${index}`}
                  aria-controls={`hero-panel-${index}`}
                  aria-selected={index === activeSlideIndex}
                  tabIndex={index === activeSlideIndex ? 0 : -1}
                  aria-label={`슬라이드 ${index + 1}`}
                  className={`home-hero__indicator${index === activeSlideIndex ? ' is-active' : ''}`}
                  onClick={() => selectSlide(index)}
                >
                  <span className="home-hero__progress" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 — MOVE / FIT / STAY */}
      <section ref={lifestyleRef} className="home-lifestyle" aria-labelledby="home-lifestyle-title">
        <div className="home-container">
          <div className="home-section-head">
            <h2 id="home-lifestyle-title" className="home-section-title">
              생활을 먼저 바라보는
              <br />
              세 가지 기준.
            </h2>
            <p className="home-section-desc">
              RV는 이동하는 순간부터 공간에 놓이는 방식,
              <br />
              편안하게 사용하는 시간까지 생각합니다.
            </p>
          </div>

          <ul className="home-lifestyle__grid">
            {LIFESTYLE_CARDS.map((card) => (
              <li key={card.id} className="home-lifestyle__card">
                <img
                  className="home-lifestyle__image"
                  src={card.image}
                  alt=""
                  width={460}
                  height={600}
                  loading="lazy"
                />
                <div className="home-lifestyle__overlay">
                  <span className="home-lifestyle__number">{card.number}</span>
                  <span className="home-lifestyle__card-line" aria-hidden="true" />
                  <h3 className="home-lifestyle__keyword">{card.keyword}</h3>
                  <p className="home-lifestyle__label">{card.title}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* SECTION 03 — RV 디스플레이 */}
      <section ref={displayRef} className="home-display" aria-labelledby="home-display-title">
        <div className="home-container home-display__grid">
          <div className="home-display__wide">
            <div className="home-display__wide-reveal">
              <img
                src="/assets/images/home/Main 3P_01.webp"
                alt=""
                width={1560}
                height={427}
                loading="lazy"
              />
              <span className="home-display__wide-sweep" aria-hidden="true" />
            </div>
            <div className="home-display__wide-copy">
              <div className="home-display__wide-copy-motion">
                <h2 id="home-display-title" className="home-display__wide-title">
                  일상에 스며드는
                  <br />
                  RV 디스플레이
                </h2>
                <p className="home-display__wide-desc">
                  언제 어디서나, 더 자유로운 화면 경험
                  <br />
                  어디서 어떻게 사용하는 것이 편안한지 먼저 고민합니다.
                </p>
              </div>
            </div>
          </div>

          <div className="home-display__product">
            <div className="home-display__motion">
              <img
                src="/assets/images/home/Main 3P_02.webp"
                alt=""
                width={504}
                height={432}
                loading="lazy"
              />
            </div>
          </div>

          <div className="home-display__story-card">
            <div className="home-display__motion">
              <h3 className="home-display__story-title">
                가볍게,
                <br />
                어디서나
              </h3>
              <p className="home-display__story-desc">
                공간의 제약없이
                <br />
                더 자유로운 사용경험
              </p>
            </div>
          </div>

          <div className="home-display__right">
            <ul className="home-display__specs">
              {DISPLAY_SPECS.map((spec) => (
                <li key={spec.product} className="home-display__spec-card">
                  <div className="home-display__motion">
                    <Link to={spec.to} className="home-display__spec-link">
                      <span className="home-display__spec-name">{spec.product}</span>
                      <strong className="home-display__spec-capacity">{spec.capacity}</strong>
                      <span className="home-display__spec-runtime">{spec.runtime}</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
            <div className="home-display__battery">
              <div className="home-display__motion">
                <img
                  className="home-display__battery-img"
                  src="/assets/images/home/Main 3P_03.webp"
                  alt=""
                  width={636}
                  height={220}
                  loading="lazy"
                />
              </div>
              <span className="home-display__battery-glow" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04 — 기업 신뢰 지표 */}
      <section ref={trustRef} className="home-trust" aria-labelledby="home-trust-title">
        <img
          className="home-trust__bg"
          src="/assets/images/home/Main 4P_01.webp"
          alt=""
          width={1920}
          height={900}
          loading="lazy"
        />

        <div className="home-container home-trust__inner">
          <div className="home-trust__head">
            <h2 id="home-trust-title" className="home-trust__title">
              기술로 시작해, 신뢰로 이어지다.
            </h2>
            <p className="home-trust__desc">
              RV는 제품의 성능만큼 사용 이후의 경험과 책임을 중요하게 생각합니다.
            </p>
          </div>

          <div className="home-trust__panel">
            <span className="home-trust__panel-sweep" aria-hidden="true" />
            <ul className="home-trust__stats">
              {TRUST_STATS.map((stat) => (
                <li key={stat.label} className="home-trust__stat">
                  <span className="home-trust__label">{stat.label}</span>
                  <span className="home-trust__divider" aria-hidden="true" />
                  <strong className="home-trust__value">{stat.value}</strong>
                  <p className="home-trust__caption">{stat.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 05 — HOME NEWSROOM */}
      <section ref={newsroomRef} className="home-newsroom" aria-labelledby="home-newsroom-title">
        <div className="home-container">
          <div className="home-newsroom__head">
            <div>
              <h2 id="home-newsroom-title" className="home-newsroom__title">
                RV의 소식을 전합니다.
              </h2>
              <p className="home-newsroom__desc">
                기술과 브랜드, 기업의 새로운 이야기를 만나보세요.
              </p>
            </div>
            <Link to={ROUTES.NEWSROOM} className="home-newsroom__more">
              <span>전체보기</span>
              <ArrowIcon />
            </Link>
          </div>

          <ul className="home-newsroom__grid">
            {HOME_NEWS_ITEMS.map((item) => (
              <li key={item.date} className="home-newsroom__card">
                <Link
                  to={`${ROUTES.NEWSROOM}?article=${item.date}#news-article`}
                  className="home-newsroom__card-link"
                >
                  <div className="home-newsroom__image-wrap">
                    <div className="home-newsroom__image-reveal">
                      <img
                        className="home-newsroom__image"
                        src={item.image}
                        alt=""
                        width={504}
                        height={330}
                        loading="lazy"
                      />
                    </div>
                  </div>
                  <div className="home-newsroom__body">
                    <h3 className="home-newsroom__card-title">
                      {item.title[0]}
                      <br />
                      {item.title[1]}
                    </h3>
                    <time className="home-newsroom__date">{item.date}</time>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          <span className="home-newsroom__line" aria-hidden="true" />
        </div>
      </section>

      {/* SECTION 06 — EXPLORE RV */}
      <section ref={exploreRef} className="home-explore" aria-labelledby="home-explore-title">
        <div className="home-container">
          <div className="home-explore__head">
            <span className="home-explore__eyebrow">EXPLORE RV</span>
            <h2 id="home-explore-title" className="home-explore__title">
              RV의 가치와 이야기를 만나보세요.
            </h2>
          </div>

          <span className="home-explore__line" aria-hidden="true" />

          <ul className="home-explore__links">
            {EXPLORE_LINKS.map((item) => (
              <li key={item.to} className="home-explore__item">
                <Link to={item.to} className="home-explore__link">
                  <span className="home-explore__circle" aria-hidden="true">
                    <ArrowIcon />
                  </span>
                  <span className="home-explore__link-title">{item.label}</span>
                  <p className="home-explore__link-desc">{item.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

export function HomePage() {
  return (
    <HomePageErrorBoundary>
      <HomePageContent />
    </HomePageErrorBoundary>
  );
}
