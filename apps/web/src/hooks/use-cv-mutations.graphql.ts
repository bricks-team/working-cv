import { graphql } from "react-relay";

export const publishCvMutationDocument = graphql`
  mutation useCvMutationsPublishMutation($input: PublicCvInput!) {
    publishCv(input: $input) {
      id
    }
  }
`;

export const saveCvMutationDocument = graphql`
  mutation useCvMutationsSaveMutation($input: CvDocumentInput!) {
    saveDocument(input: $input) {
      id
    }
  }
`;

export const unpublishCvMutationDocument = graphql`
  mutation useCvMutationsUnpublishMutation {
    unpublishCv {
      id
    }
  }
`;
