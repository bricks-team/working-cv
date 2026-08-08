import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import type { DashboardSection } from "../-components/dashboard-sections";

export function useDashboardSectionTransition(activeSection: DashboardSection) {
  const navigate = useNavigate();
  const [displayedSection, setDisplayedSection] = useState(activeSection);

  useEffect(() => setDisplayedSection(activeSection), [activeSection]);

  const handleSectionChange = useCallback(
    (section: DashboardSection) => {
      if (section === displayedSection) return;
      setDisplayedSection(section);
      void navigate({ search: { section }, to: "/dashboard" }).catch(() => {
        setDisplayedSection(activeSection);
      });
    },
    [activeSection, displayedSection, navigate],
  );

  return { displayedSection, handleSectionChange };
}
