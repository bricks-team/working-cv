# 해시가 포함된 정적 자산의 브라우저 캐시

- Reviewed: 2026-09-26

### Sources

- [Cloudflare Workers Static Assets 응답 헤더](https://developers.cloudflare.com/workers/static-assets/headers/)

### Adopt

- Vite가 내용 해시를 파일명에 넣는 `/assets/`의 JavaScript, CSS와 글꼴은 브라우저가 1년 동안 재검증 없이 재사용해요. 내용이 바뀌면 URL도 바뀌어요.
- Cloudflare Static Assets의 `_headers`로 정책을 선언하고 배포 산출물에 포함되는지 확인해요.

### Do Not Adopt

- HTML, API, 공개 이력서와 계정 이미지에는 이 규칙을 적용하지 않아요. 공개 철회와 세션별 응답의 캐시 경계는 Worker가 소유해요.
- 내용 해시가 없는 파일을 `/assets/`에 직접 추가하지 않아요.

### Provenance

- Cloudflare의 정적 자산 헤더와 fingerprinted asset 캐시 계약만 채택해요. 외부 구현 코드나 자산을 복사하지 않아요.

### Local Evidence

- `apps/web/public/_headers`
- `apps/web/scripts/verify-cloudflare-build.mjs`
- `apps/web/src/lib/security-headers.ts`
