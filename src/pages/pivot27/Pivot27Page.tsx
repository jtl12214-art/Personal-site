import { useEffect, useRef, useState, type MouseEvent } from 'react';
import './pivot27.css';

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

const ROOM_FEATURES = [
  {
    title: '보이지 않는 바퀴, 자유로운 이동',
    description: '원형 베이스 아래 숨겨진 바퀴로 원하는 공간까지 편리하게 이동할 수 있습니다.',
  },
  {
    title: '공간에 자연스럽게 어울리는 스탠드',
    description: '슬림한 기둥과 원형 베이스가 공간을 깔끔하게 완성합니다.',
  },
  {
    title: '하나로 완성된 일체형 디자인',
    description: '본체부터 스탠드와 베이스까지, 하나로 이어지는 완성형 구조입니다.',
  },
] as const;

const PRODUCT_SPECIFICATIONS = [
  ['디스플레이', '27형 · 16:9 UHD 4K (3840 × 2160) · 터치 지원'],
  ['패널 및 화질', 'IPS · 60Hz · 논글레어'],
  ['스마트 기능 및 조작', 'Google TV · 터치 조작 · 스마트 리모컨 · 음성 검색 · Wi-Fi 2.4GHz / 5GHz'],
  ['메모리 및 저장 공간', 'RAM 8GB · 저장 공간 64GB'],
  ['배터리와 전원', '360Wh 내장 배터리 · 최대 8시간 무선 사용'],
  ['충전', '베이스 USB-C PD 140W · 완전 충전 약 3시간'],
  ['사운드', '12W(6W x 6W) 후면 스테레오 스피커'],
  ['연결 단자', 'HDMI 2.0 × 1 · USB-C(영상 입력) × 1 · USB-A × 1'],
  ['화면 회전', '90° 수동 피벗 · 가로·세로 화면 지원'],
  ['제품 구조와 이동 방식', '슬림 일체형 스탠드 · 원형 베이스 · 하단 이동 바퀴'],
  ['제품 보증과 관리', '2년 무상 A/S'],
] as const;

