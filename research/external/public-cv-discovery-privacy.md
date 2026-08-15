# 공개 이력서 둘러보기와 개인정보

- Reviewed: 2026-08-10

### Sources

- [개인정보 보호법 제15조](https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029335387)
- [개인정보 보호법 제17조](https://law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1029335219)
- [개인정보 보호법 시행령의 동의 방법](https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lspttninfSeq=143411)

### Adopt

- 공개 URL과 둘러보기 목록 노출을 별도 선택으로 분리하고 둘러보기 기본값을 꺼짐으로 둬요.
- 스위치 옆에서 표시 항목, 공개 대상과 철회 결과를 구체적으로 설명해요.
- 목록 쿼리는 카드에 필요한 사용자명, 표시 이름, 한 줄 소개, 지역과 프로필 이미지만 반환해요.
- 개인정보 처리방침과 이용약관에 둘러보기 공개 범위와 철회 방법을 명시해요.

### Do Not Adopt

- 기존 공개 이력서를 별도 선택 없이 자동으로 목록에 포함하지 않아요.
- 공개 URL을 켠 행위를 검색 가능 디렉터리 노출 동의로 확대 해석하지 않아요.
- 목록 화면에서 전체 공개 이력서 payload를 한꺼번에 내려보내지 않아요.

### Provenance

- 대한민국 국가법령정보센터의 현재 조문을 제품 기본값과 설명 문구를 정하는 위험 기준으로 사용했어요. 이 노트는 개별 사안의 법률 자문을 대신하지 않아요.

### Local Evidence

- `apps/server/src/db/schema.ts`
- `apps/server/src/graphql/data.ts`
- `apps/web/src/routes/explore.tsx`
- `apps/web/src/content/legals/privacy.2026-08-16.ko.md`
