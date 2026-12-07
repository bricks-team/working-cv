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
  let browser = "other";
  if (/Edg(?:e|A|iOS)?\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera\//.test(ua)) browser = "Opera";
  else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Internet";
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua)) browser = "Safari";
  let device = "other";
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) device = "tablet";
  else if (/Mobile|iPhone|iPod/i.test(ua)) device = "mobile";
  else if (/Windows NT|Macintosh|X11|CrOS/i.test(ua)) device = "desktop";
  return { source: sourceDomain(referrer, origin), browser, device };
}
