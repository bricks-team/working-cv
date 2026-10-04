# 운영 복구 계약

이력서 복구는 D1 데이터, 같은 시점의 R2 이미지, 복호화 키와 그 이후의 삭제 요청을 함께 다뤄요. 북마크 기록만으로 이미지와 키의 복구 가능성을 보장하지 않아요. 운영 목표는 데이터 손실 범위 24시간 이내, 복구 시간 2시간 이내예요. 목표 달성 여부는 격리 환경의 복구 리허설 결과로 판단하고 최소 월 1회와 저장 구조·암호화 키 변경 시 확인해요.

## 배포와 키 회전

`yarn workspace @working-cv/server deploy`는 원격 마이그레이션 전에 Time Travel 북마크를 `.artifacts/recovery-checkpoints`에 기록해요. 기록에 실패하면 마이그레이션과 배포를 실행하지 않아요. 이 경로는 Git에 넣지 않고 접근이 제한된 운영 저장소에 보관해요. 배포가 실패하면 이전 Worker와 변경된 스키마의 호환성을 먼저 확인하고, 데이터 복원은 필요한 경우에만 선택해요.

저장 계약을 바꾸는 배포와 롤백에서는 기존 쓰기 요청을 중단하고 진행 중인 요청이 끝난 뒤 검증과 전환을 진행해요. 문서 revision과 이미지 예약을 지키지 않는 실행자를 함께 운영하지 않아요. 스키마 inventory 다음에는 `db:verify:remote`로 저장 문서 전체의 복호화·현재 형식·이미지 참조와 R2·이미지 registry의 일치를 확인해요. 실패하면 배포를 중단하며 데이터를 자동으로 변환하거나 제거하지 않아요. 검증은 쓰기 중단을 대신하지 않아요.

`db:verify:remote`는 만료 시간과 임시 인증 토큰으로 보호한 원격 개발 세션에서 기존 Worker 키를 사용해요. 키와 문서 내용은 외부로 반환하지 않고 집계만 출력해요. 문서는 요청당 5개, 아바타 사용자 참조·registry와 R2 목록은 요청당 100개씩 검사하며 30분 안에 모든 페이지를 완료해야 성공해요. 일부 페이지 실패·만료는 전체 검증 실패로 처리하고 cursor는 출력하지 않아요. 운영 Worker 버전과 라우트는 변경하지 않으며 세션을 끝내면 로컬 임시 파일과 프로세스를 정리해요.

키 회전은 새 키와 이전 복호화 키를 함께 설치하고 모든 쓰기 실행자가 새 활성 키를 사용하도록 전환한 뒤 실행해요. `db:encrypt-cv:remote`는 현재 문서, 문서 이력과 지원용 사본을 처리해요. 읽었던 암호문이 그대로인 행만 갱신하고, 충돌하면 최신 문서를 다시 읽어 최대 5회 시도해요. 마지막에는 모든 행이 활성 키를 사용하며 복호화되는지 검사하고, `OAUTH_KV`의 `working-cv:media-write:` 정리 기록도 활성 키와 해당 기록의 AAD로 복호화되는지 확인해요. 정리 기록은 KV의 원자적 비교 갱신을 보장할 수 없어 회전하지 않아요. 이전 키가 필요한 기록이 남으면 검사를 실패시키므로 정리를 완료하거나 운영 재조정을 마친 뒤 다시 검사해요. 검사 실패 시 이전 키를 제거하지 않고 쓰기 실행자와 충돌 원인을 확인해요.

이전 키는 현재 데이터의 회전이 끝나도 복구 가능한 과거 스냅샷에 필요해요. 해당 스냅샷과 이력의 보유 기간이 끝나고 미완료 외부 저장 정리 기록에도 이전 키가 필요하지 않을 때만 폐기해요. 키는 백업 데이터와 별도 비밀 저장소에 보관하며 저장소, 복구 manifest와 로그에는 키 식별자만 넣어요.

## 복구 자료 준비

쓰기 중지 또는 일관된 스냅샷 경계를 사용해 D1과 R2 자료를 함께 확보해요. R2 아카이브의 상대 경로는 `avatar_object.object_key`와 `cv_image.object_key`에 기록된 원래 객체 키를 유지해요. 아바타는 `avatars/<userId>/<generationUUID>`, 갤러리는 `cv-images/<userId>/<imageId>.<generationUUID>.webp`예요. 갤러리 객체 키에는 업로드 세대 식별자가 포함되므로 논리 이미지 ID로 경로를 다시 만들지 않아요. 이력과 지원용 사본이 참조하는 이미지도 포함해요. SQLite 복구 후보는 신뢰할 수 있는 D1 export를 격리 환경으로 가져와 현재 마이그레이션을 적용하고, 연결과 WAL을 정리한 파일을 사용해요.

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

