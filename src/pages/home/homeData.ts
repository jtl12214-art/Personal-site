import { ROUTES } from '@/constants/routes';

export interface HeroSlide {
  id: string;
  image: string;
  title: [string, string];
  description: [string, string];
}

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: 'slide-1',
    image: '/assets/images/home/Main 1P_01.webp',
    title: ['손끝에서 시작되는', '직관적인 경험'],
    description: [
      '섬세한 터치 기술로 원하는 순간을',
      '더욱 자연스럽고 편리하게 연결합니다.',
    ],
  },
  {
    id: 'slide-2',
    image: '/assets/images/home/Main 1P_02.webp',
    title: ['경험을 이어가는', '에너지의 힘'],
    description: [
      '효율적인 에너지 설계로 언제 어디서나',
      '자유로운 사용 경험을 뒷받침합니다.',
    ],
  },
  {
    id: 'slide-3',
    image: '/assets/images/home/Main 1P_03.webp',
    title: ['일상을 더욱 선명하게', '만드는 기술'],
    description: [
      '정교한 화면 표현과 섬세한 디테일로',
      '콘텐츠의 몰입감을 완성합니다.',
    ],
  },
];

export const LIFESTYLE_CARDS = [
  {
    id: 'move',
    number: '01',
    image: '/assets/images/home/Main 2P_01.webp',
    keyword: 'MOVE',
    title: '이동의 자유',
  },
  {
    id: 'fit',
    number: '02',
    image: '/assets/images/home/Main 2P_02.webp',
    keyword: 'FIT',
    title: '공간과의 조화',
  },
  {
    id: 'stay',
    number: '03',
    image: '/assets/images/home/Main 2P_03.webp',
    keyword: 'STAY',
    title: '일상 속 편안함',
  },
] as const;

export const DISPLAY_SPECS = [
  {
    product: 'FLOW 18',
    capacity: '96Wh',
    runtime: '무선 4h',
    to: ROUTES.FLOW18,
  },
  {
    product: 'PIVOT 27',
    capacity: '360Wh',
    runtime: '무선 8h',
    to: ROUTES.PIVOT27,
  },
] as const;

export const TRUST_STATS = [
  {
    label: 'PRODUCT',
    value: '250,000+',
    description: '누적 판매 대수',
  },
  {
    label: 'AWARDS',
    value: '7회+',
    description: '고객만족 수상 실적',
  },
  {
    label: 'SERVICE',
    value: '18개',
    description: '전국 고객지원 센터',
  },
] as const;

export const HOME_NEWS_ITEMS = [
  {
    date: '2026.11.30',
    title: ['RV, 김장김치 나눔 지역사회', '이웃에 온정 전달'],
    image: '/assets/images/home/Main 5P_01.png',
  },
  {
    date: '2026.11.12',
    title: ['RV, ESG 경영 평가 2년 연속', 'A등급 획득'],
    image: '/assets/images/home/Main 5P_02.webp',
  },
  {
    date: '2026.09.18',
    title: ['RV, 고용노동부와 안전한', '사업장 조성 위한 협력 강화'],
    image: '/assets/images/home/Main 5P_03.png',
  },
] as const;

export const EXPLORE_LINKS = [
  {
    label: 'About Us',
    description: 'RV가 생각하는 가치',
    to: ROUTES.ABOUT,
  },
  {
    label: 'ESG',
    description: '지속가능한 가치를 위한 실천',
    to: ROUTES.ESG,
  },
  {
    label: '고객지원',
    description: '사용 이후까지 이어지는 신뢰',
    to: ROUTES.SUPPORT,
  },
] as const;
