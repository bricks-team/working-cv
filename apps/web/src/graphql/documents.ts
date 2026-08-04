import { graphql } from "react-relay";

export const dashboardDocuments = [
  graphql`
    query DashboardQuery {
      viewer {
        id
        encryptedDocument {
          algorithm
          ciphertext
          nonce
          schemaVersion
          version
        }
        accountRecovery {
          available
          enabled
        }
        publicSnapshot {
          version
        }
      }
    }
  `,
  graphql`
    mutation EncryptedDashboardEditorChangeUsernameMutation($input: UsernameInput!) {
      changeUsername(input: $input) {
        username
      }
    }
  `,
  graphql`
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
  `,
  graphql`
    mutation EncryptedDashboardEditorInitializeRecoveryMutation($documentKey: String!) {
      enableAccountRecovery(documentKey: $documentKey) {
        id
        accountRecovery {
          available
          enabled
        }
      }
    }
  `,
  graphql`
    mutation EncryptedDashboardEditorRecoverMutation {
      recoverAccountKey
    }
  `,
  graphql`
    mutation useEncryptedCvMutationsPublishMutation($input: PublicCvInput!) {
      publishCv(input: $input) {
        id
      }
    }
  `,
  graphql`
    mutation useEncryptedCvMutationsSaveMutation($input: EncryptedDocumentInput!) {
      saveEncryptedDocument(input: $input) {
        id
      }
    }
  `,
  graphql`
    mutation useEncryptedCvMutationsUnpublishMutation {
      unpublishCv {
        id
      }
    }
  `,
];
