import { graphql } from "react-relay";

export const publishCvMutationDocument = graphql`
  mutation useCvMutationsPublishMutation($input: PublicCvInput!) {
    publishCv(input: $input) {
      id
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

export const syncPublishedCvMutationDocument = graphql`
  mutation useCvMutationsSyncMutation($input: SyncPublishedCvInput!) {
    syncPublishedCv(input: $input) {
      id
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

export const saveCvMutationDocument = graphql`
  mutation useCvMutationsSaveMutation($input: CvDocumentInput!) {
    saveDocument(input: $input) {
      id
      ...CareerWorkflows_viewer
      document {
        payload
        version
        revision
      }
    }
  }
`;

export const unpublishCvMutationDocument = graphql`
  mutation useCvMutationsUnpublishMutation {
    unpublishCv {
      id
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
