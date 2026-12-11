# RV 개발 규칙 (확정)

## 기술 스택
- React + TypeScript + Vite + Pure CSS + GSAP
- 폰트: Pretendard

## 개발 원칙
- Desktop First 개발
- PC 기준 1920px, 기본 콘텐츠 최대 폭 1560px
- 최신 사용자 승인사항 및 페이지별 SVG 우선
- 브라우저 자동화 및 서브에이전트 호출 금지

## 공통 Footer
- 모든 페이지에 공통 Footer 컴포넌트(`src/components/layout/Footer.tsx`)를 통해 적용 (HOME 포함 향후 모든 페이지 유지)
- Footer 상단 경계선: Sub Black(#666666) 25%, 1px solid, 전체 폭 — `rgba(102, 102, 102, 0.25)`
- Footer 내부(저작권 문구 위) 경계선: 삭제됨 (사용하지 않음). 저작권 문구 위치·내부 여백·Footer 전체 높이는 유지
- Sub Black 공통 토큰(`--rv-color-sub-black`)은 변경하지 않으며, Footer 전체에 opacity를 적용하지 않음
- Footer 메뉴(브랜드, FLOW 18, PIVOT 27, ESG, 고객지원): 우측 하단 배치, 우측 끝은 콘텐츠 컨테이너(1560px) 우측 기준선에 정렬
- Footer 메뉴와 저작권 문구(© 2026 RV. All rights reserved.)는 같은 행에서 수직 중심선을 동일하게 정렬 (Flexbox, lign-items: center)
