import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BrowserApiError,
  getSession,
  removeAvatar,
  requestBrowser,
  resolveBrowserApi,
  uploadAvatar,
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
      "http://localhost:8787/health",
      expect.objectContaining({ credentials: "include", method: "GET" }),
    );
  });

  it("uses the URL from Request objects", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("ok"));

    await requestBrowser(new Request("https://api.example.com/health"));

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/health",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("requests a session as JSON", async () => {
    const session = { user: { id: "user-1", username: "haklee" } };
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(session));

    await expect(getSession()).resolves.toEqual(session);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8787/api/auth/get-session",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("uploads and removes avatars through authenticated browser requests", async () => {
    const file = new File(["image"], "avatar.png", { type: "image/png" });
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(Response.json({ url: "https://api.test/avatar.png" }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(uploadAvatar(file)).resolves.toBe("https://api.test/avatar.png");
    await removeAvatar();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "http://localhost:8787/api/avatar",
      expect.objectContaining({
        body: file,
        credentials: "include",
        headers: { "content-type": "image/png" },
        method: "PUT",
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "http://localhost:8787/api/avatar",
      expect.objectContaining({ credentials: "include", method: "DELETE" }),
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
