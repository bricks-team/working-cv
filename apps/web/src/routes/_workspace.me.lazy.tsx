import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { createPublicCvDocument, parseCvDocumentPayload } from "@working-cv/cv-document";
import { EmptyState, Button } from "@working-cv/design-system";
import { useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest, { type DashboardQuery } from "~/__generated__/DashboardQuery.graphql";
import { CvView } from "~/components/cv-view";
import { routes } from "~/constants/routes";
import { toCvViewData } from "~/lib/public-cv";
import { m } from "~/paraglide/messages";
import { useWorkspaceProfile } from "./dashboard/-hooks/use-workspace-identity";

export const Route = createLazyFileRoute("/_workspace/me")({
  component: MyCv,
});

function MyCv() {
  const { resume } = Route.useSearch();
  const { avatarUrl, handle } = useWorkspaceProfile();
  const { viewer } = useLazyLoadQuery<DashboardQuery>(
    DashboardQueryRequest,
    { resumeId: resume },
    { fetchPolicy: "store-only" },
  );
  const document = viewer?.document;
  if (!document)
    return (
      <EmptyState
        title={m.dashboard_my_cv_empty()}
        action={
          <Button render={<Link to={routes.dashboard} />}>{m.dashboard_edit_profile()}</Button>
        }
      />
    );

  return (
    <CvView
      {...toCvViewData(
        createPublicCvDocument(parseCvDocumentPayload(document.payload, document.version)),
      )}
      avatarUrl={avatarUrl}
      layout="workspace"
      privateImages
      username={handle}
    />
  );
}
