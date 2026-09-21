import { parse } from "tldts";

export interface ViewDimensions {
  source: string;
  device: string;
  browser: string;
}

export function sourceDomain(value: unknown, origin: string | null): string {
  if (typeof value !== "string" || value.length > 300) return "direct";
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol)) return "direct";
    if (url.origin === origin) return "internal";
    const domain = parse(url.hostname, { allowPrivateDomains: false });
    return domain.isIcann && domain.domain ? domain.domain : "other";
  } catch {
    return "direct";
  }
}

export function viewDimensions(
  userAgent: string,
  referrer: unknown,
  origin: string | null,
): ViewDimensions {
  const ua = userAgent.slice(0, 1024);
  const browser = /Edg(?:e|A|iOS)?\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera\//.test(ua)
      ? "Opera"
      : /SamsungBrowser\//.test(ua)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS\//.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS\//.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : "other";
  const device = /iPad|Tablet|Android(?!.*Mobile)/i.test(ua)
    ? "tablet"
    : /Mobile|iPhone|iPod/i.test(ua)
      ? "mobile"
      : /Windows NT|Macintosh|X11|CrOS/i.test(ua)
        ? "desktop"
        : "other";
  return { source: sourceDomain(referrer, origin), browser, device };
}
