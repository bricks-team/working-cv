import { Box } from "@working-cv/design-system";
import { Suspense, useCallback, useState } from "react";
import { useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest from "~/__generated__/DashboardQuery.graphql";
import type { DashboardQuery as DashboardQueryType } from "~/__generated__/DashboardQuery.graphql";
import { m } from "~/paraglide/messages";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { EncryptedDashboardEditor } from "./encrypted-dashboard-editor";
import type { DashboardSection } from "./dashboard-sections";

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
    { fetchPolicy: "store-and-network" },
  );

  if (!data.viewer) {
    return null;
  }

  return (
    <EncryptedDashboardEditor
      activeSection={activeSection}
      avatarUrl={avatarUrl}
      handle={handle}
      encryptedDocument={data.viewer.encryptedDocument}
      accountRecoveryAvailable={Boolean(data.viewer.accountRecovery?.available)}
      accountRecoveryEnabled={Boolean(data.viewer.accountRecovery?.enabled)}
      discoverable={Boolean(data.viewer.publicSnapshot?.discoverable)}
      onLoadSettled={onLoadSettled}
      published={Boolean(data.viewer.publicSnapshot)}
      publicSnapshotPayload={data.viewer.publicSnapshot?.payload}
      showLoadingFallback={false}
      userId={userId}
    />
  );
}
