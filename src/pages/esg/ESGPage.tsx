import { useEffect, useRef, useState } from 'react';
import './esg.css';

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

const ENVIRONMENT_ACTIONS = [
  {
    image: '/assets/images/esg/2P-1.webp',
    alt: '디스플레이와 교체형 스트랩 부품을 손질하는 모습',
    index: 'ENVIRONMENT 01',
    title: '오래 쓰는 설계',
    description: '교체형 스트랩과 예비 스트랩킷, 필요한 부분을 관리하고 제품을 오래 사용할 수 있는 설계를 생각합니다.',
    tags: ['교체형 스트랩', '예비 스트랩'],
  },
  {
    image: '/assets/images/esg/2P-2.webp',
    alt: '제품 설명서와 QR 디지털 사용 가이드를 확인하는 모습',
    index: 'ENVIRONMENT 02',
    title: '더 쉬운 제품 관리',
    description: '배터리 교체를 고려하는 설계와 QR 디지털 사용 가이드로, 필요한 안내에 더 간편하게 접근할 수 있도록 합니다.',
    tags: ['배터리 교체 고려', 'QR 디지털 가이드'],
  },
  {
    image: '/assets/images/esg/2P-3.webp',
    alt: '제품을 분해하고 부품을 분류하는 작업 환경',
    index: 'ENVIRONMENT 03',
    title: '사용 이후까지',
    description: '제품 회수와 재활용, 포장 감축을 함께 고민하며 자원 순환으로 이어지는 방향을 모색합니다.',
    tags: ['회수·재활용 방향', '포장 감축'],
  },
] as const;

const SOCIAL_ACTIONS = [
  {
    image: '/assets/images/esg/3P-1.webp',
    imageWidth: 636,
    alt: '큰 글씨와 자막으로 정보를 전달하는 디스플레이',
    index: 'SOCIAL 01',
    title: '큰 글씨 모드와 자막 지원',
    description: '더 많은 사용자가 화면을 편안하게 이해하도록, 읽기 쉬운 큰 글씨와 자막을 제공합니다.',
    tags: ['큰 글씨 모드', '자막 지원', 'AAA 리모컨'],
  },
  {
    image: '/assets/images/esg/3P-2.webp',
    imageWidth: 436,
    alt: '헤드셋을 착용하고 고객 문의를 응대하는 상담원',
    index: 'SOCIAL 02',
    title: '온라인으로 더 가깝게',
    description: '제품에 관한 궁금증을 해결하는 순간까지, 친절하고 명확한 고객 지원을 지향합니다.',
  },
  {
    image: '/assets/images/esg/3P-3.webp',
    imageWidth: 437,
    alt: '고객에게 제품을 전달하며 안내하는 모습',
    index: 'SOCIAL 03',
    title: '오프라인으로 더 안심하게',
    description: '서비스센터 방문과 제품 점검, 대면 상담으로 사용 이후에도 신뢰할 수 있는 경험을 생각합니다.',
  },
] as const;

const GOVERNANCE_PRINCIPLES = [
  {
    index: 'GOVERNANCE 01',
    title: '2년 무상 A/S',
    description: 'RV 제품의 2년 무상 A/S 정책을 통해 제품 사용 이후에도 안심할 수 있는 보증 기준을 제공합니다.',
  },
  {
    index: 'GOVERNANCE 02',
    title: '수리비 공개 방향',
    description: '유지관리와 수리 비용을 더 명확하게 안내하기 위해 투명한 운영 방향을 검토합니다.',
  },
  {
    index: 'GOVERNANCE 03',
    title: '개인정보·업데이트 정책',
    description: '사용자 정보 보호와 소프트웨어 업데이트 관련 정책을 책임감 있게 운영하는 방향을 마련합니다.',
  },
] as const;

const PERFORMANCE_ROWS = [
  ['종합 평가등급', 'B', 'B+', 'B+', 'A', 'A'],
  ['환경(E)', 'C', 'B', 'B+', 'A', 'A'],
  ['사회(S)', 'B+', 'B+', 'A+', 'A', 'A+'],
  ['지배구조(G)', 'B', 'B+', 'B+', 'A', 'A'],
] as const;

