import {
  appendResponseHeader,
  createServerEntry,
  getResponseHeaders,
} from "@tanstack/react-start/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ handler: (handler: () => Promise<unknown>) => handler }),
}));
vi.mock("~/lib/browser-api/client", () => ({ requestBrowser: state.request }));

import { getServerSession } from "./session.functions";

function sessionResponse(headers = new Headers(), existingCookie?: string) {
  const handle = createServerEntry({
    fetch: async () => {
      if (existingCookie) appendResponseHeader("set-cookie", existingCookie);
      const session = await getServerSession();
      return Response.json(session, { headers: new Headers([...getResponseHeaders()]) });
    },
  });
  return handle.fetch(new Request("https://www.working.cv/dashboard", { headers }), {});
}

describe("SSR session forwarding", () => {
  beforeEach(() => {
    state.request
      .mockReset()
      .mockImplementation(async () => Response.json({ user: { id: "user" } }));
  });

  it("keeps different clients in separate API rate-limit buckets across the SSR hop", async () => {
    const response = await sessionResponse(
      new Headers({
        cookie: "session=first",
        "cf-connecting-ip": "2001:db8::1",
        "x-real-ip": "198.51.100.99",
      }),
    );
    await sessionResponse(
      new Headers({ cookie: "session=second", "cf-connecting-ip": "2001:db8::2" }),
    );
    const headers = state.request.mock.calls.map(([, request]) => new Headers(request.headers));
    expect(headers.map((value) => value.get("cf-connecting-ip"))).toEqual([
      "2001:db8::1",
      "2001:db8::2",
    ]);
    expect(headers.map((value) => value.get("x-real-ip"))).toEqual(["2001:db8::1", "2001:db8::2"]);
    expect(headers.map((value) => value.get("cookie"))).toEqual([
      "session=first",
      "session=second",
    ]);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("vary")).toBe("Cookie");
  });

  it("does not promote user-supplied forwarding headers to a trusted client address", async () => {
    await sessionResponse(
      new Headers({
        cookie: "locale=en",
        "x-forwarded-for": "198.51.100.1",
        "x-real-ip": "198.51.100.2",
        authorization: "Bearer ignored",
      }),
    );
    const headers = new Headers(state.request.mock.calls[0]?.[1].headers);
    expect([...headers]).toEqual([["cookie", "locale=en"]]);
  });

  it("returns an uncached signed-out result without contacting auth when cookies are absent", async () => {
    const response = await sessionResponse(new Headers({ authorization: "Bearer ignored" }));

    expect(await response.json()).toBeNull();
    expect(state.request).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("vary")).toBe("Cookie");
  });

  it("forwards refresh and deletion cookies without merging them or trusting other upstream headers", async () => {
    const existingCookie = "theme=dark; Path=/";
    const cookies = [
      "__Secure-working-cv.session_token=signed-token; Max-Age=604800; Domain=working.cv; Path=/; HttpOnly; Secure; SameSite=Lax",
      "__Secure-working-cv.session_data=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Domain=working.cv; Path=/; HttpOnly; Secure; SameSite=Lax",
    ];
    const upstreamHeaders = new Headers({
      "cache-control": "public, max-age=3600",
      "x-upstream-only": "private-auth-metadata",
    });
    for (const cookie of cookies) upstreamHeaders.append("set-cookie", cookie);
    state.request.mockResolvedValue(
      Response.json({ user: { id: "user" } }, { headers: upstreamHeaders }),
    );

    const response = await sessionResponse(
      new Headers({ cookie: "session=existing" }),
      existingCookie,
    );

    expect(response.headers.getSetCookie()).toEqual([existingCookie, ...cookies]);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("vary")).toBe("Cookie");
    expect(response.headers.has("x-upstream-only")).toBe(false);
    expect(await response.json()).toEqual({ user: { id: "user" } });
  });
});
