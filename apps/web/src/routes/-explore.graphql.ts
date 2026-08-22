import { graphql } from "react-relay";

export const exploreRouteQueryDocument = graphql`
  query ExploreRouteQuery($limit: Int!) {
    recentCvs(limit: $limit) {
      avatarUrl
      displayName
      headline
      location
      username
    }
  }
`;
