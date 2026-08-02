"use client";

import type { ReactNode } from "react";
import { useMemo } from "react";
import { RelayEnvironmentProvider } from "react-relay";
import { getCurrentEnvironment } from "~/lib/relay/environment";

export function RelayProvider({ children }: { children: ReactNode }) {
  const environment = useMemo(() => getCurrentEnvironment(), []);
  return <RelayEnvironmentProvider environment={environment}>{children}</RelayEnvironmentProvider>;
}
