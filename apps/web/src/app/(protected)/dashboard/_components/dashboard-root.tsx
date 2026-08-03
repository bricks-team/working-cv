"use client";

import { Suspense } from "react";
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
  return (
    <Suspense
      fallback={
        <DashboardSkeleton
          activeSection={activeSection}
          loadingLabel={m.dashboard_loading()}
          sectionsLabel={m.dashboard_sections()}
        />
      }
    >
      <DashboardContent
        activeSection={activeSection}
        avatarUrl={avatarUrl}
        handle={handle}
        userId={userId}
      />
    </Suspense>
  );
}

function DashboardContent({ activeSection, avatarUrl, handle, userId }: DashboardRootProps) {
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
      published={Boolean(data.viewer.publicSnapshot)}
      userId={userId}
    />
  );
}
