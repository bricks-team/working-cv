import { useEffect, useState } from "react";
import { fetchQuery } from "react-relay";
import SchoolSearchQuery from "~/__generated__/useSchoolSearchQuery.graphql";
import type { useSchoolSearchQuery as SchoolSearchQueryType } from "~/__generated__/useSchoolSearchQuery.graphql";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { getLocale } from "~/paraglide/runtime";
import { DirectorySearchCache, normalizeDirectorySearch } from "./directory-search-cache";

export interface SchoolSearchResult {
  readonly englishName: string;
  readonly id: string;
  readonly localName: string;
  readonly name: string;
  readonly websiteUrl: string;
}

const schoolSearchCache = new DirectorySearchCache<SchoolSearchResult>();

export function useSchoolSearch(search: string) {
  const [schools, setSchools] = useState<readonly SchoolSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const normalizedSearch = normalizeDirectorySearch(search);

  useEffect(() => {
    if (normalizedSearch.length < 2) {
      setSchools([]);
      setIsSearching(false);
      return;
    }

    const locale = getLocale();
    const cachedSchools = schoolSearchCache.get(locale, normalizedSearch);
    if (cachedSchools) {
      setSchools(cachedSchools);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeout = window.setTimeout(() => {
      const subscription = fetchQuery<SchoolSearchQueryType>(
        getCurrentEnvironment(),
        SchoolSearchQuery,
        { limit: 8, locale, search: normalizedSearch },
        { fetchPolicy: "network-only" },
      ).subscribe({
        complete: () => setIsSearching(false),
        error: () => {
          setSchools([]);
          setIsSearching(false);
        },
        next: (data) => {
          schoolSearchCache.set(locale, normalizedSearch, data.schools);
          setSchools(data.schools);
        },
      });
      cleanup.subscription = subscription;
    }, 120);
    const cleanup: { subscription?: { unsubscribe: () => void } } = {};

    return () => {
      window.clearTimeout(timeout);
      cleanup.subscription?.unsubscribe();
    };
  }, [normalizedSearch]);

  return { isSearching, schools };
}
