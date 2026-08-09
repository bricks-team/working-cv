import { graphql } from "react-relay";

export const changeUsernameMutationDocument = graphql`
  mutation EncryptedDashboardEditorChangeUsernameMutation($input: UsernameInput!) {
    changeUsername(input: $input) {
      username
    }
  }
`;

export const setCvDiscoverabilityMutationDocument = graphql`
  mutation EncryptedDashboardEditorSetCvDiscoverabilityMutation($discoverable: Boolean!) {
    setCvDiscoverability(discoverable: $discoverable) {
      id
    }
  }
`;
