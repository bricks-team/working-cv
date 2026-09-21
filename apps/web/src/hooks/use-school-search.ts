import { fetchQuery } from "react-relay";
import SchoolSearchQuery from "~/__generated__/useSchoolSearchQuery.graphql";
import type { useSchoolSearchQuery as SchoolSearchQueryType } from "~/__generated__/useSchoolSearchQuery.graphql";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { DirectorySearchCache } from "./directory-search-cache";
import { useDirectorySearch } from "./use-directory-search";

type SchoolSearchResult = SchoolSearchQueryType["response"]["schools"][number];

const cache = new DirectorySearchCache<SchoolSearchResult>();

function fetchResults(search: string, locale: string) {
  return fetchQuery<SchoolSearchQueryType>(
    getCurrentEnvironment(),
    SchoolSearchQuery,
    { limit: 8, locale, search },
    { fetchPolicy: "network-only" },
  ).map((data) => data.schools);
}

export function useSchoolSearch(search: string) {
  const { isSearching, results } = useDirectorySearch(search, cache, fetchResults);
  return { schools: results, isSearching };
}
