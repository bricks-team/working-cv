import { describe, expect, it, vi } from "vitest";
import worker from "./worker";

describe("web worker", () => {
  it("serves the SPA shell without redirecting nested client routes", async () => {
    const fetch = vi.fn(async (request: Request) => {
      const { pathname } = new URL(request.url);
      if (pathname === "/") {
        return new Response("SPA shell", { headers: { "content-type": "text/html" } });
      }
      if (pathname === "/index.html") {
        return new Response(null, { headers: { location: "/" }, status: 307 });
      }
      return new Response("Not Found", { status: 404 });
    });

    const request = new Request("https://www.working.cv/dashboard") as Parameters<
      typeof worker.fetch
    >[0];
    const response = await worker.fetch(request, {
      ASSETS: { fetch } as unknown as Fetcher,
    });

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe("SPA shell");
  });
});
