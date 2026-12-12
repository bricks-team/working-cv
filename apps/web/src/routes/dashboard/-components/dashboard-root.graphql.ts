import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
  query DashboardQuery($resumeId: ID, $editing: Boolean = true) {
    viewer {
      publicationResumeId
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
    ...PublicationSource_viewer
    publicationResumeId
    preferredLocale
    document(resumeId: $resumeId) {
      payload
      revision
      version
    }
    publicSnapshot {
      payload @include(if: $editing)
      documentRevision
      discoverable
      publicUrlEnabled
    }
    shareToken
  }
`;
