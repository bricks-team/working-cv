import { useEffect } from "react";
import { requestBrowser } from "~/lib/browser-api/client";

/**
 * A prerendered document runs scripts before the user sees it, so the beacon
 * waits for activation to avoid counting a page that was never displayed.
 */
function whenActivated(run: () => void) {
  const doc = document as Document & { prerendering?: boolean };
  if (!doc.prerendering) {
    run();
    return () => {};
  }
  doc.addEventListener("prerenderingchange", run, { once: true });
  return () => doc.removeEventListener("prerenderingchange", run);
}

function countingAllowed() {
  if (typeof navigator === "undefined") return false;
  const privacyNavigator = navigator as Navigator & { globalPrivacyControl?: boolean };
  return navigator.doNotTrack !== "1" && privacyNavigator.globalPrivacyControl !== true;
}

export function reportCvView(username: string) {
  return requestBrowser("/api/cv-views", {
    body: JSON.stringify({ username }),
    headers: { "content-type": "application/json" },
    keepalive: true,
    method: "POST",
  }).catch(() => undefined);
}

/** Counts one view per mounted public profile page. */
export function useCvViewBeacon(username: string, enabled: boolean) {
  useEffect(() => {
    if (!enabled || !countingAllowed()) return;
    let cancelled = false;
    const cleanup = whenActivated(() => {
      if (!cancelled) void reportCvView(username);
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [enabled, username]);
}
