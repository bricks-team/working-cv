import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { requestBrowser } = vi.hoisted(() => ({
  requestBrowser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("~/lib/browser-api/client", () => ({ requestBrowser }));
vi.mock("~/paraglide/runtime", () => ({ getLocale: () => "ko" }));

import { TelemetryProvider, trackMutation } from "./telemetry";

describe("product telemetry", () => {
  beforeEach(() =>
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true }),
  );
  afterEach(() => {
    requestBrowser.mockClear();
  });

  it("collects declarative shown and clicked events with successful mutations", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <TelemetryProvider>
        <button data-telemetry-click="dashboard.preview" type="button">
          Preview
        </button>
        <div data-telemetry-shown="dashboard.setting">Setting</div>
      </TelemetryProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Preview" }));
    trackMutation("dashboard.profile.save");
    await vi.advanceTimersByTimeAsync(300);

    expect(requestBrowser).toHaveBeenCalledWith(
      "/api/events",
      expect.objectContaining({
        body: JSON.stringify({
          events: [
            { action: "shown", locale: "ko", name: "dashboard.setting", path: "/" },
            { action: "clicked", locale: "ko", name: "dashboard.preview", path: "/" },
            { action: "mutated", locale: "ko", name: "dashboard.profile.save", path: "/" },
          ],
        }),
      }),
    );
  });
});
