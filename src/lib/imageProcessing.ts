/**
 * Photos are resized in the browser before upload: a 1600px version for the detail page and a
 * 640px version for cards. A 6 MB phone photo becomes roughly 150 KB, which matters on mobile data.
 */

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
const MAIN_SIDE = 1600;
const THUMB_SIDE = 640;

export interface Variants {
  main: Blob;
  thumb: Blob;
  ext: "webp" | "jpg";
  mime: "image/webp" | "image/jpeg";
}

export function checkFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return `${file.name}: use a JPG, PNG or WebP photo. (iPhone HEIC photos: choose "Most Compatible" in Camera settings, or pick the photo from your library.)`;
  }
  if (file.size > MAX_SOURCE_BYTES) return `${file.name}: the file is over 25 MB.`;
  return null;
}

function toBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

async function render(bitmap: ImageBitmap, side: number, mime: string, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  // PNG screenshots can have transparency. Flatten onto white so JPEG fallback is not black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  return toBlob(canvas, mime, quality);
}

export async function makeVariants(file: File): Promise<Variants> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    let mime: Variants["mime"] = "image/webp";
    let main = await render(bitmap, MAIN_SIDE, mime, 0.82);
    // Older Safari silently returns PNG when asked for WebP. Detect that and use JPEG instead.
    if (!main || main.type !== "image/webp") {
      mime = "image/jpeg";
      main = await render(bitmap, MAIN_SIDE, mime, 0.85);
    }
    const thumb = await render(bitmap, THUMB_SIDE, mime, mime === "image/webp" ? 0.78 : 0.82);
    if (!main || !thumb) throw new Error("This browser could not resize the photo.");
    return { main, thumb, mime, ext: mime === "image/webp" ? "webp" : "jpg" };
  } finally {
    bitmap.close();
  }
}
