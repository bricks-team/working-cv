import { graphql } from "react-relay";

export const publicationSourceFragment = graphql`
  fragment PublicationSource_viewer on Cv {
    publicationResumeId
    savedVersions {
      id
      name
    }
    shareToken
    publicSnapshot {
      publicUrlEnabled
    }
  }
`;

export const setPublicationSourceMutation = graphql`
  mutation PublicationSourceSetMutation($input: PublicationResumeInput!) {
    setPublicationResume(input: $input) {
      id
      publicationResumeId
      shareToken
      publicSnapshot {
        payload
        documentRevision
        discoverable
        publicUrlEnabled
      }
    }
  }
`;
