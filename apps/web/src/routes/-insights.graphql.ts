import { graphql } from "react-relay";

export const insightsRouteQueryDocument = graphql`
  query InsightsRouteQuery($from: String!, $to: String!) {
    viewer {
      publicSnapshot {
        publicUrlEnabled
      }
      viewStats(from: $from, to: $to) {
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
