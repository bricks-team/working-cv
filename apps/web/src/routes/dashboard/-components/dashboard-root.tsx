import { Suspense } from "react";
import { useFragment, useLazyLoadQuery } from "react-relay";
import DashboardContentFragment, {
  type DashboardContent_viewer$key,
} from "~/__generated__/DashboardContent_viewer.graphql";
import DashboardQueryRequest, { type DashboardQuery } from "~/__generated__/DashboardQuery.graphql";
import { DashboardPanelSkeleton } from "./dashboard-skeleton";
import { PublicationSourceSetting } from "./publication-source-setting";
import { DashboardEditor } from "./dashboard-editor";
import type { DashboardEditorSection } from "./dashboard-sections";
import { isLanguagePreference } from "~/lib/i18n/language-preference";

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
  const { viewer } = useLazyLoadQuery<DashboardQuery>(
    DashboardQueryRequest,
    { resumeId },
    { fetchPolicy: "store-or-network" },
  );

  const data = useFragment<DashboardContent_viewer$key>(DashboardContentFragment, viewer);
  if (!data || (resumeId && !data.document)) {
    return null;
  }
  const publication = (resumeId ?? null) === data.publicationResumeId ? data.publicSnapshot : null;
  const locale = data.preferredLocale ?? "auto";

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
      shareToken={publication ? (data.shareToken ?? null) : null}
      publicationSource={
        <PublicationSourceSetting viewer={data} username={handle} avatarUrl={avatarUrl} />
      }
      published={Boolean(publication)}
      preferredLocale={isLanguagePreference(locale) ? locale : "auto"}
    />
  );
}
