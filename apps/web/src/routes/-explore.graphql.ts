import { graphql } from "react-relay";

export const exploreRouteQueryDocument = graphql`
  query ExploreRouteQuery($cursor: String, $limit: Int!, $location: String, $search: String) {
    discoverableCvs(cursor: $cursor, limit: $limit, location: $location, search: $search) {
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
