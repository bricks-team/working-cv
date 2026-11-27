import { renderCvPdfBlob, type CvPdfData } from "./render-cv-pdf";
import { overwriteGetLocale, type Locale } from "~/paraglide/runtime";

self.addEventListener(
  "message",
  async ({
    data: { data, avatar, locale },
  }: MessageEvent<{ data: CvPdfData; avatar?: string; locale: Locale }>) => {
    try {
      overwriteGetLocale(() => locale);
      self.postMessage(await renderCvPdfBlob(data, avatar), { transfer: [] });
    } catch (error) {
      self.postMessage(error instanceof Error ? error.message : "PDF rendering failed", {
        transfer: [],
      });
    }
  },
);
