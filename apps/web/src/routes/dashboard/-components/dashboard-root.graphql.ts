import { graphql } from "react-relay";

export const dashboardQueryDocument = graphql`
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
        discoverable
        payload
        version
      }
    }
  }
`;
