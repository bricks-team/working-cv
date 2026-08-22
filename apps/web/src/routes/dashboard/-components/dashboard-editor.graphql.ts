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
      publicSnapshot {
        discoverable
        publicUrlEnabled
      }
    }
  }
`;

export const setPreferredLocaleMutationDocument = graphql`
  mutation DashboardEditorSetPreferredLocaleMutation($locale: String!) {
    setPreferredLocale(locale: $locale) {
      locale
    }
  }
`;

export const rotateCvShareTokenMutationDocument = graphql`
  mutation DashboardEditorRotateCvShareTokenMutation {
    rotateCvShareToken {
      id
      shareToken
    }
  }
`;
