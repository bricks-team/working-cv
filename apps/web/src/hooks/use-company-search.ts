import { useEffect, useState } from "react";
import { fetchQuery } from "react-relay";
import CompanySearchQuery from "~/__generated__/useCompanySearchQuery.graphql";
import type { useCompanySearchQuery as CompanySearchQueryType } from "~/__generated__/useCompanySearchQuery.graphql";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { getLocale } from "~/paraglide/runtime";

export interface CompanySearchResult {
  readonly englishName: string;
  readonly id: string;
  readonly localName: string;
  readonly logoUrl?: string | null;
  readonly name: string;
  readonly websiteUrl: string;
}

export function useCompanySearch(search: string) {
  const [companies, setCompanies] = useState<readonly CompanySearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const normalizedSearch = search.normalize("NFKC").trim().replace(/\s+/g, " ");

  useEffect(() => {
    if (normalizedSearch.length < 2) {
      setCompanies([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeout = window.setTimeout(() => {
      const subscription = fetchQuery<CompanySearchQueryType>(
        getCurrentEnvironment(),
        CompanySearchQuery,
        { limit: 8, locale: getLocale(), search: normalizedSearch },
        { fetchPolicy: "network-only" },
      ).subscribe({
        complete: () => setIsSearching(false),
        error: () => {
          setCompanies([]);
          setIsSearching(false);
        },
        next: (data) => setCompanies(data.companies),
      });
      cleanup.subscription = subscription;
    }, 200);
    const cleanup: { subscription?: { unsubscribe: () => void } } = {};

    return () => {
      window.clearTimeout(timeout);
      cleanup.subscription?.unsubscribe();
    };
  }, [normalizedSearch]);

  return { companies, isSearching };
}
