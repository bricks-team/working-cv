import { afterEach, describe, expect, it, vi } from "vitest";
import { exportCvPdf } from "./export-cv-pdf";

describe("exportCvPdf", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    document.body.removeAttribute("data-cv-pdf-export");
    document.documentElement.removeAttribute("data-theme");
    document.title = "";
    vi.restoreAllMocks();
  });

  it("prints the prepared CV with a light theme and restores document state", async () => {
    document.body.innerHTML = '<div data-cv-pdf-document><img alt="" /></div>';
    document.documentElement.setAttribute("data-theme", "dark");
    document.title = "Working CV";
    const image = document.querySelector("img");
    if (!image) throw new Error("Print image is missing");
    Object.defineProperty(image, "complete", { configurable: true, value: true });
    const print = vi.spyOn(window, "print").mockImplementation(() => {
      expect(document.body).toHaveAttribute("data-cv-pdf-export");
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
      expect(document.title).toBe("Ada Lovelace - CV");
    });

    await expect(exportCvPdf("Ada Lovelace - CV")).resolves.toBe(true);

    expect(print).toHaveBeenCalledOnce();
    expect(document.body).not.toHaveAttribute("data-cv-pdf-export");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(document.title).toBe("Working CV");
  });

  it("does not open print when the printable CV is unavailable", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);

    await expect(exportCvPdf("CV")).resolves.toBe(false);

    expect(print).not.toHaveBeenCalled();
  });
});
