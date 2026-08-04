import type { SetStateAction } from "react";
import type { CvDocument, EncryptedDocumentEnvelope } from "~/lib/crypto/cv-document";
import type { DashboardSection } from "./dashboard-sections";

export type AccountRecoveryFailureReason = "unavailable" | "missing" | "failed";

export type DocumentUnlockState =
  | { status: "loading" }
  | {
      status: "recovery_failed";
      reason: AccountRecoveryFailureReason;
      onRetry: () => void;
    }
  | {
      status: "unlocked";
      document: CvDocument;
      documentKey: CryptoKey;
      envelope: EncryptedDocumentEnvelope;
      setDocument: (next: SetStateAction<CvDocument>) => void;
    };

export type SectionTransitionState =
  | { phase: "idle"; section: DashboardSection }
  | { phase: "transitioning"; section: DashboardSection };

export type EditorPanelState = { kind: "loading"; section: DashboardSection } | { kind: "ready" };

export function toSectionTransitionState(
  activeSection: DashboardSection,
  pendingSection: DashboardSection | null,
): SectionTransitionState {
  return pendingSection
    ? { phase: "transitioning", section: pendingSection }
    : { phase: "idle", section: activeSection };
}

export function toEditorPanelState(transition: SectionTransitionState): EditorPanelState {
  return transition.phase === "transitioning"
    ? { kind: "loading", section: transition.section }
    : { kind: "ready" };
}

export function toDocumentUnlockState({
  documentKey,
  documentState,
  envelope,
  recoveryFailureReason,
  retryUnlock,
  setDocument,
}: {
  documentKey: CryptoKey | null;
  documentState: CvDocument | null;
  envelope: EncryptedDocumentEnvelope | null;
  recoveryFailureReason: AccountRecoveryFailureReason | null;
  retryUnlock: () => void;
  setDocument: (next: SetStateAction<CvDocument>) => void;
}): DocumentUnlockState {
  if (recoveryFailureReason) {
    return {
      status: "recovery_failed",
      reason: recoveryFailureReason,
      onRetry: retryUnlock,
    };
  }
  if (documentState && documentKey && envelope) {
    return {
      status: "unlocked",
      document: documentState,
      documentKey,
      envelope,
      setDocument,
    };
  }
  return { status: "loading" };
}
