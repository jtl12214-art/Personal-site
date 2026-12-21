import { ROUTES } from '@/constants/routes';
import type { DocumentMetaSnapshot } from './documentMeta';

export const HOME_DOCUMENT_META: DocumentMetaSnapshot = {
  title: 'RV | 공간과 일상의 스마트 디스플레이',
  description:
    'RV는 공간과 일상을 위한 스마트 디스플레이를 제안하는 가상 브랜드 웹퍼블리싱 포트폴리오입니다. FLOW 18과 PIVOT 27을 중심으로 브랜드 및 제품 소개 경험을 구현했습니다.',
  robots: 'index, follow',
};

export const NEWSROOM_LIST_DOCUMENT_META: DocumentMetaSnapshot = {
  title: '뉴스룸 | RV',
  description: 'RV의 새로운 소식과 브랜드 이야기, 기업 활동을 소개하는 가상 브랜드 웹퍼블리싱 포트폴리오입니다. 뉴스 콘텐츠는 시연용입니다.',
  robots: 'noindex, follow',
};

export const NOT_FOUND_DOCUMENT_META: DocumentMetaSnapshot = {
  title: '페이지를 찾을 수 없습니다 | RV',
  description: '요청하신 페이지를 찾을 수 없습니다. 가상 브랜드 RV의 웹퍼블리싱 포트폴리오입니다.',
  robots: 'noindex, follow',
};

export const ROUTE_DOCUMENT_META: Record<string, DocumentMetaSnapshot> = {
  [ROUTES.ROOT]: HOME_DOCUMENT_META,
  [ROUTES.ABOUT]: {
    title: 'About Us | RV',
    description: 'RV는 디스플레이의 역할을 새롭게 바라보고, 공간과 일상의 변화를 생각합니다. 가상 브랜드 RV의 웹퍼블리싱 포트폴리오에서 브랜드 소개 경험을 구현했습니다.',
    robots: 'index, follow',
  },
  [ROUTES.FLOW18]: {
    title: 'FLOW 18 | RV',
    description: '가볍게 들고 이동하고, 원하는 공간에서 즐기는 18형 스마트 디스플레이, RV FLOW 18. 가상 브랜드 RV의 웹퍼블리싱 포트폴리오 제품 소개 페이지입니다.',
    robots: 'index, follow',
  },
  [ROUTES.PIVOT27]: {
    title: 'PIVOT 27 | RV',
    description: '공간을 채우고 몰입을 완성하는 27형 스마트 디스플레이, RV PIVOT 27. 가상 브랜드 RV의 웹퍼블리싱 포트폴리오 제품 소개 페이지입니다.',
    robots: 'index, follow',
  },
  [ROUTES.ESG]: {
    title: 'ESG | RV',
    description:
      '사용 환경을 고려한 설계와 편리한 사용 경험, 사후관리를 소개하는 가상 브랜드 RV의 웹퍼블리싱 포트폴리오입니다. ESG 활동과 성과는 시연용 콘텐츠입니다.',
    robots: 'noindex, follow',
  },
  [ROUTES.NEWSROOM]: NEWSROOM_LIST_DOCUMENT_META,
  [ROUTES.SUPPORT]: {
    title: '고객지원 | RV',
    description: 'RV의 서비스센터, 제품 사용 지원, 액세서리 및 온라인 문의 화면을 구현한 가상 브랜드 웹퍼블리싱 포트폴리오입니다. 실제 서비스 접수나 전송은 이루어지지 않습니다.',
    robots: 'noindex, follow',
  },
  [ROUTES.PARTNERSHIP]: {
    title: '사업·제휴문의 | RV',
    description: 'RV의 사업 및 제휴 문의 화면을 구현한 가상 브랜드 웹퍼블리싱 포트폴리오입니다. 문의 양식은 시연용이며 실제 제안 접수나 전송은 이루어지지 않습니다.',
    robots: 'noindex, follow',
  },
};
