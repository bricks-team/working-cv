import { defaultParseSearch, defaultStringifySearch } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { resolveBrowserApi } from "~/lib/browser-api/client";
import { parseDashboardSearch } from "~/routes/dashboard/-components/dashboard-sections";
import { parseInsightsSearch } from "~/routes/-insights-range";

export function validateAuthCallbackSearch(search: Record<string, unknown>): {
  callbackUrl?: string;
} {
  return { callbackUrl: parseLoginCallbackUrl(search.callbackUrl) };
}

export function parseLoginCallbackUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  if (value.startsWith("/")) {
    const [pathname] = value.split(/[?#]/, 1);
    if (
      pathname !== routes.dashboard &&
      pathname !== routes.insights &&
      pathname !== routes.me &&
      pathname !== routes.mcp
    )
      return;
    const [query = ""] = value.slice(pathname.length).split("#", 1);
    const search: Record<string, unknown> = defaultParseSearch(query);
    return (
      pathname +
      defaultStringifySearch({
        resume: search.resume === "" ? undefined : search.resume,
        ...(pathname === routes.dashboard && parseDashboardSearch(search)),
        ...(pathname === routes.insights && parseInsightsSearch(search)),
      })
    );
  }
  try {
    const requested = new URL(value);
    const server = new URL(resolveBrowserApi().serverUrl);
    return requested.origin === server.origin && requested.pathname === "/oauth/authorize"
      ? requested.toString()
      : undefined;
  } catch {
    return;
  }
}
