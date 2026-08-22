import { Box, cn } from "@working-cv/design-system";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest from "~/__generated__/DashboardQuery.graphql";
import type { DashboardQuery as DashboardQueryType } from "~/__generated__/DashboardQuery.graphql";
import { m } from "~/paraglide/messages";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { readDashboardSkeletonShape, skeletonListItemCount } from "./dashboard-skeleton-shape";
import { DashboardEditor } from "./dashboard-editor";
import type { DashboardEditorSection } from "./dashboard-sections";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";
import styles from "./dashboard-root.module.css";

interface DashboardRootProps {
  activeSection: DashboardEditorSection;
  avatarUrl?: string;
  handle: string;
  userId: string;
}

const crossfadeDurationMs = 100;
/** Below this the editor was served from cache, so a crossfade would only add noise. */
const instantPaintMs = 50;

export function DashboardRoot({ activeSection, avatarUrl, handle, userId }: DashboardRootProps) {
  const [loadSettled, setLoadSettled] = useState(false);
  const [skeletonShape] = useState(readDashboardSkeletonShape);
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
          onAnimationEnd={() => setSkeletonMounted(false)}
        >
          <DashboardSkeleton
            activeSection={activeSection}
            handle={handle}
            linkCount={skeletonShape?.linkCount ?? 0}
            listItemCount={skeletonListItemCount(activeSection, skeletonShape, 3)}
            loadingLabel={m.dashboard_loading()}
            preferredLocale={skeletonShape?.preferredLocale ?? "auto"}
            published={(skeletonShape?.visibility ?? "private") !== "private"}
            sectionsLabel={m.dashboard_sections()}
            visibility={skeletonShape?.visibility ?? "private"}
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
            userId={userId}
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
  userId,
}: DashboardRootProps & { readonly onLoadSettled: () => void }) {
  const data = useLazyLoadQuery<DashboardQueryType>(
    DashboardQueryRequest,
    {},
    // Cached data paints immediately when returning from another dashboard
    // route, and the background refetch keeps the editor authoritative.
    { fetchPolicy: "store-and-network" },
  );

  if (!data.viewer) {
    return null;
  }

  return (
    <DashboardEditor
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      documentPayload={data.viewer.document?.payload}
      discoverable={Boolean(data.viewer.publicSnapshot?.discoverable)}
      publicUrlEnabled={data.viewer.publicSnapshot?.publicUrlEnabled ?? true}
      shareToken={data.viewer.shareToken ?? null}
      onLoadSettled={onLoadSettled}
      published={Boolean(data.viewer.publicSnapshot)}
      preferredLocale={
        isLanguagePreference(data.viewer.preferredLocale ?? "")
          ? (data.viewer.preferredLocale as LanguagePreference)
          : "auto"
      }
      userId={userId}
    />
  );
}
