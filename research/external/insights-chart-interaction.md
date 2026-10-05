# 인사이트 막대의 상세 정보

- Reviewed: 2026-10-05

### Sources

- [Recharts Tooltip](https://recharts.github.io/en-US/api/Tooltip/)
- [Recharts 접근성](https://github.com/recharts/recharts/wiki/Recharts-and-accessibility)

### Adopt

- 막대를 호버하거나 클릭하면 해당 구간의 날짜, 요일과 조회수를 보여줘요. 시간별 구간은 현지 시간까지 표시하고 일별 구간은 서버 집계와 같은 UTC 날짜를 유지해요.
- 키보드 포커스에서도 정보를 보여주고 좌우 방향키로 인접 구간을 탐색해요. 클릭한 정보는 포인터가 떠나도 유지하고 Escape와 외부 클릭으로 닫아요.

### Do Not Adopt

- 단순 막대 그래프에 Recharts 의존성을 추가하지 않아요. 위치 계산과 팝업 동작은 기존 HelpBubble을 사용해요.

### Provenance

- 공개 문서의 동작 원칙을 참고했어요. Recharts의 코드와 시각 자산을 복사하지 않아요.

### Local Evidence

- `apps/web/src/routes/-insights-views-chart.tsx`
- `apps/web/e2e/insights.spec.ts`
