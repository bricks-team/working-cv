# D1 암호화 이력서 위협 모델

- Reviewed: 2026-08-13

### Sources

- [Cloudflare D1 data security](https://developers.cloudflare.com/d1/reference/data-security/)
- [Cloudflare Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Cloudflare Secrets Store integration](https://developers.cloudflare.com/secrets-store/integrations/workers/)
- [Cloudflare Workers Rate Limiting API](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [W3C Web Cryptography API](https://www.w3.org/TR/WebCryptoAPI/)
- [Better Auth security](https://www.better-auth.com/docs/reference/security)
- [Better Auth options](https://www.better-auth.com/docs/reference/options)

### Adopt

- D1에는 암호문과 키 식별자만 저장하고 계정 복구 KEK는 Worker 비밀 값으로 분리해요.
- 계정 복구 키는 HKDF-SHA-256으로 사용자별 AES-GCM 키를 유도하고 사용자 ID, 용도, 버전과 키 식별자를 인증 데이터에 포함해요.
- 현재 KEK에서도 사용자별 파생을 즉시 적용하고, KEK 교체 중에는 이전 envelope를 읽고 새 키로 다시 감쌀 수 있도록 키 식별자를 저장해요.
- 인증 세션과 인증 확인 값은 별도 KV namespace에 두고 D1의 기존 세션, OAuth 토큰과 인증 확인 데이터를 제거해요.
- OAuth 공급자 토큰은 로그인 후 저장하지 않고, 암묵적인 계정 연결과 ID token 직접 로그인을 허용하지 않아요.
- 복구 키 반환에는 최근 로그인과 사용자별 요청 제한을 요구하고 결과를 캐시하지 않아요.
- 브라우저에 장기 저장하는 `CryptoKey`는 non-extractable로 유지해요.

### Do Not Adopt

- D1 자체 암호화만으로 애플리케이션 수준의 D1 유출 위협이 해결된다고 간주하지 않아요.
- 전역 KEK 하나를 사용자별 키 유도 없이 모든 계정에 직접 사용하지 않아요.
- 일반 세션만으로 횟수 제한 없이 raw document key를 반환하지 않아요.
- 브라우저 저장소에 raw base64 document key를 계속 보관하지 않아요.

### Provenance

- Cloudflare, Better Auth와 W3C의 공식 문서를 구현 경계와 API 동작 확인에만 사용했어요. 외부 코드나 문구는 복사하지 않았어요.

### Local Evidence

- `apps/server/src/auth.ts`
- `apps/server/src/crypto/account-recovery.ts`
- `apps/server/src/graphql/mutations.ts`
- `apps/server/drizzle/0010_purge-sensitive-auth-data.sql`
- `apps/web/src/lib/crypto/document-key-store.ts`
