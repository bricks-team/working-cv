import { useEffect, useState } from "react";
import { fetchQuery } from "react-relay";
import SchoolSearchQuery from "~/__generated__/useSchoolSearchQuery.graphql";
import type { useSchoolSearchQuery as SchoolSearchQueryType } from "~/__generated__/useSchoolSearchQuery.graphql";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { getLocale } from "~/paraglide/runtime";

export interface SchoolSearchResult {
  readonly englishName: string;
  readonly id: string;
  readonly localName: string;
  readonly name: string;
  readonly websiteUrl: string;
}

export function useSchoolSearch(search: string) {
  const [schools, setSchools] = useState<readonly SchoolSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const normalizedSearch = search.normalize("NFKC").trim().replace(/\s+/g, " ");

  useEffect(() => {
    if (normalizedSearch.length < 2) {
      setSchools([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeout = window.setTimeout(() => {
      const subscription = fetchQuery<SchoolSearchQueryType>(
        getCurrentEnvironment(),
        SchoolSearchQuery,
        { limit: 8, locale: getLocale(), search: normalizedSearch },
        { fetchPolicy: "network-only" },
      ).subscribe({
        complete: () => setIsSearching(false),
        error: () => {
          setSchools([]);
          setIsSearching(false);
        },
        next: (data) => setSchools(data.schools),
      });
      cleanup.subscription = subscription;
    }, 200);
    const cleanup: { subscription?: { unsubscribe: () => void } } = {};

    return () => {
      window.clearTimeout(timeout);
      cleanup.subscription?.unsubscribe();
    };
  }, [normalizedSearch]);

  return { isSearching, schools };
}
