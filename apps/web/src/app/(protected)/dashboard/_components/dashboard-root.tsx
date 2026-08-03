"use client";

import { useLazyLoadQuery } from "react-relay";
import DashboardQueryRequest from "~/__generated__/DashboardQuery.graphql";
import type { DashboardQuery as DashboardQueryType } from "~/__generated__/DashboardQuery.graphql";
import { EncryptedDashboardEditor } from "./encrypted-dashboard-editor";
import type { DashboardSection } from "./dashboard-sections";

interface DashboardRootProps {
  activeSection: DashboardSection;
  avatarUrl?: string;
  handle: string;
  userId: string;
}

export function DashboardRoot({ activeSection, avatarUrl, handle, userId }: DashboardRootProps) {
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
      accountRecoveryEnabled={Boolean(data.viewer.accountRecovery?.enabled)}
      published={Boolean(data.viewer.publicSnapshot)}
      userId={userId}
    />
  );
}
