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

export function useCvViewBeacon(
  value: string,
  enabled: boolean,
  field: "username" | "shareToken" = "username",
) {
  const referrer = useContext(ReferrerContext);
  const reportedTarget = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled || !telemetryAllowed()) return;
    const report = () => {
      const target = `${field}:${value}`;
      if (reportedTarget.current === target) return;
      reportedTarget.current = target;
      void requestBrowser("/api/cv-views", {
        body: JSON.stringify({
          [field]: value,
          referrer: referrerOrigin(referrer.current ?? document.referrer),
        }),
        headers: { "content-type": "application/json" },
        keepalive: true,
        method: "POST",
      }).catch(() => undefined);
    };
    const doc = document as Document & { prerendering?: boolean };
    if (doc.prerendering) {
      doc.addEventListener("prerenderingchange", report, { once: true });
      return () => doc.removeEventListener("prerenderingchange", report);
    }
    report();
  }, [enabled, field, value, referrer]);
}
