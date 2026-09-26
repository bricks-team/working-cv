import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { DashboardEditorSection } from "../-components/dashboard-sections";

export function useDashboardSectionTransition(activeSection: DashboardEditorSection) {
  const navigate = useNavigate();
  const [displayedSection, setDisplayedSection] = useState(activeSection);

  useEffect(() => setDisplayedSection(activeSection), [activeSection]);

  const handleSectionChange = useCallback(
    (section: DashboardEditorSection) => {
      if (section === displayedSection) return;
      void navigate({ search: { section }, to: "/dashboard" });
    },
    [displayedSection, navigate],
  );

  return { displayedSection, handleSectionChange };
}
