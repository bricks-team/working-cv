import { useEffect, useState } from "react";
import type { Observable, Subscription } from "relay-runtime";
import { getLocale } from "~/paraglide/runtime";
import { DirectorySearchCache, normalizeDirectorySearch } from "./directory-search-cache";

export function useDirectorySearch<Result>(
  search: string,
  cache: DirectorySearchCache<Result>,
  fetchResults: (search: string, locale: string) => Observable<readonly Result[]>,
) {
  const [results, setResults] = useState<readonly Result[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const normalizedSearch = normalizeDirectorySearch(search);
  const locale = getLocale();

  useEffect(() => {
    if (normalizedSearch.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const cached = cache.get(locale, normalizedSearch);
    if (cached) {
      setResults(cached);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    let subscription: Subscription | undefined;
    const timeout = window.setTimeout(() => {
      subscription = fetchResults(normalizedSearch, locale).subscribe({
        complete: () => setIsSearching(false),
        error: () => {
          setResults([]);
          setIsSearching(false);
        },
        next: (data) => {
          cache.set(locale, normalizedSearch, data);
          setResults(data);
        },
      });
    }, 120);

    return () => {
      window.clearTimeout(timeout);
      subscription?.unsubscribe();
    };
  }, [cache, fetchResults, locale, normalizedSearch]);

  return { isSearching, results };
}
