import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import './about.css';

function useRevealOnView<T extends HTMLElement>(options?: IntersectionObserverInit) {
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
          if (entry.isIntersecting) {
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

const VALUE_CARDS = [
  {
    image: '/assets/images/about/3P-1.webp',
    title: '공간과의 조화',
    desc: ['생활 공간 안에서 자연스럽게 어우러지는', '디자인을 지향합니다.'],
  },
  {
    image: '/assets/images/about/3P-2-latest.webp',
    title: '사용자를 먼저 생각한 구조',
    desc: ['들고, 세우고, 이동하고, 바라보는', '사용 흐름을 먼저 고려합니다.'],
  },
  {
    image: '/assets/images/about/3P-3-latest.webp',
    title: '오래 사용할 수 있는 책임',
    desc: ['사용 이후의 관리와 지원까지 포함한', '경험을 설계합니다.'],
  },
] as const;

function ArrowIcon() {
  return (
    <svg width="14" height="11" viewBox="0 0 14 11" fill="none" aria-hidden="true">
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

export function AboutPage() {
  const { ref: heroRef, visible: heroVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.05,
  });
  const { ref: philosophyRef, visible: philosophyVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: valuesRef, visible: valuesVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.08,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: futureRef, visible: futureVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.1,
    rootMargin: '0px 0px -80px 0px',
  });

  return (
    <main className="about">
      <section
        ref={heroRef}
        className={`about-hero${heroVisible ? ' is-visible' : ''}`}
        aria-labelledby="about-hero-title"
      >
        <img
          className="about-hero__bg"
          src="/assets/images/about/1P.webp"
          alt=""
          width={1920}
          height={1080}
        />

        <div className="about-hero__content">
          <h1 id="about-hero-title" className="about-hero__title">
            공간의 경계를 넘어,
            <br />
            일상의 가능성을 넓히다.
          </h1>
          <p className="about-hero__desc">
            RV는 디스플레이의 역할을 새롭게 바라봅니다.
            <br />
            정해진 방식에서 벗어나, 더 자연스러운 디스플레이 경험을 제안합니다.
          </p>
        </div>

        <span className="about-hero__line" aria-hidden="true" />
      </section>

      <section
        ref={philosophyRef}
        className={`about-philosophy${philosophyVisible ? ' is-visible' : ''}`}
        aria-labelledby="about-philosophy-title"
      >
        <div className="about-philosophy__text">
          <h2 id="about-philosophy-title" className="about-philosophy__title">
            화면보다 먼저,
            <br />
            생활을 봅니다.
          </h2>
          <p className="about-philosophy__desc">
            제품이 놓일 공간과 사용하는 사람의 습관, 일상의 다양한 순간을 먼저 생각합니다.
            <br />
            이러한 고민을 바탕으로 더 자연스럽고 편리한 사용 경험을 설계합니다.
          </p>
        </div>
        <img
          className="about-philosophy__image"
          src="/assets/images/about/2P.webp"
          alt=""
          width={950}
          height={992}
        />
      </section>

      <section className={`about-values${valuesVisible ? ' is-visible' : ''}`} aria-labelledby="about-values-title">
        <div ref={valuesRef} className="about-values__inner">
          <h2 id="about-values-title" className="about-values__title">
            생활을 위한 디자인에는
            <br />
            세 가지 기준이 있습니다.
          </h2>
          <p className="about-values__desc">그것이 RV가 앞으로도 지켜갈 방향입니다.</p>

          <ul className="about-values__cards">
            {VALUE_CARDS.map((card) => (
              <li key={card.title} className="about-card">
                <img className="about-card__image" src={card.image} alt="" width={503} height={360} />
                <div className="about-card__body">
                  <h3 className="about-card__title">{card.title}</h3>
                  <p className="about-card__desc">
                    {card.desc[0]}
                    <br />
                    {card.desc[1]}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`about-future${futureVisible ? ' is-visible' : ''}`} aria-labelledby="about-future-title">
        <div ref={futureRef} className="about-future__inner">
          <div className="about-future__text">
            <h2 id="about-future-title" className="about-future__title">
              생활의 변화에 맞춰,
              <br />
              우리의 생각도 이어집니다.
            </h2>
            <p className="about-future__desc">
              사람의 생활을 먼저 생각하는 기준.
              <br />
              그것이 RV가 앞으로도 지켜갈 방향입니다.
            </p>
            <div className="about-future__actions">
              <Link to={ROUTES.FLOW18} className="about-cta">
                <span>FLOW 18 알아보기</span>
                <ArrowIcon />
              </Link>
              <Link to={ROUTES.PIVOT27} className="about-cta">
                <span>PIVOT 27 알아보기</span>
                <ArrowIcon />
              </Link>
            </div>
          </div>
          <img
            className="about-future__image"
            src="/assets/images/about/4P-1.webp"
            alt=""
            width={453}
            height={526}
          />
          <img
            className="about-future__image"
            src="/assets/images/about/4P-2.webp"
            alt=""
            width={453}
            height={526}
          />
        </div>
      </section>
    </main>
  );
}