export function Pivot27Page() {
  const { ref: heroRef, visible: heroVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.05,
  });
  const { ref: roomRef, visible: roomVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: rotationRef, visible: rotationVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: featuresRef, visible: featuresVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.1,
    rootMargin: '0px 0px -80px 0px',
  });
  const { ref: batteryRef, visible: batteryVisible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.12,
    rootMargin: '0px 0px -80px 0px',
  });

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
    <main className="pivot27 pivot27-approved">
      <section
        ref={heroRef}
        className={`p27-hero${heroVisible ? ' is-visible' : ''}`}
        aria-labelledby="p27-hero-title"
      >
        <img className="p27-hero__image" src="/assets/images/pivot27/1P.webp" alt="아이보리 PIVOT 27이 놓인 어두운 실내 공간" width={1920} height={1080} />
        <div className="p27-hero__content">
          <p className="p27-hero__product">PIVOT 27</p>
          <h1 id="p27-hero-title" className="p27-hero__title">공간을 채우다,<br />몰입을 완성하다.</h1>
          <p className="p27-hero__description">
            선명한 27형 4K 화면과 자유로운 높이 조절, 90° 피벗으로<br />
            공간에 맞는 몰입의 순간을 완성합니다.
          </p>
          <div className="p27-hero__actions">
            <a
              className="p27-hero__button"
              href="#pivot27-room"
              onClick={(event) => handleAnchorClick(event, 'pivot27-room')}
            >
              제품 특징 보기
            </a>
            <a
              className="p27-hero__button"
              href="#pivot27-specifications"
              onClick={(event) => handleAnchorClick(event, 'pivot27-specifications')}
            >
              주요 사양 확인
            </a>
          </div>
        </div>
      </section>

      <section
        className={`p27-room${roomVisible ? ' is-visible' : ''}`}
        id="pivot27-room"
        aria-labelledby="p27-room-title"
      >
        <div ref={roomRef} className="p27-room__inner">
          <img className="p27-room__image" src="/assets/images/pivot27/2P.webp" alt="생활 공간에서 PIVOT 27을 옮기는 모습" width={900} height={675} />
          <div className="p27-room__content">
            <h2 id="p27-room-title" className="p27-room__title">공간을 바꾸는 순간,<br />시청 경험도 달라집니다.</h2>
            <p className="p27-room__description">
              거실에서 침실까지, 원하는 공간으로 자유롭게.<br />
              PIVOT 27은 숨겨진 이동 바퀴와 일체형 스탠드로 편리한 이동을 돕습니다.
            </p>
            <div className="p27-room__features">
              {ROOM_FEATURES.map((feature, featureIndex) => (
                <article className="p27-room__feature" key={feature.title}>
                  <h3>{feature.title}</h3>
                  <p>
                    {featureIndex === 0 ? (
                      <>
                        <span className="rv-text--desktop-tablet-only">{feature.description}</span>
                        <span className="rv-text--mobile-only">
                          원형 베이스 아래 숨겨진 바퀴로 원하는 공간까지
                          <br />
                          편리하게 이동할 수 있습니다.
                        </span>
                      </>
                    ) : (
                      feature.description
                    )}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        className={`p27-rotation${rotationVisible ? ' is-visible' : ''}`}
        id="pivot27-overview"
        aria-labelledby="p27-rotation-title"
      >
        <div ref={rotationRef} className="p27-rotation__inner">
          <div className="p27-rotation__content">
            <h2 id="p27-rotation-title" className="p27-rotation__title">화면의 방향을 바꾸면,<br />경험의 폭이 넓어집니다.</h2>
            <p className="p27-rotation__description">
              <span className="rv-text--desktop-tablet-only">
                화면을 90° 회전해 가로와 세로를 자유롭게 전환하세요.
                <br />
                영화 감상부터 세로형 콘텐츠까지, 사용 목적에 맞춰 활용할 수 있습니다.
              </span>
              <span className="rv-text--mobile-only">
                화면을 90° 회전해 가로와 세로를 자유롭게 전환하세요.
                <br />
                영화 감상부터 세로형 콘텐츠까지, 사용 목적에 맞춰
                <br />
                활용할 수 있습니다.
              </span>
            </p>
            <div className="p27-rotation__facts">
              <article className="p27-rotation__fact">
                <strong>90°</strong><div><h3>수동 피벗</h3><p>화면을 직접 회전해 가로와 세로 방향으로 전환합니다.</p></div>
              </article>
              <article className="p27-rotation__fact">
                <strong>2 WAY</strong><div><h3>콘텐츠에 맞는 화면</h3><p>화면 방향에 맞춰 설정을 변경하고 다양한 콘텐츠를 즐길 수 있습니다.</p></div>
              </article>
            </div>
          </div>
          <div className="p27-rotation__views" aria-label="LANDSCAPE 가로형 디스플레이 / PORTRAIT 세로형 디스플레이">
            <figure className="p27-rotation__view"><figcaption>LANDSCAPE <small>가로형 디스플레이</small></figcaption><img src="/assets/images/pivot27/3P-1.webp" alt="가로 방향 PIVOT 27" width={338} height={610} /></figure>
            <figure className="p27-rotation__view"><figcaption>PORTRAIT <small>세로형 디스플레이</small></figcaption><img src="/assets/images/pivot27/3P-2.webp" alt="세로 방향 PIVOT 27" width={338} height={610} /></figure>
          </div>
        </div>
      </section>

      <section
        className={`p27-features${featuresVisible ? ' is-visible' : ''}`}
        aria-labelledby="p27-features-title"
      >
        <div ref={featuresRef} className="p27-features__inner">
          <h2 id="p27-features-title" className="p27-features__title">큰 화면으로 더 선명하게,<br />터치로 더 직관적으로.</h2>
          <p className="p27-features__intro">
            <span className="rv-text--desktop-tablet-only">
              고화질 콘텐츠부터 익숙한 스마트 기능까지, PIVOT 27 하나로 편리하게.
            </span>
            <span className="rv-text--mobile-only">
              고화질 콘텐츠부터 익숙한 스마트 기능까지,
              <br />
              PIVOT 27 하나로 편리하게 즐기세요
            </span>
          </p>
          <div className="p27-features__grid">
            <article className="p27-feature-card p27-feature-card--touch">
              <div className="p27-feature-card__copy">
                <h3>터치와 리모컨으로<br />더 간편하게.</h3>
                <strong>터치 디스플레이 · 스마트 리모컨</strong>
                <p>터치 조작과 스마트 리모컨으로<br />원하는 콘텐츠를 직관적으로 선택하세요.</p>
              </div>
              <img src="/assets/images/pivot27/4P-1.webp" alt="PIVOT 27 화면을 손가락으로 터치하는 모습" width={320} height={460} />
            </article>
            <article className="p27-feature-card p27-feature-card--smart">
              <div className="p27-feature-card__copy">
                <h3>보고 싶은 콘텐츠를<br />한곳에서 편리하게.</h3>
                <strong>8GB RAM · 64GB 저장 공간</strong>
                <p>Google TV와 8GB RAM, 64GB 저장 공간으로 다양한 콘텐츠를 즐길 수 있습니다.</p>
              </div>
              <img src="/assets/images/pivot27/4P-2.webp" alt="Google TV 콘텐츠가 표시된 PIVOT 27" width={170} height={170} />
            </article>
            <article className="p27-feature-card p27-feature-card--uhd">
              <div className="p27-feature-card__copy">
                <h3><span>4K</span>로 더 선명하게.</h3>
                <strong>27형 IPS · 3840 × 2160</strong>
                <p>선명한 4K 해상도와 IPS 패널로 작은 디테일까지 또렷하게 감상할 수 있습니다.</p>
              </div>
              <img src="/assets/images/pivot27/4P-3.webp" alt="PIVOT 27 4K 화면의 디테일" width={170} height={170} />
            </article>
          </div>
        </div>
      </section>

      <section
        className={`p27-battery${batteryVisible ? ' is-visible' : ''}`}
        aria-labelledby="p27-battery-title"
      >
        <div ref={batteryRef} className="p27-battery__inner">
          <div className="p27-battery__content">
            <h2 id="p27-battery-title" className="p27-battery__title">전원선의 제약을 줄이고,<br />즐거움은 더 오래.</h2>
            <p className="p27-battery__description">
              360Wh 대용량 배터리로 전원 연결 없이도 자유롭게.<br />
              최대 8시간의 무선 사용을 목표로, 공간의 제약을 줄였습니다.
            </p>
            <div className="p27-battery__stats">
              <article><strong>360Wh</strong><span>대용량 내장 배터리</span></article>
              <article><strong>최대 8h</strong><span>무선 사용 기준</span></article>
              <article><strong>USB-C 충전 단자</strong><span>베이스 하단에서 간편하게 충전</span></article>
              <article><strong>깔끔한 이동 바퀴</strong><span>외관은 깔끔하게, 이동은 자유롭게</span></article>
            </div>
            <p className="p27-battery__note">베이스의 USB-C 충전 단자를 통해 충전할 수 있습니다.<br />사용 시간과 충전 시간은 사용 환경 및 조건에 따라 달라질 수 있습니다.</p>
          </div>
          <div className="p27-battery__visuals">
            <img className="p27-battery__product" src="/assets/images/pivot27/5P-1.webp" alt="PIVOT 27 디스플레이와 베이스 전체" width={449} height={624} />
            <figure className="p27-battery__detail p27-battery__detail--charging"><figcaption>USB-C 충전 단자</figcaption><img src="/assets/images/pivot27/5P-2.webp" alt="베이스 하단 USB-C 충전 단자" width={289} height={194} /></figure>
            <figure className="p27-battery__detail p27-battery__detail--wheels"><figcaption>깔끔한 이동 바퀴</figcaption><img src="/assets/images/pivot27/5P-3.webp" alt="PIVOT 27 베이스 하단의 이동 바퀴" width={242} height={242} /></figure>
          </div>
        </div>
      </section>

      <section className="p27-specifications" id="pivot27-specifications" aria-labelledby="p27-specifications-title">
        <div className="p27-specifications__inner">
          <div className="p27-specifications__intro">
            <h2 id="p27-specifications-title">PIVOT 27,<br />필요한 정보를 자세히.</h2>
            <p className="p27-specifications__description">
              디스플레이부터 스마트 기능, 배터리와 연결 방식까지.
              <br />
              PIVOT 27의 주요 사양을 확인하세요.
            </p>
            <img className="p27-specifications__image" src="/assets/images/pivot27/6P.webp" alt="PIVOT 27 화면 베젤과 아이보리 프레임 디테일" width={410} height={545} />
          </div>
          <table className="p27-specifications__table" aria-label="PIVOT 27 제품 상세 사양">
            <tbody>
              {PRODUCT_SPECIFICATIONS.map(([label, detail]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>
                    {label === '연결 단자' ? (
                      <>
                        <span className="rv-text--desktop-tablet-only">{detail}</span>
                        <span className="rv-text--mobile-only">
                          HDMI 2.0 × 1 · USB-C(영상 입력) × 1
                          <br />
                          USB-A x 1
                        </span>
                      </>
                    ) : (
                      detail
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
