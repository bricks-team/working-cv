import { resolveBrowserApi } from "~/lib/browser-api/client";

export function validateAuthCallbackSearch(search: Record<string, unknown>): {
  callbackUrl?: string;
} {
  return { callbackUrl: parseLoginCallbackUrl(search.callbackUrl) };
}

export function parseLoginCallbackUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const requested = new URL(value);
    const server = new URL(resolveBrowserApi().serverUrl);
    return requested.origin === server.origin && requested.pathname === "/oauth/authorize"
      ? requested.toString()
      : undefined;
  } catch {
    return;
  }
}
