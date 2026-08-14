import { useEffect, useState } from "react";
import { fetchQuery } from "react-relay";
import CompanySearchQuery from "~/__generated__/useCompanySearchQuery.graphql";
import type { useCompanySearchQuery as CompanySearchQueryType } from "~/__generated__/useCompanySearchQuery.graphql";
import { getCurrentEnvironment } from "~/lib/relay/environment";
import { getLocale } from "~/paraglide/runtime";
import { DirectorySearchCache, normalizeDirectorySearch } from "./directory-search-cache";

export interface CompanySearchResult {
  readonly englishName: string;
  readonly id: string;
  readonly localName: string;
  readonly logoUrl?: string | null;
  readonly name: string;
  readonly websiteUrl: string;
}

const companySearchCache = new DirectorySearchCache<CompanySearchResult>();

export function useCompanySearch(search: string) {
  const [companies, setCompanies] = useState<readonly CompanySearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const normalizedSearch = normalizeDirectorySearch(search);

  useEffect(() => {
    if (normalizedSearch.length < 2) {
      setCompanies([]);
      setIsSearching(false);
      return;
    }

    const locale = getLocale();
    const cachedCompanies = companySearchCache.get(locale, normalizedSearch);
    if (cachedCompanies) {
      setCompanies(cachedCompanies);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timeout = window.setTimeout(() => {
      const subscription = fetchQuery<CompanySearchQueryType>(
        getCurrentEnvironment(),
        CompanySearchQuery,
        { limit: 8, locale, search: normalizedSearch },
        { fetchPolicy: "network-only" },
      ).subscribe({
        complete: () => setIsSearching(false),
        error: () => {
          setCompanies([]);
          setIsSearching(false);
        },
        next: (data) => {
          companySearchCache.set(locale, normalizedSearch, data.companies);
          setCompanies(data.companies);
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

  return { companies, isSearching };
}
