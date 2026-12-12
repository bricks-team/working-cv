export async function loadImage(source: string) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}

export class UnsupportedCanvasFormatError extends Error {}

export async function encodeCanvasImage(
  canvas: HTMLCanvasElement,
  [quality, ...remaining]: readonly number[],
  maxBytes: number,
  acceptedTypes: readonly string[],
): Promise<Blob> {
  if (quality === undefined) throw new Error("Processed image exceeds the upload limit");
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
  if (!blob?.size) throw new Error("Image could not be encoded");
  if (!acceptedTypes.includes(blob.type)) throw new UnsupportedCanvasFormatError(blob.type);
  if (blob.size <= maxBytes) return blob;
  if (blob.type === "image/png") throw new Error("Processed image exceeds the upload limit");
  return encodeCanvasImage(canvas, remaining, maxBytes, acceptedTypes);
}
