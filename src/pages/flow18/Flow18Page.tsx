import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import './flow18.css';
import { ensureFlow18HeroPreloadLink, FLOW18_HERO_LCP_SRC } from './flow18HeroPreload';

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

const STRUCTURE_ITEMS = [
  {
    title: '교체 가능한 가죽 스트랩',
    description: '본체에 장착된 스트랩을 필요에 따라 교체할 수 있습니다.',
  },
  {
    title: '펼치면 완성되는 기본 거치대',
    description: '일체형 후면 거치대로 별도 스탠드 없이 세워 사용할 수 있습니다.',
  },
  {
    title: '다양한 거치를 위한 확장 도킹부',
    description:
      '이동형 · 벽 부착형 스탠드와 연결되는 후면 중앙 도킹 영역을 기준으로 확장 사용을 고려했습니다.',
  },
] as const;

const FEATURE_CARDS = [
  {
    keyword: '4h',
    title: '4시간 무선 사용',
    description: (
      <>
        96Wh 내장 배터리를 기반으로 전원선 없이{' '}
        <br />
        사용할 수 있도록 설계했습니다.
      </>
    ),
    image: '/assets/images/flow18/4P-1.webp',
    note: (
      <>
        ※ 제품 표준모드 200nit 기준
        <br />
        시험 조건과 사용 환경에 따라 달라질 수 있습니다.
      </>
    ),
  },
  {
    keyword: 'TOUCH',
    title: '터치 디스플레이',
    description: (
      <>
        화면을 직접 터치해 메뉴와 콘텐츠를 선택하는{' '}
        <br />
        직관적인 조작 경험을 제공합니다.
      </>
    ),
    image: '/assets/images/flow18/4P-2.webp',
    note: null,
  },
  {
    keyword: 'VOICE',
    title: '스마트 리모컨',
    description: (
      <>
        기본 조작과 음성 검색을 지원하는 스마트 리모컨으로{' '}
        <br />
        화면에서 떨어져 있어도 편리하게 사용할 수 있습니다.
      </>
    ),
    image: '/assets/images/flow18/4P-3.webp',
    note: null,
  },
] as const;

const SPECIFICATIONS = [
  ['디스플레이', '18형 · 16:9 FHD · 논글레어 패널 · 터치 지원'],
  ['해상도', '1920 × 1080'],
  ['패널 및 화질', 'IPS · 60Hz · 최대 350nit · sRGB 100% · 논글레어'],
  [
    '스마트 기능 및 조작',
    'Google TV 공식 지원 · 터치 조작 · 스마트 리모컨 · 음성 검색 · Wi-Fi 2.4GHz / 5GHz',
  ],
  ['배터리와 전원', '96Wh 내장 배터리 · 최대 4시간 무선 사용 가능 (표준모드 200nit 기준)'],
  ['사운드', '8W 후면 스테레오 스피커'],
  ['연결 단자', 'HDMI Type-A · USB-C'],
  ['제품 크기 및 무게', '가로 425 x 세로 260 x 폭 36mm · 무게 2.8kg'],
  ['제품 구조와 거치 방식', '가죽 스트랩 · 본체 일체형 기본 후면 거치대 · 후면 중앙 확장 도킹부'],
] as const;

