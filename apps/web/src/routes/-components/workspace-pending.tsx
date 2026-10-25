import { useRouterState } from "@tanstack/react-router";
import { routes } from "~/constants/routes";
import { m } from "~/paraglide/messages";
import { LayoutSkeleton } from "~/components/layout-skeleton";
import { McpPanel } from "./mcp-panel";
import { DashboardSkeleton } from "../dashboard/-components/dashboard-skeleton";

export function WorkspacePending() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <DashboardSkeleton
      loadingLabel={m.dashboard_loading()}
      sectionsLabel={m.dashboard_sections()}
      panel={
        pathname === routes.mcp ? (
          <LayoutSkeleton>
            <McpPanel />
          </LayoutSkeleton>
        ) : undefined
      }
    />
  );
}
