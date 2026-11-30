import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
  query DashboardQuery {
    viewer {
      document {
        payload
        version
      }
      publicSnapshot {
        publicUrlEnabled
      }
      ...DashboardContent_viewer
    }
  }
`;

export const dashboardContentFragment = graphql`
  fragment DashboardContent_viewer on Cv {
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
`;
