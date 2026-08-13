import { graphql } from "react-relay";

export const schoolSearchQuery = graphql`
  query useSchoolSearchQuery($search: String!, $locale: String!, $limit: Int!) {
    schools(search: $search, locale: $locale, limit: $limit) {
      id
      name
      englishName
      localName
      websiteUrl
    }
  }
`;
