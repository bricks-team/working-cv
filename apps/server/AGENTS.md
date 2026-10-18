# 서버 작업 안내

이 워크스페이스는 인증, GraphQL, 이력서 저장과 D1 영속성을 소유하는 Cloudflare Worker예요.

## 구조

- Worker 진입점 `src/entry.ts`는 요청 보안 검사와 OAuth 처리를 연결하고, `src/index.ts`는 애플리케이션 라우팅과 예약 작업을 연결해요. 두 파일은 얇게 유지해요. 인증은 `src/auth.ts`, 환경 계약은 `src/env.ts`, DB는 `src/db`, GraphQL은 `src/graphql`에 둬요.
- Pothos로 스키마를 만들고 GraphQL Yoga로 `/api/graphql`에서 제공해요.
- 요청마다 D1 바인딩과 검증된 환경을 주입하고 비밀 값은 로그에 남기지 않아요.
- 모든 사용자 데이터 조회와 변경은 인증된 `userId`로 범위를 제한해요. 공개 조회는 `public_cv`만 읽어요.
- GraphQL과 MCP의 이력서·이력·지원용 사본·프로필·공개 설정·통계 접근은 `src/db/owner-data.ts`의 `ownerData(ctx)`를 사용해요. 저장소 API는 인증된 소유자를 고정하고 대상 사용자 ID, 임의 SQL이나 변경 가능한 쿼리 빌더를 노출하지 않아요. 공개 조회와 인증·계정 백업·계정 정리·운영 작업은 별도 경로에서 각 접근 조건을 검증해요. 이 경계는 서버에서 적용하며 D1 자체 RLS는 아니에요.
- 사용자 입력과 GraphQL 연산 비용을 실행 전에 제한하고 Drizzle 바인딩을 사용해요.
- 스키마의 기준은 `src/db/schema.ts`예요. 사용하지 않는 테이블과 런타임 하위 호환 계층은 남기지 않아요. 적용된 SQL 마이그레이션과 생성 메타데이터는 새 데이터베이스 구성과 복구 검증에 필요하므로 보존해요.

## 생성과 검증

- GraphQL 변경 후 `yarn workspace @working-cv/web relay`를 실행해요.
- D1 변경 후 `yarn workspace @working-cv/server db:generate`로 추가 마이그레이션을 생성하고 `yarn workspace @working-cv/server test:integration`을 실행해요. 적용된 마이그레이션을 수정하거나 순서를 바꾸지 않아요.
- 로컬 변수 계약이 바뀌면 `.env.example`을 함께 갱신하고 실제 자격 증명은 커밋하지 않아요.
