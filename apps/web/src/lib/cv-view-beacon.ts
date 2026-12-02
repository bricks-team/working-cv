import { createContext, createElement, useContext, useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";
import { requestBrowser } from "~/lib/browser-api/client";
import { telemetryAllowed } from "~/lib/telemetry";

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

function reportCvView(username: string, referrer: string) {
  return requestBrowser("/api/cv-views", {
    body: JSON.stringify({ username, referrer: referrerOrigin(referrer) }),
    headers: { "content-type": "application/json" },
    keepalive: true,
    method: "POST",
  }).catch(() => undefined);
}

export function useCvViewBeacon(username: string, enabled: boolean) {
  const referrer = useContext(ReferrerContext);
  const reportedUsername = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled || !telemetryAllowed()) return;
    const report = () => {
      if (reportedUsername.current === username) return;
      reportedUsername.current = username;
      void reportCvView(username, referrer.current ?? document.referrer);
    };
    const doc = document as Document & { prerendering?: boolean };
    if (doc.prerendering) {
      doc.addEventListener("prerenderingchange", report, { once: true });
      return () => doc.removeEventListener("prerenderingchange", report);
    }
    report();
  }, [enabled, username, referrer]);
}