비밀 저장소에서 `CV_DOCUMENT_ACTIVE_KEY_ID`와 필요한 `CV_DOCUMENT_KEY_V1`부터 `CV_DOCUMENT_KEY_V8`까지를 실행 환경에 주입한 뒤 아래 명령을 실행해요. `--auth-origin`에는 백업을 만든 서버의 원래 API origin을 지정해 외부 아바타 URL과 관리형 객체를 구분해요. 명령은 SQLite를 읽기 전용으로 열며 원격 서비스와 자료를 변경하지 않아요.

```sh
yarn workspace @working-cv/server recovery:verify \
  --auth-origin https://api.working.cv \
  --database /secure/recovery/restored.sqlite \
  --assets /secure/recovery/assets \
  --manifest /secure/recovery/manifest.json \
  --deleted-users /secure/recovery/deleted-users.json
```

검증기는 스키마, SQLite 무결성과 외래키, 현재 문서·이력·지원용 사본의 복호화와 형식, 공개 스냅샷의 이미지 참조, R2 파일 해시와 정확한 파일 목록, 이미지 registry의 완료 상태·물리 경로·참조 무결성, 아바타 registry와 현재 계정 URL이 가리키는 정확한 세대 및 객체 목록의 일치, 삭제 계정의 재등장과 소유자가 없거나 삭제된 계정의 잔여 이미지도 확인해요. Manifest에 없는 파일, 누락된 파일, 심볼릭 링크와 일반 파일·디렉터리가 아닌 항목은 거부해요. 이미지 registry에 미완료 업로드·검사·삭제가 있으면 먼저 객체와 참조를 대조해 정리를 마쳐요. 실패하면 원격 복원 단계로 넘어가지 않아요. 성공 결과에는 집계 건수만 남기고 문서·키·사용자 식별자는 출력하지 않아요. `test:operations`는 합성 자료로 정상 복원과 잘못된 키, 이미지 손상·누락, 삭제 계정 재등장을 자동 검증해요.

원격 복원은 사용자가 명시적으로 요청한 데이터베이스와 북마크에만 실행해요. 복원 직전 현재 북마크를 별도로 기록하고, D1뿐 아니라 대응하는 R2 자료와 키를 함께 준비해요. 복원 뒤에는 현재 삭제 요청을 재적용하고 세션과 OAuth grant를 철회한 다음 공개·비공개 조회, 저장, 발행과 이미지 열람을 확인해요. 문제가 생기면 직전 북마크와 함께 기록한 자료를 사용해 복구 이전 상태로 되돌려요.

## 감시할 결과

저장·발행·문서 복원, 계정 삭제와 cron 작업은 `event: "operation"`, `operation`, `outcome`, `durationMs`를 구조화된 로그로 남겨요. 사용자 식별자, 입력 문서, 토큰과 원본 오류 메시지는 넣지 않아요. `outcome`은 `success`, `failure`, 삭제 재시도의 `pending`을 구분해요. 실패율은 같은 연산의 failure 건수를 전체 실행 건수로 나누고, 지연은 durationMs의 백분위수로 확인해요. 계정 삭제가 pending이어도 cron 실행 자체는 성공할 수 있으므로 두 결과를 함께 확인해요.

```sh
yarn workspace @working-cv/server wrangler tail --format json
```

배포 환경의 Workers 로그에서도 `event=operation`과 `operation=cv.save`, `cv.publish`, `cv.sync`, `cv.restore`, `account.delete`, `cron.deletion_cleanup`, `cron.retention`으로 결과를 찾아요. 삭제 요청은 접근을 즉시 차단하고 15분 정리 작업으로 재시도해요. 계정은 실행당 5개, 계정별 OAuth token·grant·사용 기록은 prefix당 5개, R2는 prefix당 100개까지 처리해요. 암호화한 24시간 TTL cursor로 다음 계정·페이지를 이어가며 실패한 앞 계정도 순회가 돌아오면 재시도해요. 세션은 D1에서 사용자 조건의 한 SQL로 철회해요. 삭제 표시와 명부로 접근을 막은 뒤 KV의 물리 삭제는 전파가 끝나는 대로 완료되며, 별도 순회가 token·grant·사용 기록 prefix를 번갈아 5개씩 검사해 소유자가 없거나 삭제 중인 계정의 늦게 보이는 키를 회수해요. 활성 계정의 키는 보존해요. 통계 보존 정리는 매일 03:00 UTC에 실행해요. 정리 작업의 마지막 성공 시각과 삭제 pending·failure가 이어지는지를 감시해요. 기존 제품 이벤트는 기능 사용 현황을 확인하는 데 유지해요. 외부 알림 수신자와 실패율·지연 임계값은 배포 환경에서 관리해요.

## 계정 JSON 백업

