# LinkedIn 프로필 가져오기

- Reviewed: 2026-08-15

### Sources

- [Sign In with LinkedIn using OpenID Connect](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2)
- [Getting Access to LinkedIn APIs](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access)
- [LinkedIn Profile API fields](https://learn.microsoft.com/en-us/linkedin/shared/references/v2/profile)
- [LinkedIn API Terms of Use](https://www.linkedin.com/legal/l/api-terms-of-use)
- [Download your account data](https://www.linkedin.com/help/linkedin/answer/a1339364/downloading-your-account-data)
- [Storing LinkedIn member data](https://developer.linkedin.com/legal/storing-member-data)

### Adopt

- 일반 OpenID Connect 로그인에서는 이름, 이메일, 이미지와 계정 식별자만 인증에 사용해요.
- LinkedIn 계정 연결 여부와 데이터 가져오기를 분리해요. 계정이 연결되어 있어도 경력과 학력은 공식 데이터 아카이브를 이용자가 직접 선택해야 가져와요.
- 아카이브 ZIP 또는 CSV 원본은 브라우저에서만 파싱하고 서버로 전송하지 않아요. 사용자가 검토 화면에서 선택한 항목만 기존 브라우저 암호화 이력서에 병합해요.
- 기존 프로필 값은 덮어쓰지 않고, 목록 항목은 중복 키를 기준으로 추가하지 않아요.
- LinkedIn 아카이브에 없는 고용 형태는 기본값을 표시하되 저장 전에 검토 화면에서 변경할 수 있게 해요.

### Do Not Adopt

- 일반 로그인 권한으로 제공되지 않는 경력이나 학력 API를 호출하지 않아요.
- LinkedIn 페이지를 스크래핑하거나 자동화 브라우저로 회원 데이터를 수집하지 않아요.
- LinkedIn OAuth 접근 토큰과 갱신 토큰을 데이터베이스에 보관하지 않아요.
- 사용자의 명시적 동의를 API 제품 승인이나 제공되지 않는 필드에 대한 접근 권한으로 해석하지 않아요.

### Provenance

- 문서의 계약과 API 범위만 참고했으며 LinkedIn 코드, UI 또는 브랜드 자산을 복사하지 않았어요.
- LinkedIn 워드마크는 로그인 화면에서 이미 사용하는 저장소 아이콘을 연결 상태 식별에만 사용해요.

### Local Evidence

- `apps/server/src/auth.ts`
- `apps/web/src/lib/linkedin-archive.ts`
- `apps/web/src/routes/dashboard/-components/linkedin-profile-import.tsx`
- `apps/web/src/content/legals/privacy.2026-08-12.ko.md`
