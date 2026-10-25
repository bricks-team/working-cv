import { createFileRoute } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { parseInsightsSearch, type InsightsSearch } from "./-insights-range";

export const Route = createFileRoute("/_workspace/insights")({
  ssr: "data-only",
  validateSearch: (search: Record<string, unknown>): InsightsSearch => parseInsightsSearch(search),
  head: () =>
    createPageHead(m.insights_page_title(), {
      description: m.insights_description(),
      noindex: true,
      pathname: routes.insights,
    }),
});
