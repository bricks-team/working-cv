import { graphql } from "react-relay";

export const initializeDocumentMutationDocument = graphql`
  mutation EncryptedDashboardEditorInitializeMutation(
    $input: EncryptedDocumentInput!
    $documentKey: String
  ) {
    saveEncryptedDocument(input: $input, documentKey: $documentKey) {
      id
      accountRecovery {
        available
        enabled
      }
    }
  }
`;

export const initializeRecoveryMutationDocument = graphql`
  mutation EncryptedDashboardEditorInitializeRecoveryMutation($documentKey: String!) {
    enableAccountRecovery(documentKey: $documentKey) {
      id
      accountRecovery {
        available
        enabled
      }
    }
  }
`;

export const recoverDocumentMutationDocument = graphql`
  mutation EncryptedDashboardEditorRecoverMutation {
    recoverAccountKey
  }
`;