계정 백업 다운로드의 최대 크기는 160 MiB예요. 현재 문서와 공개본, 이력 50개, 지원용 사본 20개, 갤러리 이미지 60개와 아바타를 포함하는 최대 허용 자료를 수용해요. 서버는 계정·문서·목록·이미지 registry를 D1 batch로 고정하고, 이력·사본·이미지는 한 항목씩 읽어 다운로드로 보내요. 문서가 참조하는 모든 이미지가 같은 registry 스냅샷에 있고 해당 물리 객체가 존재해야 해요. 계정이 관리형 아바타를 참조하면 아바타 객체가 누락된 다운로드도 실패해요. 다운로드 중 이력·사본이 삭제되거나 암호문이 변경되면 실패하므로 안정된 시점에 다시 내려받아요. 불완전한 다운로드는 복원에 사용하지 않아요.

웹 설정은 계정 백업 다운로드를 제공하며 JSON 백업 가져오기 화면은 제공하지 않아요. 서버는 인증된 이미지 가져오기 경로 `/api/account/import/images/:id`와 GraphQL `restoreBackupDocument`를 제공해요. 문서 복원은 현재 revision을 확인하고 이미지 참조를 검증한 뒤 비공개 편집 문서만 교체하며 발행 상태는 바꾸지 않아요. 지원용 사본과 저장 이력의 조회·복원도 소유자 GraphQL API가 제공하고 웹 관리 화면은 제공하지 않아요.

## 미완료 외부 저장 정리

갤러리 이미지의 `cv_image` registry는 `uploading`, `ready`, `checking`, `deleting` 상태와 작업 식별자를 기록해요. 문서가 새로 참조할 수 있는 상태는 `ready`뿐이며 삭제 검사는 `checking`으로 예약한 뒤 현재 문서·공개본·이력·지원용 사본을 확인해요. 참조가 있으면 `ready`로 되돌리고 삭제 요청 시각을 보존해요. 이후 cron이 참조를 다시 확인하며 이력 정리 등으로 모든 참조가 사라지면 물리 객체와 registry를 제거해 업로드 한도를 돌려줘요. 현재 문서·공개본·이력·사본이 참조하는 동안에는 이미지를 보존해요. 15분 cron은 가장 오래 기다린 이미지 25개를 순서대로 확인해 실패한 `deleting`을 재시도하고 15분 이상 중단된 업로드·검사를 새 작업 식별자로 인계받아요. 세대별 물리 키와 작업 식별자 비교가 이전 요청의 지연된 완료·삭제가 새 업로드를 덮어쓰는 것을 막아요.

아바타의 `v` 값은 객체 경로의 세대 UUID와 같아요. `avatar_object`는 `uploading`, `ready`, `deleting` 상태를 기록하고 현재 `user.image`와 일치하는 완료된 세대만 열람할 수 있어요. 백업은 계정 스냅샷의 URL이 가리키는 세대만 읽으며, 같은 사용자의 다른 세대로 대체하지 않아요. 교체·삭제 정리가 끝나지 않은 세대나 registry에 없는 객체가 남으면 배포·복구 검증을 실패시키고 먼저 정리를 완료해요.

이미지 업로드와 연결 앱 사용 시각 및 OAuth grant·token 쓰기는 R2 또는 KV 쓰기 전에 `OAUTH_KV`의 `working-cv:media-write:<uuid>`에 이용자 식별자·저장 객체 키·작업 시각을 암호화해 기록해요. 암호화에는 CV 키링을 사용하며 AAD는 `media-write:<uuid>`, 형식 버전은 1이에요. 쓰기가 끝나면 `working-cv:media-write-settled:<uuid>`에 완료 표시를 남기고 삭제 계정의 R2 객체, `working-cv:oauth-usage:` 기록 또는 `working-cv:oauth-state-write:<actualKVKey>`가 가리키는 OAuth grant·token KV 키를 정리한 뒤 두 기록을 제거해요. 실패한 정리는 15분 cron에서 최대 25개씩 다시 처리하며 KV cursor를 보관해 다음 실행에서 이어가요.

Worker가 중단되어 완료 표시가 없는 기록은 늦은 R2·KV 쓰기를 놓치지 않도록 자동으로 완료했다고 가정하지 않아요. 운영자는 해당 쓰기 실행자가 종료되어 추가 쓰기가 없음을 확인하고 계정 상태와 R2 객체·KV 기록을 대조한 뒤 정리 기록을 재조정해요. 계정이 삭제되었으면 잔여 객체·사용 기록을 먼저 제거하고, 활성 계정이면 문서·공개본·이력·사본의 참조를 보존해요. 원격 기록 수정과 객체 삭제는 명시적으로 승인된 운영 범위에서만 수행해요. 확인 없이 완료 표시나 암호화 기록을 삭제하거나 해당 복호화 키를 폐기하지 않아요.
