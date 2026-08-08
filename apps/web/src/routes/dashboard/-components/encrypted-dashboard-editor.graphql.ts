import { graphql } from "react-relay";

export const changeUsernameMutationDocument = graphql`
  mutation EncryptedDashboardEditorChangeUsernameMutation($input: UsernameInput!) {
    changeUsername(input: $input) {
      username
    }
  }
`;
