import { graphql } from "react-relay";

export const publishCvMutationDocument = graphql`
  mutation useEncryptedCvMutationsPublishMutation($input: PublicCvInput!) {
    publishCv(input: $input) {
      id
    }
  }
`;

export const saveCvMutationDocument = graphql`
  mutation useEncryptedCvMutationsSaveMutation($input: EncryptedDocumentInput!) {
    saveEncryptedDocument(input: $input) {
      id
    }
  }
`;

export const unpublishCvMutationDocument = graphql`
  mutation useEncryptedCvMutationsUnpublishMutation {
    unpublishCv {
      id
    }
  }
`;
