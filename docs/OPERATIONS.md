# 운영 복구 계약

이력서 복구는 D1 데이터, 같은 시점의 R2 이미지, 복호화 키와 그 이후의 삭제 요청을 함께 다뤄요. 북마크 기록만으로 이미지와 키의 복구 가능성을 보장하지 않아요. 운영 목표는 데이터 손실 범위 24시간 이내, 복구 시간 2시간 이내예요. 목표 달성 여부는 격리 환경의 복구 리허설 결과로 판단하고 최소 월 1회와 저장 구조·암호화 키 변경 시 확인해요.

## 배포와 키 회전

`yarn workspace @working-cv/server deploy`는 원격 마이그레이션 전에 Time Travel 북마크를 `.artifacts/recovery-checkpoints`에 기록해요. 기록에 실패하면 마이그레이션과 배포를 실행하지 않아요. 이 경로는 Git에 넣지 않고 접근이 제한된 운영 저장소에 보관해요. 배포가 실패하면 이전 Worker와 변경된 스키마의 호환성을 먼저 확인하고, 데이터 복원은 필요한 경우에만 선택해요.

키 회전은 새 키와 이전 복호화 키를 함께 설치하고 모든 쓰기 실행자가 새 활성 키를 사용하도록 전환한 뒤 실행해요. `db:encrypt-cv:remote`는 현재 문서, 문서 이력과 지원용 사본을 처리해요. 읽었던 암호문이 그대로인 행만 갱신하고, 충돌하면 최신 문서를 다시 읽어 최대 5회 시도해요. 마지막에는 모든 행이 활성 키를 사용하며 복호화되는지 검사하고, `OAUTH_KV`의 `working-cv:media-write:` 정리 기록도 활성 키와 해당 기록의 AAD로 복호화되는지 확인해요. 정리 기록은 KV의 원자적 비교 갱신을 보장할 수 없어 회전하지 않아요. 이전 키가 필요한 기록이 남으면 검사를 실패시키므로 정리를 완료하거나 운영 재조정을 마친 뒤 다시 검사해요. 검사 실패 시 이전 키를 제거하지 않고 쓰기 실행자와 충돌 원인을 확인해요.

이전 키는 현재 데이터의 회전이 끝나도 복구 가능한 과거 스냅샷에 필요해요. 해당 스냅샷과 이력의 보유 기간이 끝나고 미완료 외부 저장 정리 기록에도 이전 키가 필요하지 않을 때만 폐기해요. 키는 백업 데이터와 별도 비밀 저장소에 보관하며 저장소, 복구 manifest와 로그에는 키 식별자만 넣어요.

## 저장 문서 계약 정규화

스키마 마이그레이션과 저장된 JSON 형식 전환은 별도 작업이에요. `db:migrate-cv:local`과 `db:migrate-cv:remote`는 기본적으로 변경 없이 현재 문서·이력·지원용 사본·공개 스냅샷 전체를 검증해요. 비공개 문서는 기존 키로 복호화하며, 적용 시에도 각 암호문의 기존 `keyId`를 유지해요. 필요한 키는 실행 환경 또는 서버 디렉터리 기준 `--env-file .env.production`으로 주입해요. 키 파일은 Git에 넣지 않아요.

```sh
yarn workspace @working-cv/server db:migrate-cv:remote --env-file .env.production
yarn workspace @working-cv/server db:migrate-cv:remote --env-file .env.production --apply
```

원격 적용 전에 승인된 대상의 Time Travel 북마크를 기록하고 활성 쓰기 실행자를 확인해요. 명령은 누락된 `showInCv`를 기존 표시 규칙인 `true`로 채우고, 알려진 이전 배경·장식 설정을 배경색으로 바꿔요. 폐기된 `profile.skills`, `skillGroups`, `skillGroupOrder`는 알려진 형태만 제거하며, nullable 날짜·URL의 정확한 빈 문자열은 `null`로 바꿔요. 정확히 빈 `{}`는 빈 문서로 바꾸지만 다른 필수 필드가 빠진 문서를 임의로 보완하지 않아요. 그 밖의 알 수 없는 필드·값은 첫 저장 전에 전체 검증을 실패시켜요.

검증 계획은 접근이 제한된 임시 파일에 보관하며 비공개 본문은 평문으로 기록하지 않아요. 모든 테이블의 검증이 끝나야 적용하고, 읽었던 payload·형식 버전·문서 revision이 그대로인 행만 갱신해요. 충돌하면 최신 데이터를 보존하고 중단하므로 원인을 해결한 뒤 dry-run부터 다시 실행해요. 이미 적용한 행은 재실행 때 다시 바꾸지 않아요. 공개 스냅샷은 기존 공개 payload만 정규화하고 revision·공개 범위·공유 토큰·시각을 유지해요. 비공개 초안을 새로 발행하지 않아요. 적용 후 다시 모든 문서를 검증하며 출력에는 테이블별 집계와 규칙별 건수만 남겨요.

