import type { CvSectionLayout } from "@working-cv/cv-document";
import { createContext, useContext } from "react";

export interface WorkspaceIdentity {
  readonly avatarUrl?: string;
  readonly handle: string;
  readonly publicUrlEnabled: boolean;
  readonly sectionLayout?: CvSectionLayout;
}

export const WorkspaceProfileContext = createContext<WorkspaceIdentity | null>(null);

export function useWorkspaceProfile() {
  const identity = useContext(WorkspaceProfileContext);
  if (!identity) throw new Error("Workspace profile requires the workspace layout");
  return identity;
}

export const WorkspaceIdentityContext = createContext<
  ((identity: Partial<WorkspaceIdentity>) => void) | null
>(null);

export function useWorkspaceIdentity() {
  const updateIdentity = useContext(WorkspaceIdentityContext);
  if (!updateIdentity) throw new Error("Workspace updates require the workspace layout");
  return updateIdentity;
}
