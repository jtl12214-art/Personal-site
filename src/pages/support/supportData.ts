export const regions = ['전체', '수도권', '강원', '충청', '호남', '영남', '제주'] as const;
export type Region = (typeof regions)[number];

interface Center {
  region: Exclude<Region, '전체'>;
  city: string;
  address: string;
  phone: string;
  saturday?: boolean;
}

export const centers: readonly Center[] = [
  { region: '수도권', city: '서울', address: '서울특별시 강남구 테크로뷰길 18, RV 서비스플래그십 1~2층', phone: '02-584-2718', saturday: true },
  { region: '수도권', city: '인천', address: '인천광역시 남동구 미래산업길 27, 비전테크빌딩 1층', phone: '032-467-3821' },
  { region: '수도권', city: '수원', address: '경기도 수원시 영통구 디지털혁신길 36, 스마트밸리타워 1층', phone: '031-214-5637', saturday: true },
  { region: '수도권', city: '성남', address: '경기도 성남시 분당구 테크포레길 45, 프라임비즈센터 2층', phone: '031-718-4256' },
  { region: '수도권', city: '고양', address: '경기도 고양시 일산동구 미디어테크길 54, 일산비즈프라자 1층', phone: '031-906-3742' },
  { region: '강원', city: '원주', address: '강원특별자치도 원주시 혁신미래길 63, 원주테크스퀘어 1층', phone: '033-746-5182' },
  { region: '충청', city: '대전', address: '대전광역시 유성구 연구혁신길 72, 사이언스비즈센터 1~2층', phone: '042-862-4317', saturday: true },
  { region: '충청', city: '청주', address: '충청북도 청주시 흥덕구 첨단비즈길 81, 청주스마트타워 1층', phone: '043-274-6851' },
  { region: '충청', city: '천안', address: '충청남도 천안시 서북구 미래산단길 90, 천안테크프라자 1층', phone: '041-568-3274' },
  { region: '호남', city: '광주', address: '광주광역시 광산구 빛고을혁신길 108, 광주디지털센터 1~2층', phone: '062-956-4183', saturday: true },
  { region: '호남', city: '전주', address: '전북특별자치도 전주시 덕진구 혁신테크길 117, 전주비즈타워 1층', phone: '063-274-5368' },
  { region: '호남', city: '순천', address: '전라남도 순천시 생태산업길 126, 순천미래프라자 1층', phone: '061-724-8153' },
  { region: '영남', city: '부산', address: '부산광역시 해운대구 센텀미래길 135, 오션테크빌딩 1~2층', phone: '051-742-3685', saturday: true },
  { region: '영남', city: '대구', address: '대구광역시 수성구 스마트비즈길 144, 대구프라임센터 1~2층', phone: '053-765-4128', saturday: true },
  { region: '영남', city: '울산', address: '울산광역시 남구 산업혁신길 153, 울산테크타워 1층', phone: '052-267-5831' },
  { region: '영남', city: '포항', address: '경상북도 포항시 남구 첨단해양길 162, 포항비즈프라자 1층', phone: '054-278-6415' },
  { region: '영남', city: '창원', address: '경상남도 창원시 성산구 미래기술길 171, 창원스마트센터 1층', phone: '055-283-7146' },
  { region: '제주', city: '제주', address: '제주특별자치도 제주시 한라미래길 180, 제주테크프라자 1층', phone: '064-746-3258' },
];

export const accessories = [
  { name: '이동형 스탠드', file: '3P-1.webp', width: 109, height: 265, description: '원하는 공간에서 FLOW 18을 편리하게\n사용할 수 있는 전용 스탠드' },
  { name: '벽 부착형 스탠드', file: '3P-2.webp', width: 317, height: 211, description: '벽면에 설치해 공간을 효율적으로\n활용할 수 있는 전용 스탠드' },
  { name: '전용 보호 가방', file: '3P-3.webp', width: 315, height: 208, description: 'FLOW 18의 이동과 보관을\n더욱 편리하게' },
  { name: '스마트 리모컨', file: '3P-4.webp', width: 79, height: 252, description: '기본 조작부터 음성 검색까지\n간편하게', pivot: true },
];

export function filterCenters(region: Region) {
  return region === '전체' ? centers : centers.filter((center) => center.region === region);
}