공개 문서만 검증할 때는 `--public-only`를 사용하며 복호화 키가 필요하지 않아요. 로컬 대상은 `--persist-to /isolated/state`로 별도 상태 디렉터리를 지정할 수 있어요. 이전 Worker가 계속 쓰는 동안에는 과거 형식이 다시 저장될 수 있으므로 새 Worker로 전환할 때 전체 dry-run을 다시 확인해요. 서버의 런타임 parser는 현재 엄격한 형식만 허용하며 이전 형식의 자동 변환은 수행하지 않아요.

운영 키가 Worker Secret에만 있다면 `db:migrate-cv:worker`로 기존 Worker 이름의 임시 원격 개발 세션을 실행해요. 기본값은 전체 dry-run이고 `--apply`를 붙이면 사전 검증, 원격 체크포인트 기록, 변환, 재검증을 순서대로 수행해요. 기존 Secret을 서버 안에서 상속하며 원문 키를 내려받거나 재설정하지 않아요. 프로덕션 버전과 라우트는 변경하지 않아요.

```sh
yarn workspace @working-cv/server db:migrate-cv:worker
yarn workspace @working-cv/server db:migrate-cv:worker --apply
```

임시 실행은 저장소의 최상위 운영 설정을 사용하며 상속된 `CLOUDFLARE_ENV`로 대상을 바꾸지 않아요. 별도 설정 디렉터리에서 로컬 환경 파일 로딩과 인증 로그를 차단해요. 메모리의 무작위 토큰만 요청에 사용하고 Worker 코드에는 토큰 해시와 5분짜리 절대 만료 시각만 넣어요. 각 쓰기 전에도 만료를 확인하며 갱신 계획의 암호문 합계가 16 MiB를 넘으면 쓰기 전에 중단해요. 실행 후 로컬 프로세스와 임시 파일을 정리해요. 플랫폼 미리보기 세션의 즉시 삭제는 보장하지 않지만 코드의 절대 만료는 재시작으로 연장되지 않아요.

## 복구 자료 준비

쓰기 중지 또는 일관된 스냅샷 경계를 사용해 D1과 R2 자료를 함께 확보해요. R2 아카이브의 상대 경로는 `avatars/<userId>`와 `cv-images/<userId>/<imageId>.webp`처럼 원래 객체 키를 유지해요. 이력과 지원용 사본이 참조하는 이미지도 포함해요. SQLite 복구 후보는 신뢰할 수 있는 D1 export를 격리 환경으로 가져와 현재 마이그레이션을 적용하고, 연결과 WAL을 정리한 파일을 사용해요.

삭제 요청은 D1과 분리된 `OAUTH_KV` 바인딩의 KV에 사용자 식별자의 SHA-256 해시와 삭제 시각으로 남으며, 마지막 삭제 정리 시도부터 35일 동안 보관해요. 복구 직전에 이 명부를 읽기 전용으로 추출해 검증기에 전달해요. 파일 형식은 `{ "userIdHash": "해시", "deletedAt": "ISO 8601 시각" }` 객체의 배열이에요. 검증기는 복원된 사용자 식별자를 같은 방식으로 해시해 비교하며 30일보다 오래된 북마크는 거부해요. 검증용 빈 배열은 실제로 해당 삭제 요청이 없는 경우에만 사용해요. 복구 후보에 삭제 대상이 있으면 D1·R2·세션·OAuth 연결에서 다시 제거한 뒤 새 후보와 manifest를 만들어요.

```sh
yarn workspace @working-cv/server recovery:deletions:remote \
  --output /secure/recovery/deleted-users.json
```

복구용 SQLite 파일과 R2 아카이브를 확보한 뒤 manifest를 만들어요. 아래 경로는 운영자가 준비한 격리 자료의 예시예요.

```sh
yarn workspace @working-cv/server recovery:manifest \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --checkpoint /secure/recovery/checkpoint.json \
  --output /secure/recovery/manifest.json
```

Manifest는 D1 북마크와 기록 시각, 데이터베이스 파일 해시, 필요한 키 식별자와 R2 파일 해시를 묶어요. 원본 자료를 받은 시점에 생성하고 복구 리허설에서는 보관된 manifest로 검증해요. 손상된 자료로 manifest를 다시 만들면 무결성 검증의 의미가 없어져요. WAL에 미반영 데이터가 남아 있으면 독립 파일의 무결성을 보장할 수 없으므로 생성과 검증을 거부해요.

## 격리 복구 검증

