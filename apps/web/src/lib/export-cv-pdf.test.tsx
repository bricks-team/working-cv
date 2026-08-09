import { afterEach, describe, expect, it, vi } from "vitest";

const renderer = vi.hoisted(() => ({
  pdf: vi.fn(() => ({ toBlob: vi.fn(async () => new Blob(["pdf"])) })),
}));

vi.mock("@react-pdf/renderer", () => ({
  Document: "Document",
  Font: { register: vi.fn(), registerHyphenationCallback: vi.fn() },
  Image: "Image",
  Link: "Link",
  Page: "Page",
  StyleSheet: { create: <T,>(styles: T) => styles },
  Text: "Text",
  View: "View",
  pdf: renderer.pdf,
}));

import { exportCvPdf } from "./export-cv-pdf";

describe("exportCvPdf", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    vi.restoreAllMocks();
  });

  it("downloads a generated PDF without changing the active theme", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    const blobUrl = "blob:working-cv";
    const createObjectUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue(blobUrl);
    const revokeObjectUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    let download = "";
    let href = "";
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        download = this.download;
        href = this.href;
      });

    await exportCvPdf(
      {
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace" },
        projects: [],
        username: "ada",
      },
      "Ada: Lovelace / CV",
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(renderer.pdf).toHaveBeenCalledOnce();
    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(download).toBe("Ada- Lovelace - CV.pdf");
    expect(href).toBe(blobUrl);
    expect(revokeObjectUrl).toHaveBeenCalledWith(blobUrl);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });
});
