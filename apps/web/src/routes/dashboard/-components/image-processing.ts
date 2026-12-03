import type { Pica } from "pica";

export function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener("error", () => reject(new Error("Image could not be decoded")), {
      once: true,
    });
    image.src = source;
  });
}

export async function encodeWebpWithinLimit(
  resizer: Pica,
  canvas: HTMLCanvasElement,
  [quality, ...remaining]: readonly number[],
  maxBytes: number,
): Promise<Blob | null> {
  if (quality === undefined) return null;
  const blob = await resizer.toBlob(canvas, "image/webp", quality);
  return blob.size <= maxBytes ? blob : encodeWebpWithinLimit(resizer, canvas, remaining, maxBytes);
}
