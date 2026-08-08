import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import type { DashboardSection } from "../-components/dashboard-sections";

export function useDashboardSectionTransition(activeSection: DashboardSection) {
  const navigate = useNavigate();

  const handleSectionChange = useCallback(
    (section: DashboardSection) => {
      if (section === activeSection) return;
      void navigate({ search: { section }, to: "/dashboard" }).catch(() => undefined);
    },
    [activeSection, navigate],
  );

  return { handleSectionChange };
}
