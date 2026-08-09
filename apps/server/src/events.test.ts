import { describe, expect, it, vi } from "vitest";
import { createEventsHandler } from "./events";

describe("product events", () => {
  it("writes bounded anonymous events", async () => {
    const writeDataPoint = vi.fn();
    const handle = createEventsHandler({ EVENTS: { writeDataPoint } as never });
    const response = await handle(
      new Request("https://api.working.cv/api/events", {
        body: JSON.stringify({
          events: [
            {
              action: "clicked",
              locale: "ko",
              name: "dashboard.experience_timeline.preview",
              path: "/dashboard?section=positions".split("?")[0],
            },
          ],
        }),
        headers: { "content-type": "application/json" },
        method: "POST",
      }),
    );

    expect(response.status).toBe(204);
    expect(writeDataPoint).toHaveBeenCalledWith({
      blobs: ["clicked", "dashboard.experience_timeline.preview", "/dashboard", "ko"],
      doubles: [1],
      indexes: ["dashboard.experience_timeline.preview"],
    });
  });

  it.each([
    { action: "identified", locale: "ko", name: "dashboard.open", path: "/dashboard" },
    { action: "shown", locale: "ko", name: "Free text is rejected", path: "/dashboard" },
    { action: "shown", locale: "ko", name: "dashboard.open", path: "/dashboard?secret=1" },
  ])("rejects invalid or identifying event shapes", async (event) => {
    const handle = createEventsHandler({});
    const response = await handle(
      new Request("https://api.working.cv/api/events", {
        body: JSON.stringify({ events: [event] }),
        method: "POST",
      }),
    );

    expect(response.status).toBe(400);
  });

  it("works as a no-op without a local Analytics Engine binding", async () => {
    const handle = createEventsHandler({});
    const response = await handle(
      new Request("https://api.working.cv/api/events", {
        body: JSON.stringify({
          events: [{ action: "shown", locale: "en", name: "dashboard", path: "/dashboard" }],
        }),
        method: "POST",
      }),
    );

    expect(response.status).toBe(204);
  });
});
