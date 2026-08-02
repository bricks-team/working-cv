import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BrowserApiError,
  getSession,
  requestBrowser,
  requestGraphQL,
  resolveBrowserApi,
} from "../client";

describe("browser API client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves the configured server URL", () => {
    expect(resolveBrowserApi({ VITE_SERVER_URL: "https://api.example.com/" })).toEqual({
      serverUrl: "https://api.example.com/",
    });
  });

  it("uses the public API when a production build has no URL override", () => {
    expect(resolveBrowserApi({ DEV: false })).toEqual({
      serverUrl: "https://api.working.cv",
    });
  });

  it("includes credentials for browser requests", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok"));

    await requestBrowser("/health", { method: "GET" });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8787/health",
      expect.objectContaining({ credentials: "include", method: "GET" }),
    );
  });

  it("requests a session as JSON", async () => {
    const session = { user: { id: "user-1", username: "haklee" } };
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(session));

    await expect(getSession()).resolves.toEqual(session);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8787/api/auth/get-session",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("sends a JSON GraphQL request", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ data: { viewer: { id: "user-1" } } }));

    await expect(requestGraphQL("query Viewer { viewer { id } }", {})).resolves.toEqual({
      data: { viewer: { id: "user-1" } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8787/api/graphql",
      expect.objectContaining({
        body: JSON.stringify({ query: "query Viewer { viewer { id } }", variables: {} }),
        credentials: "include",
        headers: { "content-type": "application/json" },
        method: "POST",
      }),
    );
  });

  it("normalizes failed responses with status and bounded body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("upstream failure", { status: 502 }),
    );

    await expect(requestBrowser("/health")).rejects.toEqual(
      expect.objectContaining<Partial<BrowserApiError>>({
        message: "upstream failure",
        status: 502,
      }),
    );
  });
});