export function ESGPage() {
  const [isNoticeOpen, setIsNoticeOpen] = useState(false);
  const downloadTriggerRef = useRef<HTMLButtonElement>(null);
  const closeNoticeRef = useRef<HTMLButtonElement>(null);
  const confirmNoticeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isNoticeOpen) return;
    const trigger = downloadTriggerRef.current;
    confirmNoticeRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsNoticeOpen(false);
      if (event.key !== 'Tab') return;
      const first = closeNoticeRef.current;
      const last = confirmNoticeRef.current;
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
  }, [isNoticeOpen]);

  const { ref: heroRef, visible: heroVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.05,
  });
  const { ref: envRef, visible: envVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.1,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: socialRef, visible: socialVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.1,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: governanceRef, visible: governanceVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });

  return (
    <main className="esg-page">
      <section
        ref={heroRef}
        className={`esg-hero${heroVisible ? ' is-visible' : ''}`}
        aria-labelledby="esg-hero-title"
      >
        <img
          className="esg-hero__image"
          src="/assets/images/esg/1P.webp"
          alt="제품 수리와 유지관리를 위해 디스플레이를 점검하는 모습"
          width={1920}
          height={1080}
        />
        <div className="esg-hero__content">
          <h1 id="esg-hero-title" className="esg-hero__title">
            제품의 가치를 넘어,
            <br />
            지속되는 신뢰로
          </h1>
          <p className="esg-hero__description">
            <span className="esg-hero-desc--desktop-tablet-only">
              사용 환경을 고려한 설계와 편리한 사용 경험,{' '}
              <br />
              체계적인 사후관리로 고객과의 신뢰를 이어갑니다.
            </span>
            <span className="esg-hero-desc--mobile-only">
              사용 환경을 고려한 설계와 편리한 사용 경험,
              <br />
              체계적인 사후관리로 고객과의 신뢰를 이어갑니다.
            </span>
          </p>
        </div>
      </section>

      <section
        className={`esg-content-section esg-environment${envVisible ? ' is-visible' : ''}`}
        id="environment"
        aria-labelledby="esg-environment-title"
      >
        <div ref={envRef} className="esg-container">
          <div className="esg-section-heading">
            <div>
              <p className="esg-eyebrow">ENVIRONMENT</p>
              <h2 id="esg-environment-title" className="esg-section-title">
                제품의 시작부터,
                <br />
                사용 이후까지.
              </h2>
            </div>
            <p className="esg-section-heading__description">
              <span className="esg-env-heading-desc--default">
                자원과 제품의 수명을 함께 생각하는 RV의 설계 방향.{' '}
                <br />
                필요한 부분은 관리하고, 제품은 더 오래 사용할 수 있도록 설계와 운영의 기준을 고민합니다.
              </span>
              <span className="esg-env-heading-desc--tablet">
                자원과 제품의 수명을 함께 생각하는 RV의 설계 방향.
                <br />
                필요한 부분은 관리하고, 제품은 더 오래 사용할
                <br />
                수 있도록 설계와 운영의 기준을 고민합니다.
              </span>
            </p>
          </div>
          <div className="esg-action-grid">
            {ENVIRONMENT_ACTIONS.map((item) => (
              <article className="esg-action" key={item.index}>
                <img className="esg-action__image" src={item.image} alt={item.alt} loading="lazy" width={504} height={437} />
                <div className="esg-action__body">
                  <p className="esg-action__index">{item.index}</p>
                  <h3>{item.title}</h3>
                  <p className="esg-action__description">{item.description}</p>
                  <div className="esg-action__tags">
                    {item.tags.map((tag) => <span className="esg-action__label" key={tag}>{tag}</span>)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`esg-content-section esg-social${socialVisible ? ' is-visible' : ''}`}
        id="social"
        aria-labelledby="esg-social-title"
      >
        <div ref={socialRef} className="esg-container">
          <div className="esg-section-heading">
            <div>
              <p className="esg-eyebrow">SOCIAL</p>
              <h2 id="esg-social-title" className="esg-section-title">
                사용하는 모든 순간에,
                <br />
                신뢰를 더하다.
              </h2>
            </div>
            <p className="esg-section-heading__description">
              <span className="esg-social-heading-desc--default">
                누구나 더 편리하게 이용하고, 도움이 필요한 순간에는 더 가까이에서.{' '}
                <br />
                RV는 제품 사용 이후의 경험까지 생각합니다.
              </span>
              <span className="esg-social-heading-desc--tablet">
                누구나 더 편리하게 이용하고,
                <br />
                도움이 필요한 순간에는 더 가까이에서.
                <br />
                RV는 제품 사용 이후의 경험까지 생각합니다.
              </span>
            </p>
          </div>
          <div className="esg-action-grid esg-social__grid">
            {SOCIAL_ACTIONS.map((item) => (
              <article className="esg-action" key={item.index}>
                <img className="esg-action__image" src={item.image} alt={item.alt} loading="lazy" width={item.imageWidth} height={353} />
                <div className="esg-action__body">
                  <p className="esg-action__index">{item.index}</p>
                  <h3>
                    {item.index === 'SOCIAL 03' ? (
                      <>
                        <span className="esg-social-title--default">{item.title}</span>
                        <span className="esg-social-title--tablet">오프라인에서도 안심</span>
                      </>
                    ) : (
                      item.title
                    )}
                  </h3>
                  <p className="esg-action__description">
                    {item.index === 'SOCIAL 01' ? (
                      <>
                        <span className="esg-social-desc--default">{item.description}</span>
                        <span className="esg-social-desc--mobile">
                          더 많은 사용자가 화면을 편안하게 이해하도록,
                          <br />
                          읽기 쉬운 큰 글씨와 자막을 제공합니다.
                        </span>
                      </>
                    ) : item.index === 'SOCIAL 02' ? (
                      <>
                        <span className="esg-social-desc--default">{item.description}</span>
                        <span className="esg-social-desc--mobile">
                          제품에 관한 궁금증을 해결하는 순간까지,
                          <br />
                          친절하고 명확한 고객 지원을 지향합니다.
                        </span>
                      </>
                    ) : (
                      item.description
                    )}
                  </p>
                  {'tags' in item && (
                    <div className="esg-action__tags">
                      {item.tags.map((tag) => <span className="esg-action__label" key={tag}>{tag}</span>)}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`esg-governance${governanceVisible ? ' is-visible' : ''}`}
        id="governance"
        aria-labelledby="esg-governance-title"
      >
        <div ref={governanceRef} className="esg-container esg-governance__inner">
          <div className="esg-section-heading esg-governance__heading">
            <div>
              <p className="esg-eyebrow">GOVERNANCE</p>
              <h2 id="esg-governance-title" className="esg-section-title">
                신뢰와 투명한 운영
              </h2>
            </div>
            <p className="esg-section-heading__description">
              확인된 정책은 명확하게 안내하고,{' '}
              <br />
              제품을 사용하는 순간부터 사용 이후까지 믿을 수 있는 기준을 쌓아갑니다.
            </p>
          </div>
          <div className="esg-governance__grid">
            {GOVERNANCE_PRINCIPLES.map((item) => (
              <article className="esg-governance__item" key={item.index}>
                <p className="esg-action__index">{item.index}</p>
                <h3>{item.title}</h3>
                <p>
                  {item.index === 'GOVERNANCE 03' ? (
                    <>
                      <span className="esg-gov03-desc--default">{item.description}</span>
                      <span className="esg-gov03-desc--tablet">
                        사용자 정보 보호와 소프트웨어
                        <br />
                        업데이트 관련 정책을 책임감
                        <br />
                        있게 운영하는 방향을 마련합니다.
                      </span>
                    </>
                  ) : (
                    item.description
                  )}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="esg-performance" aria-labelledby="esg-performance-title">
        <div className="esg-container">
          <div className="esg-performance__heading">
            <div>
              <p className="esg-eyebrow">ESG PERFORMANCE</p>
              <h2 id="esg-performance-title" className="esg-section-title">ESG 평가등급</h2>
            </div>
            <p className="esg-performance__agency">2026년 기준, 평가기관 한국기업지배구조원(KCGS)</p>
          </div>
          <p className="esg-performance__notice">
            <span className="esg-copy--desktop-tablet-only">
              RV는 환경, 사회, 지배구조 전반에서 책임 있는 경영을 실천하며, 지속가능한 미래를 위한 기준을 높여가고 있습니다.
            </span>
            <span className="esg-copy--mobile-only">
              RV는 환경, 사회, 지배구조 전반에서 책임 있는 경영을 실천하며,
              <br />
              <span className="esg-performance__notice-word">지속가능한</span> 미래를 위한 기준을 높여가고 있습니다.
            </span>
          </p>
          <div className="esg-performance__table-wrap">
            <table className="esg-performance__table" aria-label="연도별 ESG 평가등급">
              <thead>
                <tr>
                  <th scope="col">구분</th>
                  {['2022년', '2023년', '2024년', '2025년', '2026년'].map((year) => <th scope="col" key={year}>{year}</th>)}
                </tr>
              </thead>
              <tbody>
                {PERFORMANCE_ROWS.map(([label, ...ratings]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {ratings.map((rating, index) => <td key={`${label}-${index}`}>{rating}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="esg-certificate" aria-labelledby="esg-certificate-title">
        <div className="esg-container esg-certificate__inner">
          <h2 id="esg-certificate-title">ESG 우수 중소기업 확인서</h2>
          <p>RV의 지속가능경영 활동과 주요 성과를 확인해 보세요.</p>
          <button
            ref={downloadTriggerRef}
            className="esg-certificate__button"
            type="button"
            aria-haspopup="dialog"
            aria-expanded={isNoticeOpen}
            aria-controls={isNoticeOpen ? 'esg-report-notice' : undefined}
            onClick={() => setIsNoticeOpen(true)}
          >
            <span>보고서 다운로드</span>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M9 2.5V11.5M5.5 8.5L9 12L12.5 8.5M3 13V15H15V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </section>
      {isNoticeOpen && (
        <div
          className="esg-notice-backdrop"
          role="presentation"
          onClick={() => setIsNoticeOpen(false)}
        >
          <div
            id="esg-report-notice"
            className="esg-notice-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="esg-notice-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="esg-notice-modal__header">
              <h2 id="esg-notice-title">RV PORTFOLIO 안내</h2>
              <button
                ref={closeNoticeRef}
                className="esg-notice-modal__close"
                type="button"
                aria-label="닫기"
                onClick={() => setIsNoticeOpen(false)}
              >
                ×
              </button>
            </div>
            <p className="esg-notice-modal__body">
              본 페이지에 소개된 ESG 콘텐츠는 RV의 가상 포트폴리오입니다. 실제 보고서 및 확인서 파일 다운로드는 제공되지 않습니다.
            </p>
            <div className="esg-notice-modal__actions">
              <button
                ref={confirmNoticeRef}
                className="esg-notice-modal__confirm"
                type="button"
                onClick={() => setIsNoticeOpen(false)}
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
