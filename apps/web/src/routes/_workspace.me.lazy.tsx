import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { createPublicCvDocument } from "@working-cv/cv-document";
import { EmptyState, Button } from "@working-cv/design-system";
import { CvView } from "~/components/cv-view";
import { routes } from "~/constants/routes";
import { toCvViewData } from "~/lib/public-cv";
import { m } from "~/paraglide/messages";
import { useWorkspaceProfile } from "./dashboard/-hooks/use-workspace-identity";

export const Route = createLazyFileRoute("/_workspace/me")({
  component: MyCv,
});

function MyCv() {
  const { avatarUrl, handle, previewDocument } = useWorkspaceProfile();
  if (!previewDocument)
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
      {...toCvViewData(createPublicCvDocument(previewDocument))}
      avatarUrl={avatarUrl}
      layout="workspace"
      privateImages
      username={handle}
    />
  );
}
