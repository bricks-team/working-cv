# Markdown rendering and route metadata

- Reviewed: 2026-08-08

### Sources

- [react-markdown README and security guidance](https://github.com/remarkjs/react-markdown)
- [TanStack Router document head management](https://tanstack.com/router/v1/docs/guide/document-head-management)
- [TanStack Router SSR guide](https://tanstack.com/router/v1/docs/guide/ssr)
- [Cloudflare Vite plugin rendering modes](https://developers.cloudflare.com/changelog/post/2025-04-08-vite-plugin/)

### Adopt

- 사용자 이력서 설명은 raw HTML을 건너뛰고 허용한 CommonMark 요소만 렌더링해요.
- 법률 문서는 버전이 파일명에 드러나는 Markdown 원문으로 관리하고 GFM 표를 일관된 문서 스타일로 렌더링해요.
- SPA에서도 `HeadContent`와 route `head`를 사용해 중첩 경로별 title, description과 canonical URL을 선언해요.
- 공개 이력서 쿼리는 route loader가 Relay `fetchQuery`로 소유하고 직렬화할 수 있는 loader data를 화면과 metadata에 함께 제공해요.

### Do Not Adopt

- 사용자 입력 Markdown에서 raw HTML이나 임의의 heading, image, embedded content를 허용하지 않아요.
- 현재 Vite CSR Worker에 수동 `renderToString`과 별도 hydration protocol을 덧붙이지 않아요.
- 안정적인 server entry와 데이터 hydration 경계 없이 일부 route만 SSR이라고 표시하지 않아요.

### Provenance

- 외부 문서는 보안 경계와 router 동작을 판단하는 근거로만 사용해요. 문서 스타일, metadata 문구와 배포 구조는 저장소가 소유해요.
- TanStack Router의 독립 SSR API는 공식 문서에서 experimental로 안내하므로 SSR 도입은 TanStack Start 또는 동등한 server build 경계를 검증하는 별도 변경으로 다뤄요.

### Local Evidence

- `apps/web/src/components/resume-markdown.tsx`
- `apps/web/src/components/document-page.tsx`
- `apps/web/src/routes/__root.tsx`
- `apps/web/src/routes/$username.tsx`
- `apps/web/src/lib/page-metadata.ts`
