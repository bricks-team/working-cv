export function downloadBlob(blob: Blob, filename: string) {
  const link = globalThis.document.createElement("a");
  link.download = filename;
  link.style.display = "none";
  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    globalThis.document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    globalThis.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
