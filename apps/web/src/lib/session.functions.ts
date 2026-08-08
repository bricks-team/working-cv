import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader, setResponseHeaders } from "@tanstack/react-start/server";
import type { ServerSession } from "~/lib/browser-api/client";
import { requestBrowser } from "~/lib/browser-api/client";

export const getServerSession = createServerFn({ method: "GET" }).handler(async () => {
  const cookie = getRequestHeader("cookie");
  setResponseHeaders(new Headers({ "Cache-Control": "private, no-store", Vary: "Cookie" }));
  const response = await requestBrowser("/api/auth/get-session", {
    headers: cookie ? { cookie } : undefined,
  });
  return (await response.json()) as ServerSession | null;
});
