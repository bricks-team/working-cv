import { createContext, createElement, useContext, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { requestBrowser } from "~/lib/browser-api/client";

const ReferrerContext = createContext<{ current: string | null }>({ current: null });

export function CvViewReferrerProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const referrer = useRef<string | null>(null);
  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ fromLocation }) => {
        if (fromLocation) referrer.current = window.location.origin;
      }),
    [router],
  );
  return createElement(ReferrerContext, { value: referrer }, children);
}

export function referrerOrigin(value: string): string {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.origin : "";
  } catch {
    return "";
  }
}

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

function reportCvView(username: string, referrer: string) {
  return requestBrowser("/api/cv-views", {
    body: JSON.stringify({ username, referrer: referrerOrigin(referrer) }),
    headers: { "content-type": "application/json" },
    keepalive: true,
    method: "POST",
  }).catch(() => undefined);
}

/** Counts one view per mounted public profile page. */
export function useCvViewBeacon(username: string, enabled: boolean) {
  const referrer = useContext(ReferrerContext);
  const reportedUsername = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled || !countingAllowed()) return;
    let cancelled = false;
    const cleanup = whenActivated(() => {
      if (cancelled || reportedUsername.current === username) return;
      reportedUsername.current = username;
      void reportCvView(username, referrer.current ?? document.referrer);
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [enabled, username, referrer]);
}
