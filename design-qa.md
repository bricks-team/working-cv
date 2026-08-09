# 공개 이력서 디자인 QA

- Source visual truth: `/var/folders/1q/q4m6vz5x5rlff4kmvzlz2thc0000gn/T/paseo-attachments-2QlNLT/3e151e98c8fc97104f4849d35ead2f82e9ed35ce898f1d2edb554ed78145c93e.png`
- Desktop implementation: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/03-public-cv-light.png`
- Dark implementation: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/03-public-cv.png`
- Mobile implementation: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/03-public-cv-mobile.png`
- Focused comparison: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/03-public-cv-cta-comparison.png`
- Explore desktop: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/02-explore.png`
- Explore mobile: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/04-explore-mobile.png`
- Publication failure: `.artifacts/browser-qa/2026-08-09T18-23-22-436Z/05-publication-error.png`
- Source pixels: 640 × 248
- Desktop capture: 1265 × 850, CSS viewport 1280 × 720, device scale factor 1
- Mobile capture: 375 × 928, CSS viewport 390 × 844, device scale factor 1
- State: 익명 사용자, 공개 이력서, 라이트 모드

## 비교 결과

- Fonts and typography: 레퍼런스의 굵은 산세리프 대비를 제품의 Pretendard 14px UI와 실제 `w.cv` SVG 워드마크로 옮겼어요.
- Spacing and layout rhythm: pill 반경, 수평 패딩, 얇은 경계와 그림자를 유지했어요. `Create`, `your`, 로고 사이 간격은 같은 4px 토큰을 사용해요. 데스크톱에서는 본문 컬럼 밖 좌하단에 두고 모바일에서는 문서 마지막 흐름에 배치해 내용을 가리지 않아요.
- Colors and visual tokens: 레퍼런스의 빨간 브랜드 단어는 working.cv의 단색 브랜드 계약에 맞춰 의미 토큰과 굵기 대비로 대체했어요. 라이트와 다크 테마 모두 디자인 시스템 토큰을 사용해요.
- Image quality and asset fidelity: `apps/web/brand/w-cv.svg` 원본을 데이터 SVG 이미지로 사용해 텍스트로 로고를 흉내 내지 않았어요. 다크 모드에서는 원본 벡터에 반전 필터를 적용해 선명도와 대비를 유지해요.
- Copy and content: 접근 가능한 이름과 화면 문구 모두 `Create your w.cv`이고 `/login`으로 이동해요. 로그인된 사용자에게는 렌더링하지 않아요.

전체 화면에서는 프로필, 섹션과 CTA의 상대 위치를 확인했고, 집중 비교에서는 CTA의 형태, 테두리, 그림자, 타이포그래피를 같은 보드에서 확인했어요. CTA 외에 레퍼런스가 지정한 페이지 요소가 없어 추가 집중 영역은 필요하지 않았어요.

## 비교 이력

1. 첫 모바일 캡처에서 고정 CTA가 프로젝트 설명을 가리는 P2 문제를 발견했어요.
2. 모바일 CTA를 문서 흐름 마지막으로 옮기고 데스크톱에서만 고정 위치를 유지했어요.
3. 후속 모바일 캡처에서 프로젝트 설명과 CTA가 겹치지 않고 safe-area 아래 여백이 유지되는 것을 확인했어요.
4. 텍스트로 표시하던 `w.cv`를 저장소의 공식 SVG 자산으로 교체하고 라이트·다크 캡처를 다시 비교했어요. 두 테마에서 로고가 또렷하고 세 구간 간격이 동일해요.
5. CTA 로고 높이를 본문 글자에 맞춰 줄이고 다시 집중 비교했어요. Explore는 대시보드와 같은 12px 워드마크, 전역 거터와 카드 밀도를 사용하도록 맞췄어요.

## 검증

- 익명 CTA 노출과 `/login` 이동 경로를 확인했어요.
- 로그인 세션에서 CTA가 나타나지 않는 것을 확인했어요.
- 모바일과 데스크톱 공개 이력서의 가로 overflow가 없어요.
- 경력, 학력·교육과 프로젝트의 메타데이터 컬럼 너비와 본문 시작점이 동일해요.
- 브라우저 오류는 0건이에요.
- Explore 자동 접근성 검사에서 위반은 0건이에요.
- 공개 실패를 직접 주입했을 때 danger 스낵바만 표시되고 공개 스위치는 꺼짐으로 돌아가요.
- 핵심 공개 이력서 E2E가 통과했어요.

남은 P0, P1, P2 문제는 없어요. 레퍼런스보다 작은 CTA 크기와 단색 브랜드 표현은 이력서 탐색을 방해하지 않기 위한 의도적인 제품 조정이에요.

final result: passed
