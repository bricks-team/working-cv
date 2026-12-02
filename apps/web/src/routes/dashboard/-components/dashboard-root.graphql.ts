import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
  query DashboardQuery($resumeId: ID) {
    viewer {
      savedVersions {
        id
        name
      }
      document(resumeId: $resumeId) {
        payload
        version
        revision
      }
      publicSnapshot {
        publicUrlEnabled
      }
      ...DashboardContent_viewer @arguments(resumeId: $resumeId)
    }
  }
`;

export const dashboardContentFragment = graphql`
  fragment DashboardContent_viewer on Cv @argumentDefinitions(resumeId: { type: "ID" }) {
    id
    preferredLocale
    document(resumeId: $resumeId) {
      payload
      revision
      version
    }
    publicSnapshot {
      payload
      documentRevision
      discoverable
      publicUrlEnabled
    }
    shareToken
  }
`;
