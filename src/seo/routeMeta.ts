import { ROUTES } from '@/constants/routes';
import type { DocumentMetaSnapshot } from './documentMeta';

export const HOME_DOCUMENT_META: DocumentMetaSnapshot = {
  title: 'RV | 공간과 일상의 스마트 디스플레이',
  description:
    '공간과 일상의 변화를 생각하는 기업, RV. 제품과 디스플레이를 통해 새로운 일상의 경험을 제안합니다.',
};

export const NEWSROOM_LIST_DOCUMENT_META: DocumentMetaSnapshot = {
  title: '뉴스룸 | RV',
  description: 'RV의 새로운 소식과 브랜드 이야기, 기업 활동 및 주요 소식을 확인하세요.',
};

export const NOT_FOUND_DOCUMENT_META: DocumentMetaSnapshot = {
  title: '페이지를 찾을 수 없습니다 | RV',
  description: '요청하신 페이지를 찾을 수 없습니다.',
  robots: 'noindex',
};

export const ROUTE_DOCUMENT_META: Record<string, DocumentMetaSnapshot> = {
  [ROUTES.ROOT]: HOME_DOCUMENT_META,
  [ROUTES.ABOUT]: {
    title: 'About Us | RV',
    description: 'RV는 디스플레이의 역할을 새롭게 바라보고, 공간과 일상의 변화를 생각합니다.',
  },
  [ROUTES.FLOW18]: {
    title: 'FLOW 18 | RV',
    description: '가볍게 들고 이동하고, 원하는 공간에서 즐기는 18형 스마트 디스플레이, RV FLOW 18.',
  },
  [ROUTES.PIVOT27]: {
    title: 'PIVOT 27 | RV',
    description: '공간을 채우고 몰입을 완성하는 27형 스마트 디스플레이, RV PIVOT 27.',
  },
  [ROUTES.ESG]: {
    title: 'ESG | RV',
    description:
      '사용 환경을 고려한 설계와 편리한 사용 경험, 체계적인 사후관리로 고객과의 신뢰를 이어갑니다.',
  },
  [ROUTES.NEWSROOM]: NEWSROOM_LIST_DOCUMENT_META,
  [ROUTES.SUPPORT]: {
    title: '고객지원 | RV',
    description: 'RV의 서비스센터, 제품 사용 지원, 액세서리 및 온라인 문의 서비스를 안내합니다.',
  },
  [ROUTES.PARTNERSHIP]: {
    title: '사업·제휴문의 | RV',
    description: 'RV와 함께할 다양한 사업 및 제휴 제안을 기다립니다.',
  },
};