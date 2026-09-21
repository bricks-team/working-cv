import { StrictMode } from "react";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { referrerOrigin, useCvViewBeacon } from "./cv-view-beacon";
import { requestBrowser } from "./browser-api/client";
vi.mock("./browser-api/client", () => ({
  requestBrowser: vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
}));
function Visitor() {
  useCvViewBeacon("ada", true);
  return null;
}
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe("public view beacon", () => {
  it("strips path, query, fragment and credentials before transmission", () => {
    expect(referrerOrigin("https://user:password@example.com/private?token=secret#name")).toBe(
      "https://example.com",
    );
    expect(referrerOrigin("data:text/plain,secret")).toBe("");
  });
  it.each([{ doNotTrack: "1" }, { globalPrivacyControl: true }])(
    "does not transmit when privacy is requested: %j",
    (navigator) => {
      vi.stubGlobal("navigator", navigator);
      render(<Visitor />);
      expect(requestBrowser).not.toHaveBeenCalled();
    },
  );
  it("sends one minimized beacon per mount", () => {
    vi.spyOn(document, "referrer", "get").mockReturnValue(
      "https://www.linkedin.com/path?token=secret",
    );
    const view = render(
      <StrictMode>
        <Visitor />
      </StrictMode>,
    );
    view.rerender(
      <StrictMode>
        <Visitor />
      </StrictMode>,
    );
    expect(requestBrowser).toHaveBeenCalledTimes(1);
    expect(requestBrowser).toHaveBeenCalledWith(
      "/api/cv-views",
      expect.objectContaining({
        body: JSON.stringify({ username: "ada", referrer: "https://www.linkedin.com" }),
      }),
    );
  });
});
