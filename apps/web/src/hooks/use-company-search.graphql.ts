import { graphql } from "react-relay";

export const companySearchQuery = graphql`
  query useCompanySearchQuery($search: String!, $locale: String!, $limit: Int!) {
    companies(search: $search, locale: $locale, limit: $limit) {
      id
      name
      englishName
      localName
      websiteUrl
      logoUrl
    }
  }
`;
