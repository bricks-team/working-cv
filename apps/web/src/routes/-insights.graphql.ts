import { graphql } from "react-relay";

export const insightsRouteQueryDocument = graphql`
  query InsightsRouteQuery($days: Int!) {
    viewer {
      publicSnapshot {
        publicUrlEnabled
      }
      viewStats(days: $days) {
        totalViews
        days {
          day
          uniques
          views
        }
      }
    }
  }
`;
