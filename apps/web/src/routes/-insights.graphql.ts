import { graphql } from "react-relay";

export const insightsRouteQueryDocument = graphql`
  query InsightsRouteQuery($from: String, $hours: Int, $to: String) {
    viewer {
      publicSnapshot {
        publicUrlEnabled
      }
      viewStats(from: $from, hours: $hours, to: $to) {
        asOf
        breakdown {
          dimension
          value
          views
        }
        totalViews
        windowUniques
        days {
          day
          uniques
          views
        }
        hours {
          hour
          uniques
          views
        }
      }
    }
  }
`;
