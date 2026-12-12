import { useEffect, useMemo, useState } from "react";
import type { Observable, Subscription } from "relay-runtime";
import { getLocale } from "~/paraglide/runtime";
import { DirectorySearchCache, normalizeDirectorySearch } from "./directory-search-cache";

export function useDirectorySearch<Result>(
  search: string,
  cache: DirectorySearchCache<Result>,
  fetchResults: (search: string, locale: string) => Observable<readonly Result[]>,
) {
  const [open, setOpen] = useState(false);
  const normalizedSearch = normalizeDirectorySearch(search);
  const locale = getLocale();
  const query = useMemo(
    () =>
      open && normalizedSearch.length >= 2
        ? { search: normalizedSearch, locale, cached: cache.get(locale, normalizedSearch) }
        : null,
    [open, normalizedSearch, locale, cache],
  );
  const [response, setResponse] = useState<{
    query: NonNullable<typeof query>;
    results: readonly Result[];
  }>();
  useEffect(() => {
    if (!query || query.cached) return;
    let subscription: Subscription | undefined;
    const timeout = window.setTimeout(() => {
      let results: readonly Result[] = [];
      subscription = fetchResults(query.search, query.locale).subscribe({
        next: (data) => {
          results = data;
        },
        complete: () => {
          cache.set(query.locale, query.search, results);
          setResponse({ query, results });
        },
        error: () => setOpen(false),
      });
    }, 120);
    return () => {
      window.clearTimeout(timeout);
      subscription?.unsubscribe();
    };
  }, [cache, fetchResults, query]);
  const items = response?.query === query ? response.results : query?.cached;
  return { isSearching: query !== null && !items, items: items ?? [], onOpenChange: setOpen };
}
