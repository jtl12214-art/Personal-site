import './pivot27.css';

const SUPPORTING_FEATURES = [
  {
    title: '스마트 콘텐츠',
    description:
      '외부 기기 없이 스마트 콘텐츠를 실행합니다. 주요 OTT 서비스 지원은 목표이며, 운영체제와 서비스별 인증은 확정되지 않았습니다.',
  },
  {
    title: '음성인식 스마트 리모컨',
    description:
      '전원, 방향키, OK, 홈, 뒤로가기, 외부입력, 음량, 음소거, 채널 조작과 음성인식을 지원합니다.',
  },
  {
    title: '외부 기기 연결',
    description: '디스플레이 후면 HDMI 2.0 Type-A, 영상 입력용 USB-C, USB-A 단자를 제공합니다.',
  },
  {
    title: 'USB-C 고속 충전',
    description: '스탠드 베이스의 별도 USB-C PD 3.1 EPR 단자를 통한 최대 240W 충전 입력입니다.',
  },
  {
    title: '배터리 관리',
    description: '배터리 보호 충전모드와 배터리 건강 상태 확인을 지원합니다.',
  },
] as const;

const USE_CASES = [
  {
    number: '01',
    title: '거실',
    description: 'UHD 고화질 영상 콘텐츠 감상',
  },
  {
    number: '02',
    title: '주방',
    description: '터치스크린을 활용한 요리 정보 확인',
  },
  {
    number: '03',
    title: '침실',
    description: '높이와 각도를 조절한 편안한 콘텐츠 감상',
  },
  {
    number: '04',
    title: '홈트레이닝',
    description: '운동 영상에 맞춘 화면 이동 및 방향 활용',
  },
] as const;

const SPECIFICATION_GROUPS = [
  {
    title: '디스플레이',
    rows: [
      ['화면', '27형 UHD 4K (3840 × 2160)'],
      ['주사율 및 밝기', '60Hz · 일반 밝기 350nit'],
      ['조작 및 방향', '터치스크린 · 가로·세로 90° 피벗 · 화면 각도 조절'],
    ],
  },
  {
    title: '스마트 기능 및 오디오',
    rows: [
      ['스마트 콘텐츠', '외부 기기 없이 스마트 콘텐츠 실행 · 주요 OTT 서비스 지원 목표'],
      ['운영체제 및 인증', '운영체제 종류 및 OTT 서비스별 인증 미확정'],
      ['화면 모드', '큰 글씨 모드'],
      ['스피커', '10W 스테레오 스피커 (5W × 2)'],
    ],
  },
  {
    title: '배터리 및 충전',
    rows: [
      ['배터리', '충전식 리튬이온 · 360Wh · 하단 스탠드 베이스 내부'],
      ['무선 사용 시간', '최대 8시간 목표'],
      ['충전 입력', '스탠드 베이스 USB-C PD 3.1 EPR · 최대 240W'],
      ['완충 시간', '전원 OFF 기준 0~100% 3시간 이내 목표'],
      ['배터리 관리', '보호 충전모드 · 배터리 건강 상태 확인'],
    ],
  },
  {
    title: '제품 크기 및 구조',
    rows: [
      ['색상 및 구조', '프리미엄 아이보리 · 화면과 스탠드 일체형'],
      ['제품 크기', '625 × 1,080~1,280 × 410mm'],
      ['높이 조절', '200mm'],
      ['이동 및 피벗', '하단 바퀴 · 실내 이동 · 가로·세로 화면 전환 · 화면 각도 조절'],
      ['완제품 무게', '18kg 이하 설계 목표'],
    ],
  },
  {
    title: '연결 및 조작',
    rows: [
      ['디스플레이 후면', 'HDMI 2.0 Type-A × 1 · USB-C (DP Alt Mode) × 1 · USB-A × 1'],
      ['스탠드 하단 베이스', 'USB-C PD 3.1 EPR 충전 입력 × 1 · 최대 240W'],
      ['스마트 리모컨', '공용 RV 스마트 리모컨 · 음성인식 버튼 · 전원 · 방향키 · OK · 홈 · 뒤로가기 · 외부입력 · 음량 · 음소거 · 채널'],
      ['리모컨 보관', '스탠드 기둥 리모컨 거치부'],
    ],
  },
  {
    title: '품질보증',
    rows: [
      ['무상 A/S', '2년'],
      ['보증 제외', '고객 과실 및 정상적인 배터리 노후화'],
    ],
  },
] as const;

