# 아이콘 작업 안내

이 패키지는 공용 React SVG 아이콘과 워드마크를 제공해요.

- 공용 `Icon` wrapper와 `IconProps`를 사용해 크기, label과 SVG props 계약을 유지해요.
- 브랜드 자산이 아니라면 stroke와 fill은 `currentColor`를 사용해요.
- 장식 아이콘은 기본적으로 보조 기술에서 숨기고, 단독 의미 아이콘은 호출부에서 접근 가능한 이름을 제공해요.
- 원본 `viewBox`를 유지하고 raster data나 상호작용 wrapper를 넣지 않아요.
- 모든 public icon에 `displayName`을 지정하고 `src/index.ts`에서 export해요.

`yarn workspace @working-cv/icon test`, `typecheck`, `yarn lint`로 검증해요. 이 패키지만 바꾸면 `icon` commit scope를 사용해요.
