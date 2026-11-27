import { useEffect, useMemo, useState } from "react";
import type { Observable, Subscription } from "relay-runtime";
import { getLocale } from "~/paraglide/runtime";
import { DirectorySearchCache, normalizeDirectorySearch } from "./directory-search-cache";

export function useDirectorySearch<Result>(
  search: string,
  cache: DirectorySearchCache<Result>,
  fetchResults: (search: string, locale: string) => Observable<readonly Result[]>,
) {
  const normalizedSearch = normalizeDirectorySearch(search);
  const locale = getLocale();
  const query = useMemo(
    () => ({
      search: normalizedSearch,
      locale,
      cached: normalizedSearch.length >= 2 ? cache.get(locale, normalizedSearch) : [],
    }),
    [normalizedSearch, locale, cache],
  );
  const [response, setResponse] = useState<{
    query: typeof query;
    results: readonly Result[];
    complete: boolean;
  }>();
  useEffect(() => {
    if (query.cached) return;
    let subscription: Subscription | undefined;
    const timeout = window.setTimeout(() => {
      let results: readonly Result[] = [];
      subscription = fetchResults(query.search, query.locale).subscribe({
        next: (data) => {
          results = data;
          cache.set(query.locale, query.search, data);
          setResponse({ query, results, complete: false });
        },
        complete: () => setResponse({ query, results, complete: true }),
        error: () => setResponse({ query, results: [], complete: true }),
      });
    }, 120);
    return () => {
      window.clearTimeout(timeout);
      subscription?.unsubscribe();
    };
  }, [cache, fetchResults, query]);
  if (response?.query === query)
    return { isSearching: !response.complete, results: response.results };
  return { isSearching: !query.cached, results: query.cached ?? [] };
}
