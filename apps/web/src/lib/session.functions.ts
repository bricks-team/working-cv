import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, getResponseHeaders } from "@tanstack/react-start/server";
import type { ServerSession } from "~/lib/browser-api/client";
import { requestBrowser } from "~/lib/browser-api/client";

export const getServerSession = createServerFn({ method: "GET" }).handler(async () => {
  const cookie = getRequestHeader("cookie");
  const responseHeaders = getResponseHeaders();
  responseHeaders.set("Cache-Control", "private, no-store");
  responseHeaders.set("Vary", "Cookie");
  if (!cookie) return null;

  const clientIp = getRequestHeader("cf-connecting-ip");
  const headers = new Headers();
  headers.set("cookie", cookie);
  if (clientIp) {
    headers.set("cf-connecting-ip", clientIp);
    /** Same-zone Worker subrequests derive CF-Connecting-IP from x-real-ip. */
    headers.set("x-real-ip", clientIp);
  }
  const response = await requestBrowser("/api/auth/get-session", {
    headers,
    signal: AbortSignal.timeout(12_000),
  });
  for (const updatedCookie of response.headers.getSetCookie())
    responseHeaders.append("Set-Cookie", updatedCookie);
  return (await response.json()) as ServerSession | null;
});
