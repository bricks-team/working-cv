import { graphql } from "react-relay";

export const publicCvRouteQueryDocument = graphql`
  query PublicCvRouteQuery($username: String!) @throwOnFieldError {
    cvByUsername(username: $username) {
      avatarUrl
      publicSnapshot {
        payload
      }
    }
  }
`;

export const shareLinkCvRouteQueryDocument = graphql`
  query ShareLinkCvRouteQuery($token: String!) @throwOnFieldError {
    cvByShareToken(token: $token) {
      avatarUrl
      username
      publicSnapshot {
        payload
      }
    }
  }
`;
