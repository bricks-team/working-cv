import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
  query DashboardQuery {
    viewer {
      ...CareerWorkflows_viewer
      id
      preferredLocale
      document {
        payload
        revision
        version
      }
      publicSnapshot {
        payload
        documentRevision
        discoverable
        publicUrlEnabled
        version
      }
      shareToken
    }
  }
`;