export function Flow18Page() {
  const { ref: heroRef, visible: heroVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.05,
  });
  const { ref: overviewRef, visible: overviewVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: structureRef, visible: structureVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: featuresRef, visible: featuresVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.1,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: kitRef, visible: kitVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });

  useLayoutEffect(() => {
    ensureFlow18HeroPreloadLink();
  }, []);

  function handleAnchorClick(event: MouseEvent<HTMLAnchorElement>, targetId: string) {
    const target = document.getElementById(targetId);
    if (!target) return;
    event.preventDefault();
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
    if (window.location.hash !== `#${targetId}`) {
      window.history.pushState(null, '', `#${targetId}`);
    }
  }

  return (
    <main className="flow18">
      <section
        ref={heroRef}
        className={`flow18-hero${heroVisible ? ' is-visible' : ''}`}
        aria-labelledby="flow18-hero-title"
      >
        <img
          className="flow18-hero__background"
          src={FLOW18_HERO_LCP_SRC}
          alt=""
          width={1920}
          height={1080}
          fetchPriority="high"
        />

        <p className="flow18-hero__product">FLOW 18</p>
        <h1 id="flow18-hero-title" className="flow18-hero__title">
          화면을 옮기다.
          <br />
          일상이 달라지다.
        </h1>
        <p className="flow18-hero__description">
          <span className="rv-text--desktop-tablet-only">
            가볍게 들고 이동하고, 원하는 공간에 놓아 즐기는 18형 스마트 디스플레이.
          </span>
          <span className="rv-text--mobile-only">
            가볍게 들고 이동하고, 원하는 공간에 놓아 즐기는
            <br />
            18형 스마트 디스플레이
          </span>
        </p>

        <div className="flow18-hero__actions" aria-label="FLOW 18 안내">
          <a
            className="flow18-hero__button"
            href="#flow18-overview"
            onClick={(event) => handleAnchorClick(event, 'flow18-overview')}
          >
            제품 특징 보기
          </a>
          <a
            className="flow18-hero__button"
            href="#flow18-specifications"
            onClick={(event) => handleAnchorClick(event, 'flow18-specifications')}
          >
            주요 사양 확인
          </a>
        </div>
      </section>

      <section
        className={`flow18-overview${overviewVisible ? ' is-visible' : ''}`}
        id="flow18-overview"
        aria-labelledby="flow18-overview-title"
      >
        <div ref={overviewRef} className="flow18-overview__layout">
          <img
            className="flow18-overview__image"
            src="/assets/images/flow18/2P.webp"
            alt="가죽 스트랩을 잡고 FLOW 18을 이동하는 모습"
            width={900}
            height={675}
          />

          <div className="flow18-overview__content">
            <h2 id="flow18-overview-title" className="flow18-overview__title">
              들고 이동하는 순간까지,
              <br />
              사용자를 생각했습니다.
            </h2>
            <p className="flow18-overview__description">
              손에 익는 가죽 스트랩과 간결한 디자인.
              <br />
              필요한 공간으로 옮겨, 원하는 순간 바로 사용할 수 있습니다.
            </p>

            <div className="flow18-overview__details">
              <article className="flow18-overview__detail">
                <h3>가볍게 들고, 자유롭게 이동</h3>
                <p>
                  <span className="rv-text--desktop-tablet-only">
                    2.8kg의 무게와 손에 잡히는 가죽 스트랩으로 원하는 공간까지 편리하게 이동할 수 있습니다.
                  </span>
                  <span className="rv-text--mobile-only">
                    2.8kg의 무게와 손에 잡히는 가죽 스트랩으로 원하는 공간까지
                    <br />
                    편리하게 이동할 수 있습니다.
                  </span>
                </p>
              </article>
              <article className="flow18-overview__detail">
                <h3>놓는 곳이 곧 나만의 공간</h3>
                <p>
                  <span className="rv-text--desktop-tablet-only">
                    거실부터 카페, 여행지까지. 원하는 장소에 세워 나만의 화면을 즐길 수 있습니다.
                  </span>
                  <span className="rv-text--mobile-only">
                    거실부터 카페, 여행지까지. 원하는 장소에 세워
                    <br />
                    나만의 화면을 즐길 수 있습니다.
                  </span>
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section
        className={`flow18-structure${structureVisible ? ' is-visible' : ''}`}
        aria-labelledby="flow18-structure-title"
      >
        <div ref={structureRef} className="flow18-structure__inner">
          <div className="flow18-structure__content">
            <h2 id="flow18-structure-title" className="flow18-structure__title">
              들고, 세우고,
              <br />
              바로 사용할 수 있도록.
            </h2>
            <p className="flow18-structure__description">
              가죽 스트랩부터 일체형 거치대와 확장 도킹부까지.
              <br />
              일상의 작은 동작을 고려해 제품의 구조를 설계했습니다.
            </p>

            <div className="flow18-structure__items">
              {STRUCTURE_ITEMS.map((item, index) => (
                <article className="flow18-structure__item" key={item.title}>
                  <span className="flow18-structure__item-number">{index + 1}.</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>
                      {index === 1 ? (
                        <>
                          <span className="rv-text--desktop-tablet-only">{item.description}</span>
                          <span className="rv-text--mobile-only">
                            일체형 후면 거치대로 별도 스탠드 없이 세워
                            <br />
                            사용할 수 있습니다.
                          </span>
                        </>
                      ) : (
                        item.description
                      )}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="flow18-structure__visual">
            <img
              className="flow18-structure__image"
              src="/assets/images/flow18/3P.webp"
              alt="FLOW 18 후면의 가죽 스트랩, 일체형 거치대와 중앙 도킹부"
              width={900}
              height={675}
            />
            <span className="flow18-structure__marker flow18-structure__marker--strap">1</span>
            <span className="flow18-structure__marker flow18-structure__marker--stand">2</span>
            <span className="flow18-structure__marker flow18-structure__marker--dock">3</span>
          </div>
        </div>
      </section>

      <section
        className={`flow18-features${featuresVisible ? ' is-visible' : ''}`}
        aria-labelledby="flow18-features-title"
      >
        <div ref={featuresRef} className="flow18-features__inner">
          <h2 id="flow18-features-title" className="flow18-features__title">
            선을 덜고,
            <br />
            조작은 더 직관적으로.
          </h2>
          <p className="flow18-features__description">
            <span className="rv-text--desktop-tablet-only">
              터치와 스마트 리모컨으로 콘텐츠를 간편하게 즐기고, 내장 배터리로 원하는 공간에서 자유롭게
              사용하세요.
            </span>
            <span className="rv-text--mobile-only">
              터치와 스마트 리모컨으로 콘텐츠를 간편하게 즐기고,
              <br />
              내장 배터리로 원하는 공간에서 자유롭게 사용하세요.
            </span>
          </p>

          <div className="flow18-features__grid">
            {FEATURE_CARDS.map((card) => (
              <article className="flow18-feature-card" key={card.keyword}>
                <p className="flow18-feature-card__keyword">
                  {card.keyword === '4h' ? (
                    <>
                      4<span>h</span>
                    </>
                  ) : (
                    card.keyword
                  )}
                </p>
                <h3 className="flow18-feature-card__title">{card.title}</h3>
                <p className="flow18-feature-card__description">{card.description}</p>
                {card.note && <p className="flow18-feature-card__note">{card.note}</p>}
                <img
                  className="flow18-feature-card__image"
                  src={card.image}
                  alt=""
                  width={424}
                  height={208}
                />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`flow18-kit${kitVisible ? ' is-visible' : ''}`}
        aria-labelledby="flow18-kit-title"
      >
        <div ref={kitRef} className="flow18-kit__inner">
          <img
            className="flow18-kit__image"
            src="/assets/images/flow18/5P.webp"
            alt="FLOW 18 본체와 스마트 리모컨, 가죽 스트랩"
            width={900}
            height={675}
          />

          <div className="flow18-kit__content">
            <h2 id="flow18-kit-title" className="flow18-kit__title">
              필요한 구성은 간결하게,
              <br />
              사용 방식은 더 다양하게.
            </h2>
            <p className="flow18-kit__description">
              <span className="rv-text--desktop-tablet-only">
                기본 제공 구성부터 다양한 거치 방식까지,
                <br />
                사용 환경에 맞춰 FLOW 18을 활용할 수 있습니다.
              </span>
              <span className="rv-text--mobile-only">
                기본 제공 구성부터 다양한 거치 방식까지,
                <br />
                사용환경에 맞춰 FLOW 18을 활용할 수 있습니다.
              </span>
            </p>

            <div className="flow18-kit__lists">
              <div className="flow18-kit__list flow18-kit__list--included">
                <h3>기본 제공 구성</h3>
                <ul>
                  <li>FLOW 18 본체</li>
                  <li>스마트 리모컨</li>
                  <li>
                    <span className="rv-text--desktop-tablet-only">본체 장착 가죽 스트랩 및 여분 스트랩</span>
                    <span className="rv-text--mobile-only">
                      본체 장착 가죽 스트랩 및
                      <br />
                      여분 스트랩
                    </span>
                  </li>
                  <li>본체 일체형 기본 후면 거치대</li>
                </ul>
              </div>
              <div className="flow18-kit__list flow18-kit__list--accessories">
                <h3>별도 액세서리</h3>
                <ul>
                  <li>이동형 스탠드</li>
                  <li>벽 부착형 스탠드</li>
                  <li>전용 보호 가방</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="flow18-specifications"
        id="flow18-specifications"
        aria-labelledby="flow18-specifications-title"
      >
        <div className="flow18-specifications__inner">
          <div className="flow18-specifications__intro">
            <h2 id="flow18-specifications-title" className="flow18-specifications__title">
              FLOW 18,
              <br />
              필요한 정보를 자세히.
            </h2>
            <p className="flow18-specifications__description">
              디스플레이, 스마트 기능, 배터리, 연결 단자부터
              <br />
              기본 구성품과 제품 보증까지 상세 정보를 확인하실 수 있습니다.
            </p>
            <img
              className="flow18-specifications__image"
              src="/assets/images/flow18/6P.webp"
              alt="FLOW 18 디스플레이 모서리와 얇은 베젤 상세"
              width={410}
              height={530}
            />
          </div>

          <table className="flow18-specifications__table">
            <tbody>
              {SPECIFICATIONS.map(([label, detail]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{detail}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">구성품 및 별도 액세서리</th>
                <td>
                  <span>기본: 본체, 스마트 리모컨, 장착 스트랩 및 여분 스트랩, 기본 후면 거치대</span>
                  <span>별도: 이동형 스탠드, 벽 부착형 스탠드, 전용 보호 가방</span>
                </td>
              </tr>
              <tr>
                <th scope="row">제품 보증과 관리</th>
                <td>2년 무상 A/S</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
