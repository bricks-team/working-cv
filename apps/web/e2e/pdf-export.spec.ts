import { fileURLToPath } from "node:url";
import { expect, test } from "./fixtures";

const pdfModulePath = `/@fs${fileURLToPath(import.meta.resolve("pdfjs-dist/build/pdf.mjs"))}`;
const pdfWorkerPath = `/@fs${fileURLToPath(import.meta.resolve("pdfjs-dist/build/pdf.worker.min.mjs"))}`;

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
        profile: {
          displayName: "Ada Lovelace Łukasz Nguyễn",
          headline,
          bio: "Before `inlineCode` after.",
        },
        projects: [],
        username: "mixed-script-cv",
      });
    }, localizedText);
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const encodedPdf = Buffer.concat(await stream.toArray()).toString("base64");
    const text = await page.evaluate(
      async ({ data, modulePath, workerPath }) => {
        const { getDocument, GlobalWorkerOptions } = await import(modulePath);
        GlobalWorkerOptions.workerSrc = workerPath;
        const loadingTask = getDocument({
          data: Uint8Array.from(atob(data), (character) => character.charCodeAt(0)),
        });
        const document = await loadingTask.promise;
        try {
          const pdfPage = await document.getPage(1);
          const content = await pdfPage.getTextContent();
          return content.items.map((item: { str?: string }) => item.str ?? "").join("");
        } finally {
          await loadingTask.destroy();
        }
      },
      { data: encodedPdf, modulePath: pdfModulePath, workerPath: pdfWorkerPath },
    );
    expect(text).toContain("Ada Lovelace Łukasz Nguyễn");
    expect(text).toContain(localizedText);
    expect(text).toContain("Before inlineCode after.");
  });
}
