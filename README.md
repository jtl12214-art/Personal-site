# RV WEBSITE

가상 스마트 디스플레이 브랜드 **RV(로뷰)**의 기업형 웹사이트를 구현한 웹퍼블리싱 포트폴리오입니다. 브랜드·제품 소개부터 반응형 인터랙션, 접근성, 성능 최적화, SEO 및 배포까지 하나의 사이트로 구성했습니다.

**[배포 웹사이트](https://rv-website-mu.vercel.app/)** · [GitHub 저장소](https://github.com/jtl12214-art/Personal-site)

## 제작 목적과 브랜드

시각적 완성도를 유지하면서 화면 크기와 입력 방식에 맞는 탐색 경험을 설계하고, 실제 배포 환경에서 로딩 성능과 검색 메타데이터를 개선하는 것을 목표로 제작했습니다.

- **RV**: 디스플레이와 공간, 일상의 관계를 제안하는 가상 브랜드입니다.
- **FLOW 18**: 이동성과 다양한 사용 공간을 중심으로 소개하는 18형 스마트 디스플레이입니다.
- **PIVOT 27**: 화면 방향과 몰입 경험을 중심으로 소개하는 27형 스마트 디스플레이입니다.

실제 기업 운영이나 제품 판매를 목적으로 하지 않습니다. 제품 사양, 기업 활동, 평가·인증, 서비스센터 정보는 포트폴리오 시연용 콘텐츠입니다.

## 기술 스택과 적용 목적

| 기술 | 프로젝트에서의 역할 |
|---|---|
| React | 페이지·공통 레이아웃을 컴포넌트로 구성하고 슬라이드, 기사 선택, 폼 검증 상태 관리 |
| TypeScript | 페이지 데이터, 이벤트, DOM 참조의 타입을 정의하고 빌드 전 정적 오류 확인 |
| Vite | 개발 서버와 프로덕션 번들 생성, 정적 리소스를 포함한 `dist` 출력 |
| React Router | 8개 페이지의 SPA 라우팅과 NEWSROOM query URL 기반 기사 탐색 |
| GSAP / `@gsap/react` | HOME의 타임라인·슬라이드·섹션 모션을 React 생명주기에 맞게 제어 |
| ScrollTrigger | 스크롤 위치와 섹션 연출을 연결하고 레이아웃 준비 후 기준 좌표 갱신 |
| IntersectionObserver | 서브페이지의 화면 진입 감지와 reveal 모션, 모바일 HERO 노출 상태 감지 |
| Pure CSS / Responsive Web Design | 공통 디자인 토큰, 미디어 쿼리, 화면별 배치·타이포그래피·간격 조정 |
| Pretendard Variable Dynamic Subset | 가변 폰트 스타일을 유지하면서 사용 문자에 필요한 서브셋을 선택적으로 로드 |
| WebP | PNG 원본 기반 Q95 변환으로 이미지 해상도를 유지하며 전송 용량 절감 |
| Git / GitHub | 변경 범위별 버전 관리와 배포 소스 관리 |
| Vercel | GitHub 연동 자동 배포, 정적 자산 제공, SPA 직접 접근을 위한 rewrite |

의존성과 실행 명령은 [package.json](./package.json), 디자인·개발 기준은 [RV_DEVELOPMENT_GUIDE.md](./RV_DEVELOPMENT_GUIDE.md)에 정리되어 있습니다.

## 페이지 구조

| 페이지 | 경로 | 목적 및 구현 특징 |
|---|---|---|
| HOME | `/` | HERO 3장 순환, 제품·라이프스타일·신뢰 지표 소개, PC Pin·게이지, 뉴스 딥링크 |
| ABOUT US | `/about` | 브랜드 방향과 소개 콘텐츠, 화면 진입 기반 섹션 모션 |
| FLOW 18 | `/flow18` | 이동형 제품의 구조·기능·구성·사양 소개, HERO Soft Zoom과 섹션 앵커 이동 |
| PIVOT 27 | `/pivot27` | 제품의 가로·세로 사용 경험과 기능·사양 소개, 섹션 reveal 모션 |
| ESG | `/esg` | 환경·사회·지배구조 콘텐츠와 시연용 평가·성과 소개 |
| NEWSROOM | `/newsroom` | 기사 목록·상세, query 동기화, 목록 복귀와 hover 썸네일 미리보기 |
| SUPPORT | `/support` | 서비스센터·사용 지원·액세서리 안내와 입력 검증을 갖춘 문의 폼 |
| PARTNERSHIP | `/partnership` | 사업·제휴 문의 UI, 필수 입력·첨부파일·동의 검증 |

정의되지 않은 경로에는 NotFound UI를 제공합니다. 라우팅 구성은 [AppRouter.tsx](./src/routes/AppRouter.tsx)에서 확인할 수 있습니다.

## 반응형 설계와 인터랙션

**Desktop First**로 제작했습니다. 디자인 기준 폭은 1920px, 기본 콘텐츠 최대 폭은 1560px이며, 공통 CSS 변수로 좌우 여백·섹션 간격·카드 간격·텍스트 크기를 관리합니다.

| 구분 | 화면 폭 | 적용 방향 |
|---|---|---|
| Desktop | 1200px 이상 | 넓은 콘텐츠 배치와 PC 중심 스크롤 인터랙션 |
| Tablet | 768px 이상 ~ 1200px 미만 | 배치·간격 조정, 터치 스와이프와 PC용 스크롤 잠금 분리 |
| Mobile | 375px 이상 ~ 768px 미만 | 콘텐츠 재배치, HERO 경량 전환, 주요 HOME 하단 섹션의 정적 표현 |
| Small Mobile | 375px 미만 | 좁은 화면에 맞춘 타이포그래피·간격 보정 |

- **PC 인터랙션 조건**: `1200px 이상`이면서 `hover: hover`와 `pointer: fine`을 만족할 때 PC용 Pin·스크롤 게이트를 적용합니다. 화면 폭과 입력 능력을 함께 판단합니다.
- **HOME HERO**: 자동 순환, 좌우 화살표, 인디케이터를 제공하고 모바일·태블릿에서는 가로 터치 스와이프를 지원합니다. 모바일은 CSS opacity 전환을 사용하며, 탭이 숨겨지거나 HERO가 화면에서 벗어나면 자동 순환을 일시 중지합니다.
- **섹션 연출**: HOME은 GSAP·ScrollTrigger와 별도의 Pin·스크롤 잠금 로직을 조합합니다. 서브페이지는 IntersectionObserver와 CSS 모션을 활용합니다. 태블릿에서는 PC용 잠금을 제한하고, 모바일에서는 주요 HOME 섹션 모션을 줄입니다.
- **모션 감소 설정**: `prefers-reduced-motion`에 따라 전환·이동 효과를 축소하거나 즉시 표시합니다. 모든 자동 순환을 일괄 중단하는 정책은 아닙니다.
- **NEWSROOM**: `?article=날짜`를 기사 상태와 연결하여 직접 접근·새로고침·브라우저 뒤로/앞으로 이동에 대응합니다. HOME 뉴스 카드도 같은 URL을 사용합니다. 목록 복귀 시 query·hash를 정리하고 마지막 선택 기사 썸네일을 유지합니다.

관련 구현: [HOME 입력 환경 정책](./src/pages/home/homeAnimationPolicy.ts), [HOME 애니메이션](./src/pages/home/useHomeAnimations.ts), [NEWSROOM](./src/pages/newsroom/NewsroomPage.tsx).

## 웹 성능 최적화

### 적용 과정

1. **첫 화면 이미지 우선 로딩**: HOME과 FLOW 18의 최초 HERO에 경로별 preload와 `fetchPriority="high"`를 적용했습니다. HOME의 후속 HERO는 낮은 우선순위로 구분합니다.
2. **하단 이미지 지연 로딩**: HOME 하단 이미지에 `loading="lazy"`를 적용해 초기 요청 부담을 줄였습니다.
3. **GSAP 준비 시점 개선**: 레이아웃 준비 과정에서 lazy 이미지의 로딩 완료를 기다리지 않도록 변경했습니다. 이미지 크기와 CSS로 공간을 확보하고 ScrollTrigger 좌표를 갱신합니다.
4. **이미지 압축**: PNG 원본 기반 WebP Q95 최적화로 해상도와 승인된 디자인을 유지했습니다. HOME 10개 이미지 용량은 **7,904,818 B → 1,179,092 B, 약 85.1% 감소**했습니다. 서브페이지 45개를 포함해 총 55개 이미지를 최적화했으며 PNG 원본은 보존했습니다. 현재 `public/assets/images`에는 WebP 58개, PNG 63개, SVG 1개, JPG 1개가 있습니다. SUPPORT의 2개 이미지는 품질 검토 후 기존 WebP를 유지했습니다.
5. **폰트 로딩 개선**: Pretendard Variable 1.3.9의 공식 Dynamic Subset을 적용하고 기존 font-family·weight와 타이포그래피를 유지했습니다.
6. **검색 메타데이터 정비**: 페이지별 메타데이터, robots.txt, sitemap.xml과 검색 공개 정책을 적용했습니다. 이는 검색 대응 개선이며 LCP 최적화와는 구분합니다.

JS/CSS 코드 스플리팅은 적용하지 않았습니다.

### Production HOME 측정 결과

**측정일: 2026-12-21 · 출처: 사용자가 제공한 PageSpeed Insights 결과**

Lighthouse 기반 실험실 측정값입니다. 실사용자 통계나 반복 측정의 중앙값이 아니며, 아래 수치를 이번 문서 작성 과정에서 새로 측정하지 않았습니다.

| 항목 | 최초 Mobile | 최종 Mobile | 최초 Desktop | 최종 Desktop |
|---|---:|---:|---:|---:|
| 성능 | 75 | 98 | 78 | 99 |
| FCP | 0.9s | 1.1s | 0.3s | 0.3s |
| LCP | 21.7s | 2.3s | 4.4s | 0.8s |
| TBT | 20ms | 0ms | 60ms | 90ms |
| CLS | 0 | 0.01 | 0 | 0 |
| 접근성 | 100 | 100 | 100 | 100 |
| 권장사항 | 100 | 100 | 100 | 100 |
| SEO | 92 | 100 | 92 | 100 |

모바일 성능은 **75 → 98**, 데스크톱은 **78 → 99**로 개선되었습니다. LCP는 모바일 약 **89.4%**, 데스크톱 약 **81.8%** 감소했고, SEO는 **92 → 100**, 접근성과 권장사항은 **100을 유지**했습니다.

모든 지표가 개선된 것은 아닙니다. 모바일 FCP는 **0.9s → 1.1s**, CLS는 **0 → 0.01**, 데스크톱 TBT는 **60ms → 90ms**로 증가했습니다. 측정 환경에 따라 결과가 달라질 수 있으며, 각 최적화 기법의 개별 기여량은 분리 측정하지 않았습니다.

## SEO와 접근성

### 검색 공개 정책

| 정책 | 대상 |
|---|---|
| `index, follow` | HOME, ABOUT US, FLOW 18, PIVOT 27 |
| `noindex, follow` | ESG, NEWSROOM 목록·기사, SUPPORT, PARTNERSHIP, 404 |

모든 페이지는 직접 접근하고 메뉴로 이동할 수 있습니다. `robots.txt`는 전체 크롤링을 허용하고, 페이지별 robots meta로 색인 정책을 구분합니다. `sitemap.xml`에는 색인 허용 4개 경로만 포함합니다. 색인 허용은 검색 결과 노출을 보장하지 않습니다.

- 페이지별 고유 title을 유지하고 description·Open Graph·Twitter 설명에 가상 브랜드 포트폴리오임을 명시했습니다.
- 정상 페이지는 자기 참조 canonical, 유효한 NEWSROOM 기사는 query를 포함한 canonical을 사용합니다. 무효 기사 query는 목록 URL로 정리합니다.
- SPA 이동 시 기존 메타 태그를 갱신하며, NOINDEX 페이지에서 정상 페이지로 이동할 때 robots 값도 함께 변경합니다.
- **SPA 한계**: 초기 HTML은 공통 HOME 메타데이터이며 페이지별 메타데이터와 robots는 JavaScript 실행 후 적용됩니다. JavaScript를 실행하지 않는 수집기에서는 페이지별 정보가 다르게 반영될 수 있습니다. SSR·SSG·Prerender와 `X-Robots-Tag`는 적용하지 않았습니다. NotFound UI와 `noindex`가 실제 HTTP 404 응답을 의미하지는 않습니다.

### 접근성 구현

- 시맨틱 영역과 제목, 이미지 대체 텍스트, 버튼·링크의 역할에 맞는 마크업을 사용합니다.
- 문의 폼에 label, `aria-invalid`, `aria-describedby`, 오류 안내와 첫 오류 필드로의 포커스 이동을 적용했습니다.
- 상태 메시지는 `role="status"`, 오류는 `role="alert"` 등으로 전달합니다.
- NEWSROOM 안내 대화상자에 Escape 닫기, Tab 포커스 제어와 종료 후 포커스 복귀를 구현했습니다.
- `prefers-reduced-motion`을 반영합니다. Lighthouse 접근성 100점은 모든 보조기기·사용 환경에 대한 적합성 인증을 의미하지 않습니다.

## 로컬 실행

Node.js **22.12 이상**과 npm을 준비하고 저장소 루트에서 실행합니다.

```bash
npm ci
npm run dev
```

개발 서버 주소는 터미널에 표시됩니다. 추가 명령은 다음과 같습니다.

| 명령 | 용도 |
|---|---|
| `npm run typecheck` | TypeScript 프로젝트 검사 |
| `npm run build` | TypeScript 검사 후 Vite 프로덕션 빌드 |
| `npm run preview` | 빌드된 `dist` 결과 로컬 미리보기 |

## GitHub / Vercel 배포

`로컬 변경 → Git 커밋 → GitHub main Push → Vercel 자동 빌드·배포 → Production`

- GitHub와 Vercel이 연동되어 있습니다. 2026-12-21 기준 배포 커밋 `5245d87`과 Production Ready 상태는 사용자가 확인했습니다.
- [vercel.json](./vercel.json): 설치 `npm ci`, 빌드 `npm run build`, 출력 디렉터리 `dist`.
- SPA 경로 직접 접근을 위해 `index.html` rewrite를 사용합니다. `public`의 정적 파일은 빌드 결과에 포함됩니다.
- 변경 범위와 diff를 확인하고 Typecheck·Build를 거쳐 배포합니다. 문서만 변경할 때는 불필요한 빌드 재실행을 생략합니다.

**Production 정적 파일 확인 — 2026-12-21, HTTP GET**

| 파일 | HTTP | Content-Type | 본문 확인 |
|---|---:|---|---|
| [robots.txt](https://rv-website-mu.vercel.app/robots.txt) | 200 | `text/plain; charset=utf-8` | 전체 크롤링 허용 및 Production sitemap 주소 |
| [sitemap.xml](https://rv-website-mu.vercel.app/sitemap.xml) | 200 | `application/xml` | `/`, `/about`, `/flow18`, `/pivot27`의 절대 URL 4개 |

두 응답 모두 HTML fallback이 아닌 실제 파일 내용으로 확인했습니다. 이 확인은 두 정적 파일의 제공 상태에 한정하며, 전체 페이지 동작이나 검색 색인 완료를 의미하지 않습니다.

## 트러블슈팅과 개선 사례

| 문제 | 원인 | 해결 | 결과 |
|---|---|---|---|
| 모바일 HERO와 PC 중심 Pin 정책의 분리 필요 | 터치 환경과 PC의 입력·스크롤 방식 차이 | 폭과 hover·pointer 조건을 함께 판정하고 모바일 전환·스와이프 경로 분리 | PC용 잠금 적용 범위를 제한하면서 모바일 자동 순환·수동 탐색 제공 |
| NEWSROOM URL·상세 상태 불일치와 목록 복귀 충돌 | URL 상태·선택 기사·상세 자동 스크롤·복귀 타이밍의 동기화 필요 | query로 기사 상태를 동기화하고 복귀 중 상세 스크롤을 차단, URL 정리 후 목록 이동 | 직접 접근·새로고침·히스토리 이동 대응, 한 번의 목록 버튼 동작과 선택 썸네일 유지 |
| lazy 이미지로 GSAP refresh 준비가 지연될 가능성 | 화면 밖 이미지까지 load 완료를 기다리는 구조 | 크기·CSS로 공간을 확보한 lazy 이미지를 대기 대상에서 제외 | lazy 로딩을 유지하면서 레이아웃 준비 후 refresh 진행 |
| 대용량 이미지·폰트와 최초 HERO 로딩 지연 | 리소스 전송량과 초기 요청 우선순위 부담 | WebP Q95, Dynamic Subset, HERO preload·fetchPriority, 하단 lazy 적용 | 복합 개선 후 HOME LCP 모바일 21.7s → 2.3s, 데스크톱 4.4s → 0.8s |
| robots.txt·sitemap.xml이 HTTP 200이지만 HTML 반환 | 파일 부재 시 SPA rewrite가 공통 HTML로 fallback | `public`에 실제 파일 생성, 승인된 색인 URL만 sitemap에 포함 | Production에서 정상 MIME과 실제 본문 확인 |

## 프로젝트 범위와 제한사항

이 사이트의 기업 활동·인증·평가·주소·연락처 및 제품 정보는 실제 사업 실적이나 서비스 제공 사실을 증명하지 않습니다. 가상 브랜드를 통해 기업형 웹사이트의 표현과 탐색 흐름을 구현한 포트폴리오입니다.

SUPPORT와 PARTNERSHIP 문의 폼은 입력 검증·첨부파일 선택·동의·결과 안내를 시연합니다. **실제 문의 접수·서버 전송·저장 기능은 제공하지 않습니다.**

ESG의 보고서 다운로드 버튼을 클릭하면 시연용 `RV PORTFOLIO 안내` 모달이 표시되며, 실제 파일은 제공하지 않습니다.

기존 디자인과 인터랙션을 유지하는 범위에서 성능과 SEO를 개선했으며, 실제 적용하지 않은 코드 스플리팅·서버 렌더링·백엔드 연동은 구현 성과에 포함하지 않습니다.
