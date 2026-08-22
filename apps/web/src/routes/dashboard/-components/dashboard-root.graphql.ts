import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
  query DashboardQuery {
    viewer {
      id
      preferredLocale
      document {
        payload
        version
      }
      publicSnapshot {
        discoverable
        publicUrlEnabled
        version
      }
      shareToken
    }
  }
`;