비밀 저장소에서 `CV_DOCUMENT_ACTIVE_KEY_ID`와 필요한 `CV_DOCUMENT_KEY_V1`부터 `CV_DOCUMENT_KEY_V8`까지를 실행 환경에 주입한 뒤 아래 명령을 실행해요. 명령은 SQLite를 읽기 전용으로 열며 원격 서비스와 자료를 변경하지 않아요.

```sh
yarn workspace @working-cv/server recovery:verify \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --manifest /secure/recovery/manifest.json \
  --deleted-users /secure/recovery/deleted-users.json
```

검증기는 스키마, SQLite 무결성과 외래키, 현재 문서·이력·지원용 사본의 복호화와 형식, 공개 스냅샷의 이미지 참조, R2 파일 해시와 누락, 삭제 계정의 재등장과 소유자가 없거나 삭제된 계정의 잔여 이미지도 확인해요. 실패하면 원격 복원 단계로 넘어가지 않아요. 성공 결과에는 집계 건수만 남기고 문서·키·사용자 식별자는 출력하지 않아요. `test:operations`는 합성 자료로 정상 복원과 잘못된 키, 이미지 손상·누락, 삭제 계정 재등장을 자동 검증해요.

원격 복원은 사용자가 명시적으로 요청한 데이터베이스와 북마크에만 실행해요. 복원 직전 현재 북마크를 별도로 기록하고, D1뿐 아니라 대응하는 R2 자료와 키를 함께 준비해요. 복원 뒤에는 현재 삭제 요청을 재적용하고 세션과 OAuth grant를 철회한 다음 공개·비공개 조회, 저장, 발행과 이미지 열람을 확인해요. 문제가 생기면 직전 북마크와 함께 기록한 자료를 사용해 복구 이전 상태로 되돌려요.

## 감시할 결과

저장·발행·문서 복원, 계정 삭제와 cron 작업은 `event: "operation"`, `operation`, `outcome`, `durationMs`를 구조화된 로그로 남겨요. 사용자 식별자, 입력 문서, 토큰과 원본 오류 메시지는 넣지 않아요. `outcome`은 `success`, `failure`, 삭제 재시도의 `pending`을 구분해요. 실패율은 같은 연산의 failure 건수를 전체 실행 건수로 나누고, 지연은 durationMs의 백분위수로 확인해요. 계정 삭제가 pending이어도 cron 실행 자체는 성공할 수 있으므로 두 결과를 함께 확인해요.

```sh
yarn workspace @working-cv/server wrangler tail --format json
```

배포 환경의 Workers 로그에서도 `event=operation`과 `operation=cv.save`, `cv.publish`, `cv.restore`, `account.delete`, `cron.deletion_cleanup`, `cron.retention`으로 결과를 찾아요. 삭제 요청은 15분 정리 작업으로 재시도하고 통계 보존 정리는 매일 03:00 UTC에 실행해요. 정리 작업의 마지막 성공 시각과 삭제 pending·failure가 이어지는지를 감시해요. 기존 제품 이벤트는 기능 사용 현황을 확인하는 데 유지해요. 외부 알림 수신자와 실패율·지연 임계값은 배포 환경에서 관리해요.

## 미완료 외부 저장 정리

이미지 업로드와 연결 앱 사용 시각 기록은 R2 또는 KV 쓰기 전에 `OAUTH_KV`의 `working-cv:media-write:<uuid>`에 이용자 식별자·저장 객체 키·작업 시각을 암호화해 기록해요. 암호화에는 CV 키링을 사용하며 AAD는 `media-write:<uuid>`, 형식 버전은 1이에요. 쓰기가 끝나면 `working-cv:media-write-settled:<uuid>`에 완료 표시를 남기고 삭제 계정의 R2 객체 또는 `working-cv:oauth-usage:` KV 기록을 정리한 뒤 두 기록을 제거해요. 실패한 정리는 15분 cron에서 다시 처리해요.

Worker가 중단되어 완료 표시가 없는 기록은 늦은 R2·KV 쓰기를 놓치지 않도록 자동으로 완료했다고 가정하지 않아요. 운영자는 해당 쓰기 실행자가 종료되어 추가 쓰기가 없음을 확인하고 계정 상태와 R2 객체·KV 기록을 대조한 뒤 정리 기록을 재조정해요. 계정이 삭제되었으면 잔여 객체·사용 기록을 먼저 제거하고, 활성 계정이면 문서·공개본·이력·사본의 참조를 보존해요. 원격 기록 수정과 객체 삭제는 명시적으로 승인된 운영 범위에서만 수행해요. 확인 없이 완료 표시나 암호화 기록을 삭제하거나 해당 복호화 키를 폐기하지 않아요.
