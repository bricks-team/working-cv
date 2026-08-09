const PRINT_DOCUMENT_SELECTOR = "[data-cv-pdf-document]";

async function waitForPrintAssets(printDocument: HTMLElement) {
  await globalThis.document.fonts?.ready;
  await Promise.all(
    Array.from(printDocument.querySelectorAll("img"), (image) =>
      image.complete ? Promise.resolve() : image.decode().catch(() => undefined),
    ),
  );
}

export async function exportCvPdf(filename: string) {
  const printDocument = globalThis.document.querySelector<HTMLElement>(PRINT_DOCUMENT_SELECTOR);
  if (!printDocument) return false;

  const root = globalThis.document.documentElement;
  const previousTheme = root.getAttribute("data-theme");
  const previousTitle = globalThis.document.title;

  globalThis.document.body.setAttribute("data-cv-pdf-export", "");
  root.setAttribute("data-theme", "light");
  globalThis.document.title = filename;

  try {
    await waitForPrintAssets(printDocument);
    globalThis.window.print();
    return true;
  } finally {
    globalThis.document.body.removeAttribute("data-cv-pdf-export");
    globalThis.document.title = previousTitle;
    if (previousTheme === null) {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", previousTheme);
    }
  }
}
