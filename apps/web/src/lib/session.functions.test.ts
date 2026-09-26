import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  incoming: new Headers(),
  request: vi.fn(),
  responseHeaders: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ handler: (handler: () => Promise<unknown>) => handler }),
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequestHeader: (name: string) => state.incoming.get(name) ?? undefined,
  setResponseHeaders: state.responseHeaders,
}));
vi.mock("~/lib/browser-api/client", () => ({ requestBrowser: state.request }));

import { getServerSession } from "./session.functions";

describe("SSR session forwarding", () => {
  beforeEach(() => {
    state.incoming = new Headers();
    state.request
      .mockReset()
      .mockImplementation(async () => Response.json({ user: { id: "user" } }));
    state.responseHeaders.mockReset();
  });

  it("keeps different clients in separate API rate-limit buckets across the SSR hop", async () => {
    state.incoming = new Headers({
      cookie: "session=first",
      "cf-connecting-ip": "2001:db8::1",
      "x-real-ip": "198.51.100.99",
    });
    await getServerSession();
    state.incoming = new Headers({ cookie: "session=second", "cf-connecting-ip": "2001:db8::2" });
    await getServerSession();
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
    const responseHeaders = state.responseHeaders.mock.calls[0]?.[0] as Headers;
    expect(responseHeaders.get("cache-control")).toBe("private, no-store");
    expect(responseHeaders.get("vary")).toBe("Cookie");
  });

  it("does not promote user-supplied forwarding headers to a trusted client address", async () => {
    state.incoming = new Headers({
      "x-forwarded-for": "198.51.100.1",
      "x-real-ip": "198.51.100.2",
      authorization: "Bearer ignored",
    });
    await getServerSession();
    const headers = new Headers(state.request.mock.calls[0]?.[1].headers);
    expect([...headers]).toEqual([]);
  });
});
