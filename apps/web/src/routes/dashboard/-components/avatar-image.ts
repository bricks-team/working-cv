import pica from "pica";
import type { Area } from "react-easy-crop";

const AVATAR_EDGE_PX = 512;
const AVATAR_MAX_BYTES = 1024 * 1024;
const AVATAR_QUALITIES = [0.86, 0.76, 0.66, 0.56, 0.46] as const;
const imageResizer = pica();

export async function createCroppedAvatarFile(file: File, imageUrl: string, crop: Area) {
  const image = await loadImage(imageUrl);
  const sourceCanvas = document.createElement("canvas");
  const sourceEdge = Math.max(1, Math.round(Math.min(crop.width, crop.height)));
  sourceCanvas.width = sourceEdge;
  sourceCanvas.height = sourceEdge;

  const context = sourceCanvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");

  context.drawImage(
    image,
    Math.round(crop.x),
    Math.round(crop.y),
    sourceEdge,
    sourceEdge,
    0,
    0,
    sourceEdge,
    sourceEdge,
  );

  const outputEdge = Math.min(AVATAR_EDGE_PX, sourceEdge);
  const outputCanvas = document.createElement("canvas");
  outputCanvas.width = outputEdge;
  outputCanvas.height = outputEdge;

  if (outputEdge === sourceEdge) {
    const outputContext = outputCanvas.getContext("2d");
    if (!outputContext) throw new Error("Canvas is unavailable");
    outputContext.drawImage(sourceCanvas, 0, 0);
  } else {
    await imageResizer.resize(sourceCanvas, outputCanvas, {
      unsharpAmount: 80,
      unsharpRadius: 0.6,
      unsharpThreshold: 2,
    });
  }

  const blob = await encodeAvatar(outputCanvas);
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "avatar"}.webp`, {
    lastModified: Date.now(),
    type: blob.type,
  });
}

async function encodeAvatar(canvas: HTMLCanvasElement, qualityIndex = 0): Promise<Blob> {
  const quality = AVATAR_QUALITIES[qualityIndex];
  if (quality === undefined) throw new Error("Processed avatar exceeds the upload limit");

  const blob = await imageResizer.toBlob(canvas, "image/webp", quality);
  return blob.size <= AVATAR_MAX_BYTES ? blob : encodeAvatar(canvas, qualityIndex + 1);
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image), { once: true });
    image.addEventListener("error", () => reject(new Error("Image could not be decoded")), {
      once: true,
    });
    image.src = source;
  });
}
