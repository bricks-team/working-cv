import { McpPanel } from "./-components/mcp-panel";
import { createFileRoute } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { createPageHead } from "~/lib/page-metadata";
import { m } from "~/paraglide/messages";
import { LayoutSkeleton } from "~/components/layout-skeleton";

export const Route = createFileRoute("/_workspace/mcp")({
  ssr: "data-only",
  component: McpRoute,
  pendingComponent: () => (
    <LayoutSkeleton>
      <McpPanel />
    </LayoutSkeleton>
  ),
  head: () =>
    createPageHead(m.page_title_mcp(), {
      description: m.mcp_description(),
      noindex: true,
      pathname: routes.mcp,
    }),
});

function McpRoute() {
  return <McpPanel />;
}
