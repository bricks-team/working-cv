# working.cv 디자인 기준

working.cv는 문서 중심의 차분한 커리어 기록 도구예요. 장식보다 타이포그래피, 간격, 표면 대비와 얇은 구분선으로 위계를 만들어요. 실제 값과 동작의 최종 근거는 소스와 테스트예요.

## 기준 위치

| 관심사            | 기준                                                     |
| ----------------- | -------------------------------------------------------- |
| 원시 토큰         | `packages/design-system/tokens/scale.css`                |
| 의미 토큰과 테마  | `packages/design-system/tokens/semantic.css`, `dark.css` |
| 공용 control 크기 | `packages/design-system/src/recipes/control-size.ts`     |
| 컴포넌트 상태     | `packages/design-system/src/components`, `src/recipes`   |
| 사용 예시         | `docs/storybook/stories`                                 |

앱은 의미 토큰을 사용해요. 설명하기 어려운 색상, 크기, 그림자와 duration을 직접 추가하기 전에 공용 의미가 필요한지 확인해요.

## 색상과 표면

- `background-layer`는 문서와 폼의 기본 표면이에요.
- `background-layer-elevated`는 menu와 dialog 같은 떠 있는 표면에만 사용해요.
- `background-neutral`은 navigation과 보조 영역을 구분해요.
- hover, pressed, selected, selected-pressed는 서로 다른 의미 토큰을 사용해요.
- foreground 토큰은 본문, 보조, placeholder, disabled 위계를 표현해요.
- stroke 토큰은 control, divider와 focus를 표현해요.

dark theme에서도 canvas, panel, inset surface, border와 skeleton이 서로 구분되어야 해요. 공개 이력서는 단색에 가까운 문서 표면을 유지해요.

## 타이포그래피

웹 shell은 고정된 Pretendard Variable dynamic-subset stylesheet를 불러와요. sans stack은 `Pretendard Variable`, Pretendard, 한국어와 system fallback 순서예요.

| 토큰            | 크기 | 용도                      |
| --------------- | ---- | ------------------------- |
| `caption`       | 12px | metadata와 짧은 보조 문구 |
| `body-small`    | 14px | label과 compact control   |
| `body`          | 16px | 긴 본문과 주요 내용       |
| `heading-small` | 18px | 하위 section 제목         |
| `heading`       | 20px | section 제목              |
| `title`         | 24px | page와 document 제목      |

제품 글꼴 굵기는 400, 500, 600만 사용해요. 공개 이력서 본문은 14px 이상을 유지해요.

## 크기와 간격

간격은 4px rhythm을 기본으로 하고 optical alignment에만 2px 단계를 사용해요. Button, IconButton, TextField와 Select trigger는 같은 높이 체계를 공유해요.

| 크기      | 높이 |
| --------- | ---- |
| `xsmall`  | 28px |
| `small`   | 32px |
| `medium`  | 36px |
| `large`   | 40px |
| `xlarge`  | 44px |
| `xxlarge` | 48px |

기본 크기는 `medium`이에요. 크기 prop은 높이, padding, icon, gap과 typography를 함께 바꿔요.

TextField, Select, Combobox input과 Textarea의 값과 placeholder는 같은 크기와 400 굵기를 사용해요. placeholder는 색상으로만 구분해요. 좁은 화면에서는 iOS 입력 확대를 막기 위해 16px을 사용하고, desktop에서는 `xsmall`은 12px, 나머지는 14px을 사용해요.

## 컴포넌트와 상호작용

- 앱에서 같은 역할의 UI를 만들기 전에 `@working-cv/design-system`을 사용해요.
- interactive component는 적용 가능한 default, hover, pressed, focus-visible, disabled와 selected 상태를 구분해요.
- icon-only button은 접근 가능한 이름을 제공해요. loading button은 크기를 유지하고 중복 실행을 막아요.
- input과 select는 layer background, semantic border, focus ring과 공용 높이 체계를 사용해요.
- dialog는 overlay, elevated surface, focus containment, 안전한 Escape dismiss와 focus restoration을 제공해요.
- 완료된 동작은 snackbar, 해결이 필요한 오류는 해당 작업 가까이에서 보여줘요.
- `prefers-reduced-motion`에서는 불필요한 전환을 제거하되 내용을 숨기지 않아요.

## 레이아웃

공개 이력서는 최대 768px의 한 문서 흐름과 일관된 왼쪽 기준선을 사용해요. 좁은 화면에서는 글자 크기를 줄이기 전에 열을 쌓아요.

dashboard side navigation은 desktop에서 240px, 접힌 rail에서 56px예요. 문서가 dashboard의 세로 scroll을 소유하고 side navigation만 viewport에 고정해요. 현재 navigation은 `aria-current="page"`와 구분된 interaction 상태를 사용해요.

링크, 경력과 프로젝트 편집은 목록 위 dialog에서 진행해요. 저장 전 draft는 로컬에 유지하고, 닫으면 정확한 trigger로 focus를 돌려줘요. 삭제 동작은 명시적으로 구분해요.

빠른 feedback은 100ms, 일반 transition은 200ms와 표준 easing을 사용해요. 구조는 border와 tonal shift로 표현하고 shadow는 실제 elevation에만 사용해요.
