# Markdown과 TanStack Start 라우팅

- Reviewed: 2026-08-09

### Sources

- [react-markdown README and security guidance](https://github.com/remarkjs/react-markdown)
- [TanStack Start routing](https://tanstack.com/start/latest/docs/framework/react/guide/routing)
- [TanStack Router file-based routing](https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing)
- [TanStack Start execution model](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model)

### Adopt

- 사용자 이력서 설명은 raw HTML을 건너뛰고 허용한 CommonMark 요소만 렌더링해요.
- 법률 문서는 버전이 파일명에 드러나는 Markdown 원문으로 관리하고 GFM 표를 일관된 문서 스타일로 렌더링해요.
- `HeadContent`와 route `head`를 사용해 SSR 응답부터 중첩 경로별 title, description과 canonical URL을 선언해요.
- 공개 이력서 쿼리는 route loader가 Relay `fetchQuery`로 소유하고 직렬화할 수 있는 loader data를 화면과 metadata에 함께 제공해요.
- 라우트는 `src/routes`의 파일 기반 규칙을 따르고, 라우트 전용 구현은 무시되는 `-components`와 `-hooks`에 가까이 둬요.
- `src/router.tsx`, `src/routes/__root.tsx`와 생성된 `routeTree.gen.ts`는 TanStack Start의 router, document shell과 route tree 경계를 각각 소유해요.

### Do Not Adopt

- 사용자 입력 Markdown에서 raw HTML이나 임의의 heading, image, embedded content를 허용하지 않아요.
- 파일 라우팅이 표현할 수 있는 계층을 별도 수동 route registry로 중복하지 않아요.
- 라우트와 함께 변하지 않는 공용 계약까지 `routes` 아래에 넣지 않아요.
- 동작 변화 없이 예제 저장소의 폴더 모양만 맞추기 위한 이동은 하지 않아요.

### Provenance

- 외부 문서는 보안 경계와 router 동작을 판단하는 근거로만 사용해요. 문서 스타일, metadata 문구와 배포 구조는 저장소가 소유해요.
- TanStack 공식 문서의 API와 개념만 채택하며 예제 코드와 설명 문구는 복제하지 않아요.

### Local Evidence

- `apps/web/src/components/resume-markdown.tsx`
- `apps/web/src/components/document-page.tsx`
- `apps/web/src/routes/__root.tsx`
- `apps/web/src/routes/$username.tsx`
- `apps/web/src/routes/dashboard/route.tsx`
- `apps/web/src/router.tsx`
- `apps/web/vite.config.ts`
- `apps/web/src/lib/page-metadata.ts`
