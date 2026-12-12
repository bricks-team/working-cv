import {
  createEmptyCvDocument,
  parseCvDocumentPayload,
  type CvDocument,
} from "@working-cv/cv-document";
import { Suspense, useCallback, useState } from "react";
import { useFragment, useLazyLoadQuery } from "react-relay";
import DashboardContentFragment, {
  type DashboardContent_viewer$data,
  type DashboardContent_viewer$key,
} from "~/__generated__/DashboardContent_viewer.graphql";
import DashboardQueryRequest, { type DashboardQuery } from "~/__generated__/DashboardQuery.graphql";
import { DashboardPanelSkeleton } from "./dashboard-skeleton";
import { PublicationSourceSetting } from "./publication-source-setting";
import { DashboardEditor } from "./dashboard-editor";
import { useEditorStatus } from "./editor-changes";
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
      <DashboardContent key={props.resumeId ?? ""} {...props} />
    </Suspense>
  );
}

function loadDocument(source: DashboardContent_viewer$data["document"]) {
  const revision = source?.revision ?? 0;
  return {
    document: source
      ? parseCvDocumentPayload(source.payload, source.version)
      : createEmptyCvDocument(),
    revision,
    sourceRevision: revision,
  };
}

function DashboardContent({ activeSection, avatarUrl, handle, resumeId }: DashboardRootProps) {
  const { viewer } = useLazyLoadQuery<DashboardQuery>(
    DashboardQueryRequest,
    { resumeId },
    { fetchPolicy: "store-or-network" },
  );

  const data = useFragment<DashboardContent_viewer$key>(DashboardContentFragment, viewer);
  const status = useEditorStatus();
  const [snapshot, setSnapshot] = useState(() => loadDocument(data?.document));
  const setDocument = useCallback((document: CvDocument, revision: number) => {
    setSnapshot((current) => ({ ...current, document, revision }));
  }, []);
  if (!data || (resumeId && !data.document)) {
    return null;
  }
  const newer = (data.document?.revision ?? 0) > snapshot.revision;
  if (newer && status === "clean") setSnapshot(loadDocument(data.document));
  const publication = (resumeId ?? null) === data.publicationResumeId ? data.publicSnapshot : null;
  const locale = data.preferredLocale ?? "auto";

  return (
    <DashboardEditor
      key={snapshot.sourceRevision}
      resumeId={resumeId}
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      publishedPayload={publication?.payload}
      document={snapshot.document}
      documentRevision={snapshot.revision}
      documentConflict={newer && status === "dirty"}
      setDocument={setDocument}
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
