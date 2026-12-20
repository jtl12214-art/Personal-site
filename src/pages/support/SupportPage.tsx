import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { accessories, centers, filterCenters, regions, type Region } from './supportData';
import { InquiryForm } from './InquiryForm';
import './support.css';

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

function ServiceNetwork() {
  const { ref, visible } = useRevealOnView<HTMLElement>();

  return (
    <section ref={ref} className={`support-network${visible ? ' is-visible' : ''}`}>
      <div className="support-inner">
        <h1>가까운 곳에서, 안심하고.</h1>
        <p>
          <span className="support-copy--desktop-tablet-only">
            사용하는 순간부터 그 이후까지. RV는 오래도록 안심할 수 있는 제품 경험을 생각합니다.
          </span>
          <span className="support-copy--mobile-only">
            사용하는 순간부터 그 이후까지.
            <br />
            RV는 오래도록 안심할 수 있는
            <br />
            제품 경험을 생각합니다.
          </span>
        </p>
        <img src="/assets/images/support/1P.webp" width={1560} height={810} alt="RV 서울 대표 서비스센터 외관" />
        <div className="support-flagship">
          <div>
            <p className="support-label">SEOUL FLAGSHIP CENTER</p>
            <h2>RV 서울 대표 서비스센터</h2>
          </div>
          <p>
            <span className="support-copy--desktop-tablet-only">
              RV의 전국 서비스 네트워크를 대표하는 서비스 센터입니다.
              <br />
              제품 점검부터 전문적인 사후관리까지, 고객이 안심하고 제품을 사용할 수 있도록 지원합니다.
            </span>
            <span className="support-copy--mobile-only">
              RV의 전국 서비스 네트워크를 대표하는
              <br />
              서비스 센터입니다.
              <br />
              제품 점검부터 전문적인 사후관리까지, 고객이{' '}
              <span className="support-flagship-word">안심하고</span> 제품을 사용할 수 있도록 지원합니다.
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

function CenterDirectory() {
  const { ref: tbodyRef, visible } = useRevealOnView<HTMLTableSectionElement>({
    threshold: 0.02,
    rootMargin: '0px 0px -48px 0px',
  });
  const [region, setRegion] = useState<Region>('전체');
  const [expanded, setExpanded] = useState<string | null>(null);
  const results = filterCenters(region);

  return (
    <section className={`support-inner support-directory${visible ? ' is-visible' : ''}`}>
      <h2>전국 어디서나, 가까운 RV 서비스.</h2>
      <p className="support-lead">
        <span className="support-copy--desktop-tablet-only">
          전국 {centers.length}개 서비스 거점의 위치와 운영 정보를 확인하세요.
        </span>
        <span className="support-copy--mobile-only">
          전국 {centers.length}개 서비스 거점의
          <br />
          위치와 운영 정보를 확인하세요.
        </span>
      </p>
      <div className="support-filters" role="group" aria-label="서비스센터 지역">
        {regions.map((value) => (
          <button type="button" key={value} aria-pressed={region === value}
            onClick={() => { setRegion(value); setExpanded(null); }}>
            {value}
          </button>
        ))}
      </div>
      <table aria-label="지역별 서비스센터">
        <colgroup><col /><col /><col /><col /></colgroup>
        <thead>
          <tr><th scope="col">지역 / 서비스센터명</th><th scope="col">상세 주소</th><th scope="col">연락처</th><th scope="col">영업시간</th></tr>
        </thead>
        <tbody ref={tbodyRef}>
          {results.map((center, index) => {
            const open = expanded === center.city;
            const id = 'center-' + center.city;
            const rowStyle = { '--row-delay': `${Math.min(index, 10) * 65}ms` } as CSSProperties;
            return (
              <Fragment key={`${region}-${center.city}`}>
                <tr style={rowStyle}>
                  <th scope="row">
                    <button type="button" aria-expanded={open} aria-controls={id}
                      onClick={() => setExpanded(open ? null : center.city)}>
                      RV {center.city} 서비스센터
                    </button>
                  </th>
                  <td>{center.address}</td>
                  <td>{center.phone}</td>
                  <td><strong>평일 09:00~18:00</strong><small>{center.saturday ? '토요일 09:00~13:00' : '토요일·일요일·공휴일 휴무'}</small></td>
                </tr>
                <tr id={id} hidden={!open} className="support-hours">
                  <td colSpan={4}>
                    {center.region} · {center.city}　평일 09:00~18:00 · 점심시간 12:00~13:00{'　'}
                    {center.saturday ? '토요일 09:00~13:00 · 일요일·공휴일 휴무' : '토요일·일요일·공휴일 휴무'}
                  </td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <div className="support-notes">
        <p>평일 09:00~18:00 · 점심시간 12:00~13:00</p>
        <p>토요일 운영: {centers.filter((center) => center.saturday).map((center) => center.city).join(' · ')} (09:00~13:00)</p>
        <p>일요일·공휴일 전 지점 휴무</p>
      </div>
    </section>
  );
}

function Accessories() {
  const { ref: cardsRef, visible } = useRevealOnView<HTMLDivElement>({
    threshold: 0.05,
    rootMargin: '0px 0px -50px 0px',
  });

  return (
    <section className={`support-accessories${visible ? ' is-visible' : ''}`}>
      <div className="support-inner">
        <h2>사용의 가능성을 더하다.</h2>
        <p className="support-lead">
          <span className="support-copy--desktop-tablet-only">
            공간에 맞춰, 생활에 맞춰. RV의 사용 경험을 확장하는 액세서리를 만나보세요.
          </span>
          <span className="support-copy--mobile-only">
            공간에 맞춰, 생활에 맞춰.
            <br />
            RV의 사용 경험을 확장하는
            <br />
            <span className="support-accessory-word">액세서리를</span> 만나보세요.
          </span>
        </p>
        <div ref={cardsRef} className="support-cards">
          {accessories.map((item, index) => (
            <article key={item.file}>
              <div className="support-card-image">
                <img
                  src={'/assets/images/support/' + item.file}
                  width={item.width}
                  height={item.height}
                  alt={item.name}
                  loading="lazy"
                />
              </div>
              <div className="support-card-info">
                <p className="support-label">ACCESSORY 0{index + 1}</p>
                <h3>{item.name}</h3>
                <p>
                  {item.name === '스마트 리모컨' ? (
                    <>
                      <span className="support-copy--desktop-tablet-only">{item.description}</span>
                      <span className="support-copy--mobile-only">
                        기본 조작부터
                        <br />
                        음성 검색까지 간편하게
                      </span>
                    </>
                  ) : (
                    item.description
                  )}
                </p>
                <div>
                  호환 제품
                  <span>
                    <Link to={ROUTES.FLOW18}>FLOW 18</Link>
                    {item.pivot && <> · <Link to={ROUTES.PIVOT27}>PIVOT 27</Link></>}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SupportPage() {
  const { ref: contactRef, visible: contactVisible } = useRevealOnView<HTMLElement>({
    threshold: 0.05,
    rootMargin: '0px 0px -100px 0px',
  });

  return (
    <main className="support">
      <ServiceNetwork />
      <CenterDirectory />
      <Accessories />
      <section ref={contactRef} className={`support-inner support-contact${contactVisible ? ' is-visible' : ''}`}>
        <div className="support-contact-info">
          <h2>궁금한 점은,<br />편리하게 문의하세요.</h2>
          <p>
            <span className="support-copy--desktop-tablet-only">
              제품 사용부터 점검과 A/S까지.
              <br />
              필요한 내용을 남겨주시면 확인 후 기재하신 연락처를 통해
              <br />
              안내해 드리겠습니다.
            </span>
            <span className="support-copy--mobile-only">
              제품 사용부터 점검과 A/S까지.
              <br />
              필요한 내용을 남겨주시면 확인 후
              <br />
              기재하신 연락처를 통해 안내해 드리겠습니다.
            </span>
          </p>
          <div className="support-quick">
            <div>
              <h3>빠른 상담 안내</h3>
              <p>
                <span className="support-copy--desktop-tablet-only">
                  빠른 상담을 원하시면,
                  <br />
                  고객센터 대표번호 <strong>1960-8799</strong> 번으로 연락주세요.
                </span>
                <span className="support-copy--mobile-only">
                  빠른 상담을 원하시면,
                  <br />
                  고객센터 대표번호 <strong>1960-8799</strong>번으로 연락 주세요.
                </span>
              </p>
            </div>
            <div>
              <h3>고객센터 영업시간</h3>
              <p>평일 09:00~18:00<br />점심시간 12:00~13:00<br />토요일·일요일·공휴일 휴무</p>
            </div>
          </div>
        </div>
        <InquiryForm />
      </section>
    </main>
  );
}
