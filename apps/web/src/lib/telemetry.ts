import { useEffect, type ReactNode } from "react";
import { requestBrowser } from "~/lib/browser-api/client";
import { getLocale } from "~/paraglide/runtime";

type ProductEventAction = "clicked" | "mutated" | "shown";

interface ProductEvent {
  action: ProductEventAction;
  locale: string;
  name: string;
  path: string;
}

const MAX_BATCH_SIZE = 20;
const FLUSH_DELAY = 250;
let queue: ProductEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | undefined;

function telemetryAllowed() {
  if (typeof navigator === "undefined") return false;
  const privacyNavigator = navigator as Navigator & { globalPrivacyControl?: boolean };
  return navigator.doNotTrack !== "1" && privacyNavigator.globalPrivacyControl !== true;
}

function createEvent(action: ProductEventAction, name: string): ProductEvent | null {
  if (!telemetryAllowed() || typeof window === "undefined") return null;
  return { action, locale: getLocale(), name, path: window.location.pathname };
}

async function flushEvents() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = undefined;
  const events = queue.splice(0, MAX_BATCH_SIZE);
  if (events.length === 0) return;
  await requestBrowser("/api/events", {
    body: JSON.stringify({ events }),
    headers: { "content-type": "application/json" },
    keepalive: true,
    method: "POST",
  }).catch(() => undefined);
  if (queue.length > 0) scheduleFlush();
}

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => void flushEvents(), FLUSH_DELAY);
}

export function trackEvent(action: ProductEventAction, name: string) {
  const event = createEvent(action, name);
  if (!event) return;
  queue.push(event);
  if (queue.length >= MAX_BATCH_SIZE) void flushEvents();
  else scheduleFlush();
}

export function trackMutation(name: string) {
  trackEvent("mutated", name);
}

export function TelemetryProvider({ children }: { readonly children: ReactNode }) {
  useEffect(() => {
    const seen = new WeakSet<Element>();
    const intersectionObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting || seen.has(entry.target)) continue;
              const name = entry.target.getAttribute("data-telemetry-shown");
              if (!name) continue;
              seen.add(entry.target);
              intersectionObserver?.unobserve(entry.target);
              trackEvent("shown", name);
            }
          });

    const observeElement = (element: Element) => {
      if (seen.has(element)) return;
      if (intersectionObserver) {
        intersectionObserver.observe(element);
        return;
      }
      const name = element.getAttribute("data-telemetry-shown");
      if (!name) return;
      seen.add(element);
      trackEvent("shown", name);
    };

    const observeDocument = (root: Document) => {
      root.querySelectorAll("[data-telemetry-shown]").forEach(observeElement);
    };
    observeDocument(document);

    const mutationObserver = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches("[data-telemetry-shown]")) observeElement(node);
          node.querySelectorAll("[data-telemetry-shown]").forEach(observeElement);
        });
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    const handleClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const tracked = target?.closest<HTMLElement>("[data-telemetry-click]");
      const name = tracked?.dataset.telemetryClick;
      if (name) trackEvent("clicked", name);
    };
    const handlePageHide = () => void flushEvents();
    document.addEventListener("click", handleClick);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      document.removeEventListener("click", handleClick);
      window.removeEventListener("pagehide", handlePageHide);
      mutationObserver.disconnect();
      intersectionObserver?.disconnect();
    };
  }, []);

  return children;
}
