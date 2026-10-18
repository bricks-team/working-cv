import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { expect, test } from "./fixtures";

for (const [locale, localizedText] of [
  ["ja", "日本語"],
  ["zh-Hans", "简体中文"],
  ["zh-Hant", "繁體中文"],
] as const) {
  test(`@smoke preserves mixed Latin and CJK text in ${locale} PDFs`, async ({ page, baseURL }) => {
    if (!baseURL) throw new Error("Missing browser base URL");
    await page.context().addCookies([{ name: "PARAGLIDE_LOCALE", value: locale, url: baseURL }]);
    await page.goto("/");

    const downloadPromise = page.waitForEvent("download");
    await page.evaluate(async (headline) => {
      const exportPath = "/src/lib/export-cv-pdf.tsx";
      const { exportCvPdf } = await import(exportPath);
      await exportCvPdf({
        certifications: [],
        educations: [],
        positions: [],
        profile: { displayName: "Ada Lovelace Łukasz Nguyễn", headline },
        projects: [],
        username: "mixed-script-cv",
      });
    }, localizedText);
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const bytes = Uint8Array.from(Buffer.concat(await stream.toArray()));
    const loadingTask = getDocument({ data: bytes });
    const document = await loadingTask.promise;
    let text: string;
    try {
      const pdfPage = await document.getPage(1);
      const content = await pdfPage.getTextContent();
      text = content.items.map((item) => ("str" in item ? item.str : "")).join("");
    } finally {
      await loadingTask.destroy();
    }
    expect(text).toContain("Ada Lovelace Łukasz Nguyễn");
    expect(text).toContain(localizedText);
  });
}
