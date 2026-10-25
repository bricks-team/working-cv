import { createLazyFileRoute } from "@tanstack/react-router";
import { WorkspaceLayout } from "./-components/workspace-layout";

export const Route = createLazyFileRoute("/_workspace")({
  component: WorkspaceLayout,
});
