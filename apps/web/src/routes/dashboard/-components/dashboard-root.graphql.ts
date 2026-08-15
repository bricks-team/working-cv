import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
  query DashboardQuery {
    viewer {
      id
      document {
        payload
        version
      }
      publicSnapshot {
        discoverable
        version
      }
    }
  }
`;
