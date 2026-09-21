import { fetchQuery } from "react-relay";
import CompanySearchQuery from "~/__generated__/useCompanySearchQuery.graphql";
import type { useCompanySearchQuery as CompanySearchQueryType } from "~/__generated__/useCompanySearchQuery.graphql";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { DirectorySearchCache } from "./directory-search-cache";
import { useDirectorySearch } from "./use-directory-search";

type CompanySearchResult = CompanySearchQueryType["response"]["companies"][number];

const cache = new DirectorySearchCache<CompanySearchResult>();

function fetchResults(search: string, locale: string) {
  return fetchQuery<CompanySearchQueryType>(
    getCurrentEnvironment(),
    CompanySearchQuery,
    { limit: 8, locale, search },
    { fetchPolicy: "network-only" },
  ).map((data) => data.companies);
}

export function useCompanySearch(search: string) {
  const { isSearching, results } = useDirectorySearch(search, cache, fetchResults);
  return { companies: results, isSearching };
}
