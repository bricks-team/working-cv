import { graphql } from "react-relay";

export const exploreRouteQueryDocument = graphql`
  query ExploreRouteQuery($cursor: String, $limit: Int!) {
    discoverableCvs(cursor: $cursor, limit: $limit) {
      items {
        avatarUrl
        displayName
        headline
        location
        username
      }
      nextCursor
    }
  }
`;
