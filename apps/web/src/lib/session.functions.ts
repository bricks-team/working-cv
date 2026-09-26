import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeaders } from "@tanstack/react-start/server";
import type { ServerSession } from "~/lib/browser-api/client";
import { requestBrowser } from "~/lib/browser-api/client";

export const getServerSession = createServerFn({ method: "GET" }).handler(async () => {
  const cookie = getRequestHeader("cookie");
  const clientIp = getRequestHeader("cf-connecting-ip");
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  if (clientIp) {
    headers.set("cf-connecting-ip", clientIp);
    /** Same-zone Worker subrequests derive CF-Connecting-IP from x-real-ip. */
    headers.set("x-real-ip", clientIp);
  }
  setResponseHeaders(new Headers({ "Cache-Control": "private, no-store", Vary: "Cookie" }));
  const response = await requestBrowser("/api/auth/get-session", {
    headers,
  });
  return (await response.json()) as ServerSession | null;
});
