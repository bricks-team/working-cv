import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  toEditorPanelState,
  toSectionTransitionState,
  type EditorPanelState,
  type SectionTransitionState,
} from "../_components/dashboard-editor-state";
import type { DashboardSection } from "../_components/dashboard-sections";

const SECTION_TRANSITION_MIN_MS = 180;

export function useDashboardSectionTransition(activeSection: DashboardSection) {
  const [pendingSection, setPendingSection] = useState<DashboardSection | null>(null);
  const navigate = useNavigate();

  const handleSectionChange = useCallback(
    (section: DashboardSection) => {
      if (section === activeSection) return;
      setPendingSection(section);
      void navigate({ search: { section }, to: "/dashboard" }).catch(() => {
        setPendingSection(null);
      });
    },
    [activeSection, navigate],
  );

  useEffect(() => {
    if (!pendingSection || pendingSection !== activeSection) return;
    const timeout = window.setTimeout(() => setPendingSection(null), SECTION_TRANSITION_MIN_MS);
    return () => window.clearTimeout(timeout);
  }, [activeSection, pendingSection]);

  const transition = useMemo(
    () => toSectionTransitionState(activeSection, pendingSection),
    [activeSection, pendingSection],
  );
  const panelState = useMemo(() => toEditorPanelState(transition), [transition]);

  return {
    handleSectionChange,
    panelState,
    transition,
  };
}

export type { EditorPanelState, SectionTransitionState };
