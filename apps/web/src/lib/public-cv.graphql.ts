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
