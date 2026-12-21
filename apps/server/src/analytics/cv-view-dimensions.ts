import { parse } from "tldts";

export interface ViewDimensions {
  source: string;
  device: "desktop" | "tablet" | "mobile" | "other";
  browser: "Edge" | "Opera" | "Samsung Internet" | "Firefox" | "Chrome" | "Safari" | "other";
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
  let browser: ViewDimensions["browser"] = "other";
  if (/Edg(?:e|A|iOS)?\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera(?: Mini)?\//.test(ua)) browser = "Opera";
  else if (/SamsungBrowser\//.test(ua)) browser = "Samsung Internet";
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua)) browser = "Safari";
  let device: ViewDimensions["device"] = "other";
  if (/iPad|Tablet/i.test(ua)) device = "tablet";
  else if (/Mobile|iPhone|iPod|Opera Mini|Windows Phone/i.test(ua)) device = "mobile";
  else if (/Android/i.test(ua)) device = "tablet";
  else if (/Windows NT|Macintosh|X11|CrOS/i.test(ua)) device = "desktop";
  return { source: sourceDomain(referrer, origin), browser, device };
}
