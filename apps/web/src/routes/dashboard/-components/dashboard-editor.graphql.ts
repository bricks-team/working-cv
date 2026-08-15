import { graphql } from "react-relay";

export const changeUsernameMutationDocument = graphql`
  mutation DashboardEditorChangeUsernameMutation($input: UsernameInput!) {
    changeUsername(input: $input) {
      username
    }
  }
`;

export const setCvDiscoverabilityMutationDocument = graphql`
  mutation DashboardEditorSetCvDiscoverabilityMutation($discoverable: Boolean!) {
    setCvDiscoverability(discoverable: $discoverable) {
      id
    }
  }
`;
