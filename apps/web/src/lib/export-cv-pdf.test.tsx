import { afterEach, describe, expect, it, vi } from "vitest";

const renderer = vi.hoisted(() => ({
  pdf: vi.fn((_document: unknown) => ({ toBlob: vi.fn(async () => new Blob(["pdf"])) })),
  styleSheetCreate: vi.fn(<T,>(styles: T) => styles),
}));

vi.mock("@react-pdf/renderer", () => ({
  Document: "Document",
  Font: { register: vi.fn(), registerHyphenationCallback: vi.fn() },
  Image: "Image",
  Link: "Link",
  Page: "Page",
  StyleSheet: { create: renderer.styleSheetCreate },
  Text: "Text",
  View: "View",
  pdf: renderer.pdf,
}));

import { exportCvPdf } from "./export-cv-pdf";

describe("exportCvPdf", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("downloads a generated PDF without changing the active theme", async () => {
    vi.useFakeTimers();
    document.documentElement.setAttribute("data-theme", "dark");
    const blobUrl = "blob:working-cv";
    const createObjectUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue(blobUrl);
    const revokeObjectUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    let download = "";
    let href = "";
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.isConnected).toBe(true);
        download = this.download;
        href = this.href;
      });

    const result = await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(renderer.pdf).toHaveBeenCalledOnce();
    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(download).toBe("ada-working.cv-20260810123456.pdf");
    expect(href).toBe(blobUrl);
    expect(result).toBe("downloaded");
    expect(revokeObjectUrl).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(revokeObjectUrl).toHaveBeenCalledWith(blobUrl);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("hands the same generated PDF file to the native save sheet on Apple touch devices", async () => {
    const canShare = vi.fn().mockReturnValue(true);
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", {
      canShare,
      maxTouchPoints: 5,
      platform: "iPhone",
      share,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
    });
    const createObjectUrl = vi.spyOn(URL, "createObjectURL");
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click");

    const result = await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    const file = share.mock.calls[0]?.[0].files[0] as File;
    expect(canShare).toHaveBeenCalledWith({ files: [file] });
    expect(file.name).toBe("ada-working.cv-20260810123456.pdf");
    expect(file.type).toBe("application/pdf");
    expect(file.size).toBe(3);
    expect(result).toBe("shared");
    expect(createObjectUrl).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
  });

  it("downloads directly on Android without entering the native share path", async () => {
    vi.useFakeTimers();
    const canShare = vi.fn(() => {
      throw new DOMException("Unsupported file", "TypeError");
    });
    const share = vi.fn();
    vi.stubGlobal("navigator", {
      canShare,
      maxTouchPoints: 5,
      platform: "Linux armv8l",
      share,
      userAgent:
        "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36",
    });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:android-pdf");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    let connected = false;
    let download = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      function (this: HTMLAnchorElement) {
        connected = this.isConnected;
        download = this.download;
      },
    );

    const result = await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(result).toBe("downloaded");
    expect(connected).toBe(true);
    expect(download).toBe("ada-working.cv-20260810123456.pdf");
    expect(canShare).not.toHaveBeenCalled();
    expect(share).not.toHaveBeenCalled();
  });

  it("uses one fixed metadata column across every PDF entry", () => {
    const createdStyles = renderer.styleSheetCreate.mock.calls[0]?.[0];

    expect(createdStyles).toMatchObject({
      entryContent: { flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0 },
      entryMetadata: {
        flexBasis: 122,
        flexGrow: 0,
        flexShrink: 0,
        maxWidth: 122,
        minWidth: 122,
        width: 122,
      },
    });
  });

  it("fetches a public R2 avatar before rendering it into the local PDF", async () => {
    const avatar = new Blob(["avatar"], { type: "image/png" });
    const fetchAvatar = vi.fn().mockResolvedValue({
      blob: vi.fn().mockResolvedValue(avatar),
      ok: true,
      status: 200,
    });
    vi.stubGlobal("fetch", fetchAvatar);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    await exportCvPdf(
      {
        avatarUrl: "https://api.working.cv/api/avatars/user-1?v=avatar-version",
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(fetchAvatar).toHaveBeenCalledWith(
      "https://api.working.cv/api/avatars/user-1?v=avatar-version",
      { credentials: "omit" },
    );
    expect(renderer.pdf.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        props: expect.objectContaining({
          avatar: expect.stringMatching(/^data:image\/png;base64,/),
        }),
      }),
    );
  });

  it("still downloads a PDF when an OAuth avatar URL blocks CORS fetch", async () => {
    const fetchAvatar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchAvatar);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:working-cv");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    const result = await exportCvPdf(
      {
        avatarUrl: "https://lh3.googleusercontent.com/a/oauth-avatar",
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      new Date(2026, 7, 10, 12, 34, 56),
    );

    expect(result).toBe("downloaded");
    expect(fetchAvatar).toHaveBeenCalledWith("https://lh3.googleusercontent.com/a/oauth-avatar", {
      credentials: "omit",
    });
    expect(renderer.pdf.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({
        props: expect.objectContaining({
          avatar: undefined,
        }),
      }),
    );
  });
});
