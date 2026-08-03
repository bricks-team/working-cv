export const DASHBOARD_LAYOUT_PANEL = "data-dashboard-layout-panel";
export const DASHBOARD_LAYOUT_SECTION = "data-dashboard-layout-section";
export const DASHBOARD_SKELETON_PANEL = "data-dashboard-skeleton-panel";

/** Maximum allowed height delta between a skeleton panel and its loaded counterpart. */
export const DASHBOARD_LAYOUT_PARITY_TOLERANCE_PX = 8;

export function measureElementHeight(element: HTMLElement | null | undefined) {
  if (!element) {
    return 0;
  }
  return element.getBoundingClientRect().height;
}
