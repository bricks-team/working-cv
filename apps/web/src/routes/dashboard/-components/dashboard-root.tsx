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
  resumeId?: string;
  activeSection: DashboardEditorSection;
  avatarUrl?: string;
  handle: string;
}

export function DashboardRoot(props: DashboardRootProps) {
  return (
    <Suspense fallback={<DashboardPanelSkeleton activeSection={props.activeSection} />}>
      <DashboardContent {...props} />
    </Suspense>
  );
}

function DashboardContent({ activeSection, avatarUrl, handle, resumeId }: DashboardRootProps) {
  const data = useLazyLoadQuery<DashboardQueryType>(
    DashboardQueryRequest,
    { resumeId },
    { fetchPolicy: "store-only" },
  );

  return (
    <DashboardViewer
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      resumeId={resumeId}
      viewer={data.viewer}
    />
  );
}

function DashboardViewer({
  activeSection,
  avatarUrl,
  handle,
  viewer,
  resumeId,
}: DashboardRootProps & {
  readonly viewer: DashboardContent_viewer$key | null | undefined;
}) {
  const data = useFragment(DashboardContentFragment, viewer);
  if (!data || (resumeId && !data.document)) {
    return null;
  }
  const publication = resumeId ? null : data.publicSnapshot;

  return (
    <DashboardEditor
      key={resumeId ?? ""}
      resumeId={resumeId}
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      publishedPayload={publication?.payload}
      documentPayload={data.document?.payload}
      documentRevision={data.document?.revision ?? 0}
      publishedRevision={publication?.documentRevision ?? 0}
      discoverable={Boolean(publication?.discoverable)}
      publicUrlEnabled={publication?.publicUrlEnabled ?? true}
      shareToken={resumeId ? null : (data.shareToken ?? null)}
      published={Boolean(publication)}
      preferredLocale={
        isLanguagePreference(data.preferredLocale ?? "")
          ? (data.preferredLocale as LanguagePreference)
          : "auto"
      }
    />
  );
}
