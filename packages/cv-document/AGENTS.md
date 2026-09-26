# 이력서 문서 계약

웹, GraphQL과 MCP가 같은 문서 스키마와 공개 필드 추출 규칙을 사용해요.

- 저장 입력은 `cvDocumentSchema`로 검증하고 공개본은 `createPublicCvDocument`로 만들어요.
- 문서 형식 버전과 저장 충돌을 막는 revision은 구분해요.
- 서버나 브라우저 전용 의존성을 추가하지 않아요.
- 필드, 크기, 공개 범위와 참조 무결성의 변경은 테스트해요.