export function Pivot27Page() {
  return (
    <main className="pivot27">
      <section className="pivot27-hero" aria-labelledby="pivot27-hero-title">
        <img
          className="pivot27-hero__image"
          src="/assets/images/pivot27/1P.png"
          alt="아이보리 PIVOT 27이 실내 공간에 놓인 모습"
          width={1920}
          height={1080}
        />
        <div className="pivot27-hero__content">
          <p className="pivot27-hero__product">PIVOT 27</p>
          <h1 id="pivot27-hero-title" className="pivot27-hero__title">
            공간을 채우다,
            <br />
            몰입을 완성하다.
          </h1>
          <p className="pivot27-hero__description">
            선명한 27형 4K 화면과 자유로운 높이 조절, 90° 피벗으로
            <br />
            공간에 맞는 몰입의 순간을 완성합니다.
          </p>
          <div className="pivot27-hero__highlights" aria-label="PIVOT 27 핵심 사양">
            <span>27형 UHD 4K</span>
            <span>가로·세로 피벗</span>
            <span>최대 8시간 무선 사용 목표</span>
          </div>
          <div className="pivot27-hero__actions">
            <a className="pivot27-hero__button" href="#pivot27-overview">
              제품 자세히 보기
            </a>
            <a className="pivot27-hero__button" href="#pivot27-specifications">
              주요 사양 확인
            </a>
          </div>
        </div>
      </section>

      <section
        className="pivot27-pivot"
        id="pivot27-overview"
        aria-labelledby="pivot27-pivot-title"
      >
        <div className="pivot27-pivot__layout">
          <div className="pivot27-pivot__content">
            <h2 id="pivot27-pivot-title" className="pivot27-pivot__title">
              화면의 방향을 바꾸면,
              <br />
              경험의 폭이 넓어집니다.
            </h2>
            <p className="pivot27-pivot__description">
              가로와 세로, 콘텐츠에 맞춰 화면을 회전하세요.
              <br />
              슬림한 프리미엄 아이보리 디자인이 생활 공간에 자연스럽게 어우러집니다.
            </p>
            <div className="pivot27-pivot__facts">
              <article className="pivot27-pivot__fact">
                <strong>90°</strong>
                <div>
                  <h3>수평 피벗</h3>
                  <p>가로와 세로 화면을 콘텐츠에 맞춰 전환합니다.</p>
                </div>
              </article>
              <article className="pivot27-pivot__fact">
                <strong>200mm</strong>
                <div>
                  <h3>높이 조절</h3>
                  <p>사용 위치와 시청 환경에 맞게 높이를 조절합니다.</p>
                </div>
              </article>
            </div>
          </div>

          <div className="pivot27-pivot__comparison" aria-label="가로 화면과 세로 화면 비교">
            <figure className="pivot27-pivot__view">
              <figcaption>가로 화면</figcaption>
              <img
                src="/assets/images/pivot27/3P-1.png"
                alt="가로 방향으로 설치된 PIVOT 27"
                width={338}
                height={610}
              />
            </figure>
            <figure className="pivot27-pivot__view">
              <figcaption>세로 화면</figcaption>
              <img
                src="/assets/images/pivot27/3P-2.png"
                alt="세로 방향으로 설치된 PIVOT 27"
                width={338}
                height={610}
              />
            </figure>
          </div>
        </div>
      </section>

      <section className="pivot27-features" aria-labelledby="pivot27-features-title">
        <div className="pivot27-features__inner">
          <h2 id="pivot27-features-title" className="pivot27-features__title">
            큰 화면으로 더 선명하게,
            <br />
            터치로 더 직관적으로.
          </h2>
          <p className="pivot27-features__intro">
            4K UHD 화질과 직접 조작하는 터치스크린, 전원선 없이 사용하는 경험을 핵심 기능으로 담았습니다.
          </p>

          <div className="pivot27-features__grid">
            <article className="pivot27-feature-card pivot27-feature-card--touch">
              <div className="pivot27-feature-card__copy">
                <p className="pivot27-feature-card__eyebrow">직관적인 조작</p>
                <h3>터치스크린</h3>
                <p>화면을 직접 터치해 원하는 콘텐츠를 선택하고 다양한 기능을 조작할 수 있습니다.</p>
              </div>
              <img
                src="/assets/images/pivot27/4P-1.png"
                alt="PIVOT 27 화면을 손가락으로 터치하는 모습"
                width={338}
                height={460}
              />
            </article>

            <article className="pivot27-feature-card pivot27-feature-card--uhd">
              <div className="pivot27-feature-card__copy">
                <p className="pivot27-feature-card__eyebrow">27형 · 3840 × 2160</p>
                <h3><span>4K</span>로 더 선명하게.</h3>
                <p>UHD 해상도와 350nit 일반 밝기로 콘텐츠를 또렷하게 감상할 수 있습니다.</p>
              </div>
              <img
                src="/assets/images/pivot27/4P-3.png"
                alt="PIVOT 27 UHD 화면 디테일"
                width={338}
                height={460}
              />
            </article>

            <article className="pivot27-feature-card pivot27-feature-card--battery">
              <p className="pivot27-feature-card__eyebrow">전원선 없이 자유롭게</p>
              <strong className="pivot27-feature-card__metric">최대 8<span>시간</span></strong>
              <h3>무선 사용 목표</h3>
              <p>360Wh 대용량 배터리를 탑재해 최대 8시간 무선 사용을 목표로 설계했습니다.</p>
              <small>※ 사용 시간은 제품 설계 목표이며, 검증 완료 성능이 아닙니다.</small>
            </article>

            <article className="pivot27-feature-card pivot27-feature-card--smart">
              <div className="pivot27-feature-card__copy">
                <p className="pivot27-feature-card__eyebrow">스마트 콘텐츠</p>
                <h3>보고 싶은 콘텐츠를<br />한곳에서 편리하게.</h3>
                <p>외부 기기 없이 스마트 콘텐츠 실행을 지원합니다.</p>
              </div>
              <img
                src="/assets/images/pivot27/4P-2.png"
                alt="스마트 콘텐츠가 표시된 PIVOT 27 화면"
                width={338}
                height={460}
              />
            </article>
          </div>

          <div className="pivot27-supporting" aria-label="추가 스마트 기능">
            {SUPPORTING_FEATURES.map((feature) => (
              <article className="pivot27-supporting__item" key={feature.title}>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="pivot27-battery">
          <div className="pivot27-battery__inner">
            <div className="pivot27-battery__content">
              <p className="pivot27-battery__eyebrow">무선 이동의 기반</p>
              <h3>
                전원선의 제약을 줄이고,
                <br />
                즐거움은 더 오래.
              </h3>
              <p className="pivot27-battery__description">
                360Wh 배터리가 스탠드 베이스 안에 내장됩니다. USB-C PD 3.1 EPR 충전 입력과 배터리 관리 기능을 지원합니다.
              </p>
              <div className="pivot27-battery__stats">
                <div><strong>360Wh</strong><span>충전식 리튬이온</span></div>
                <div><strong>최대 8h</strong><span>무선 사용 설계 목표</span></div>
                <div><strong>최대 240W</strong><span>USB-C PD 3.1 EPR</span></div>
                <div><strong>3시간 이내</strong><span>전원 OFF 완충 목표</span></div>
              </div>
              <p className="pivot27-battery__note">
                사용 시간과 완충 시간은 제품 설계 목표입니다. 실제 성능은 검증 후 확정됩니다.
              </p>
            </div>
            <div className="pivot27-battery__visuals">
              <img
                className="pivot27-battery__product"
                src="/assets/images/pivot27/5P-1.png"
                alt="아이보리 PIVOT 27 일체형 디스플레이와 베이스"
                width={450}
                height={675}
              />
              <figure className="pivot27-battery__detail">
                <figcaption>베이스 USB-C 충전 단자</figcaption>
                <img
                  src="/assets/images/pivot27/5P-2.png"
                  alt="하단 베이스의 USB-C 충전 단자"
                  width={450}
                  height={280}
                />
              </figure>
              <figure className="pivot27-battery__detail">
                <figcaption>하단 이동 바퀴</figcaption>
                <img
                  src="/assets/images/pivot27/5P-3.png"
                  alt="PIVOT 27 베이스 하단의 이동 바퀴"
                  width={450}
                  height={280}
                />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="pivot27-experience" aria-labelledby="pivot27-experience-title">
        <div className="pivot27-experience__inner">
          <img
            className="pivot27-experience__image"
            src="/assets/images/pivot27/2P.png"
            alt="거실에서 PIVOT 27을 이동하는 모습"
            width={900}
            height={675}
          />
          <div className="pivot27-experience__content">
            <div className="pivot27-experience__heading">
              <p className="pivot27-experience__eyebrow">ROOM TO ROOM</p>
              <h2 id="pivot27-experience-title">
                큰 화면을,
                <br />
                생활 공간 가까이.
              </h2>
              <p>
                공간을 바꾸는 순간, 시청 경험도 달라집니다. PIVOT 27은 생활 공간을 따라 이동하며 사용하도록 기획된 디스플레이입니다.
                제공된 연출 이미지가 없는 사용 장면은 문구로만 소개합니다.
              </p>
            </div>
            <div className="pivot27-experience__list">
              {USE_CASES.map((scene) => (
                <article className="pivot27-experience__scene" key={scene.number}>
                  <span>{scene.number}</span>
                  <h3>{scene.title}</h3>
                  <p>{scene.description}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section
        className="pivot27-specifications"
        id="pivot27-specifications"
        aria-labelledby="pivot27-specifications-title"
      >
        <div className="pivot27-specifications__inner">
          <div className="pivot27-specifications__intro">
            <p className="pivot27-specifications__eyebrow">PRODUCT DETAILS</p>
            <h2 id="pivot27-specifications-title">
              PIVOT 27,
              <br />
              필요한 정보를 자세히.
            </h2>
            <p className="pivot27-specifications__description">
              디스플레이부터 배터리, 연결 방식까지 PIVOT 27의 주요 사양을 확인하세요.
            </p>
            <img
              className="pivot27-specifications__image"
              src="/assets/images/pivot27/6P.png"
              alt="PIVOT 27 디스플레이 베젤과 아이보리 프레임 디테일"
              width={410}
              height={530}
            />
          </div>

          <table className="pivot27-specifications__table" aria-label="PIVOT 27 제품 상세 사양">
            {SPECIFICATION_GROUPS.map((group) => (
              <tbody key={group.title}>
                <tr className="pivot27-specifications__category">
                  <th colSpan={2} scope="rowgroup">{group.title}</th>
                </tr>
                {group.rows.map(([label, detail]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{detail}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>
    </main>
  );
}