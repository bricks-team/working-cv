import { Box, cn } from "@working-cv/design-system";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useFragment, useLazyLoadQuery } from "react-relay";
import DashboardContentFragment from "~/__generated__/DashboardContent_viewer.graphql";
import type { DashboardContent_viewer$key } from "~/__generated__/DashboardContent_viewer.graphql";
import DashboardQueryRequest from "~/__generated__/DashboardQuery.graphql";
import type { DashboardQuery as DashboardQueryType } from "~/__generated__/DashboardQuery.graphql";
import { DashboardPanelSkeleton } from "./dashboard-skeleton";
import { DashboardEditor } from "./dashboard-editor";
import type { DashboardEditorSection } from "./dashboard-sections";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";
import styles from "./dashboard-root.module.css";

interface DashboardRootProps {
  activeSection: DashboardEditorSection;
  avatarUrl?: string;
  handle: string;
}

const crossfadeDurationMs = 100;
const instantPaintMs = 50;

export function DashboardRoot({ activeSection, avatarUrl, handle }: DashboardRootProps) {
  const [loadSettled, setLoadSettled] = useState(false);
  const [skeletonMounted, setSkeletonMounted] = useState(true);
  const mountedAt = useRef(0);
  if (mountedAt.current === 0) {
    mountedAt.current = performance.now();
  }
  const handleLoadSettled = useCallback(() => {
    setLoadSettled(true);
    if (
      performance.now() - mountedAt.current < instantPaintMs ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setSkeletonMounted(false);
    }
  }, []);
  useEffect(() => {
    if (!loadSettled || !skeletonMounted) return;
    const timeoutId = window.setTimeout(() => setSkeletonMounted(false), crossfadeDurationMs);
    return () => window.clearTimeout(timeoutId);
  }, [loadSettled, skeletonMounted]);

  return (
    <Box className={styles.root}>
      {skeletonMounted ? (
        <Box
          aria-hidden={loadSettled || undefined}
          className={styles.skeleton}
          data-dashboard-skeleton-layer=""
          data-state={loadSettled ? "leaving" : "visible"}
          onAnimationEnd={(event) => {
            if (loadSettled && event.target === event.currentTarget) setSkeletonMounted(false);
          }}
        >
          <DashboardPanelSkeleton
            activeSection={activeSection}
            username={handle}
            avatarUrl={avatarUrl}
          />
        </Box>
      ) : null}
      <Box
        aria-hidden={loadSettled ? undefined : true}
        className={cn(styles.content, !loadSettled && "hidden")}
      >
        <Suspense fallback={null}>
          <DashboardContent
            activeSection={activeSection}
            avatarUrl={avatarUrl}
            handle={handle}
            onLoadSettled={handleLoadSettled}
          />
        </Suspense>
      </Box>
    </Box>
  );
}

function DashboardContent({
  activeSection,
  avatarUrl,
  handle,
  onLoadSettled,
}: DashboardRootProps & { readonly onLoadSettled: () => void }) {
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
      onLoadSettled={onLoadSettled}
      viewer={data.viewer}
    />
  );
}

function DashboardViewer({
  activeSection,
  avatarUrl,
  handle,
  onLoadSettled,
  viewer,
}: DashboardRootProps & {
  readonly onLoadSettled: () => void;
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
      onLoadSettled={onLoadSettled}
      published={Boolean(data.publicSnapshot)}
      preferredLocale={
        isLanguagePreference(data.preferredLocale ?? "")
          ? (data.preferredLocale as LanguagePreference)
          : "auto"
      }
    />
  );
}
