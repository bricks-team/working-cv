import { Box } from "@working-cv/design-system";
import { Suspense, useCallback, useState } from "react";
import { useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest from "~/__generated__/DashboardQuery.graphql";
import type { DashboardQuery as DashboardQueryType } from "~/__generated__/DashboardQuery.graphql";
import { m } from "~/paraglide/messages";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { DashboardEditor } from "./dashboard-editor";
import type { DashboardSection } from "./dashboard-sections";
import { isLanguagePreference, type LanguagePreference } from "~/lib/i18n/language-preference";

interface DashboardRootProps {
  activeSection: DashboardSection;
  avatarUrl?: string;
  handle: string;
  userId: string;
}

export function DashboardRoot({ activeSection, avatarUrl, handle, userId }: DashboardRootProps) {
  const [loadSettled, setLoadSettled] = useState(false);
  const handleLoadSettled = useCallback(() => setLoadSettled(true), []);

  return (
    <>
      {loadSettled ? null : (
        <DashboardSkeleton
          activeSection={activeSection}
          loadingLabel={m.dashboard_loading()}
          sectionsLabel={m.dashboard_sections()}
        />
      )}
      <Box
        aria-hidden={loadSettled ? undefined : true}
        className={loadSettled ? "contents" : "hidden"}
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
    </>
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
    { fetchPolicy: "network-only" },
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
