import { Suspense } from "react";
import { useFragment, useLazyLoadQuery } from "react-relay";
import DashboardContentFragment from "~/__generated__/DashboardContent_viewer.graphql";
import type { DashboardContent_viewer$key } from "~/__generated__/DashboardContent_viewer.graphql";
import DashboardQueryRequest from "~/__generated__/DashboardQuery.graphql";
import type { DashboardQuery as DashboardQueryType } from "~/__generated__/DashboardQuery.graphql";
import { DashboardPanelSkeleton } from "./dashboard-skeleton";
import { DashboardEditor } from "./dashboard-editor";
import type { DashboardEditorSection } from "./dashboard-sections";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";

interface DashboardRootProps {
  activeSection: DashboardEditorSection;
  avatarUrl?: string;
  handle: string;
}

export function DashboardRoot(props: DashboardRootProps) {
  return (
    <Suspense
      fallback={
        <DashboardPanelSkeleton
          activeSection={props.activeSection}
          username={props.handle}
          avatarUrl={props.avatarUrl}
        />
      }
    >
      <DashboardContent {...props} />
    </Suspense>
  );
}

function DashboardContent({ activeSection, avatarUrl, handle }: DashboardRootProps) {
  const data = useLazyLoadQuery<DashboardQueryType>(
    DashboardQueryRequest,
    {},
    { fetchPolicy: "store-and-network" },
  );

  return (
    <DashboardViewer
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      viewer={data.viewer}
    />
  );
}

function DashboardViewer({
  activeSection,
  avatarUrl,
  handle,
  viewer,
}: DashboardRootProps & {
  readonly viewer: DashboardContent_viewer$key | null | undefined;
}) {
  const data = useFragment(DashboardContentFragment, viewer);
  if (!data) {
    return null;
  }

  return (
    <DashboardEditor
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      publishedPayload={data.publicSnapshot?.payload}
      documentPayload={data.document?.payload}
      documentRevision={data.document?.revision ?? 0}
      publishedRevision={data.publicSnapshot?.documentRevision ?? 0}
      discoverable={Boolean(data.publicSnapshot?.discoverable)}
      publicUrlEnabled={data.publicSnapshot?.publicUrlEnabled ?? true}
      shareToken={data.shareToken ?? null}
      published={Boolean(data.publicSnapshot)}
      preferredLocale={
        isLanguagePreference(data.preferredLocale ?? "")
          ? (data.preferredLocale as LanguagePreference)
          : "auto"
      }
    />
  );
}
