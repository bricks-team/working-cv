import { graphql } from "react-relay";

export const publicCvRouteQueryDocument = graphql`
  query PublicCvRouteQuery($username: String!) {
    cvByUsername(username: $username) {
      avatarUrl
      publicSnapshot {
        payload
      }
    }
  }
`;

export const shareLinkCvRouteQueryDocument = graphql`
  query ShareLinkCvRouteQuery($token: String!) {
    cvByShareToken(token: $token) {
      avatarUrl
      username
      publicSnapshot {
        payload
      }
    }
  }
`;
