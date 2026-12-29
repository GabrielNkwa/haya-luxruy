/**
 * Photos are resized in the browser before upload: a 1600px version for the detail page and a
 * 640px version for cards. A 6 MB phone photo becomes roughly 150 KB, which matters on mobile data.
 *
 * Android is the awkward case. Pickers often report no file type, cloud-backed files can fail to
 * read, and very large camera photos can run a cheap phone out of memory while decoding.
 */

export const MAX_SOURCE_BYTES = 50 * 1024 * 1024;
const MAIN_SIDE = 1600;
const THUMB_SIDE = 640;

export interface Variants {
  main: Blob;
  thumb: Blob;
}

/** Only rules out what is clearly wrong. Whether it is a usable photo is decided by decoding it. */
export function checkFile(file: File): string | null {
  if (file.type && !file.type.startsWith("image/")) return `${file.name}: choose a photo, not another kind of file.`;
  if (file.size > MAX_SOURCE_BYTES) return `${file.name}: the file is over 50 MB.`;
  return null;
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

async function decode(blob: Blob): Promise<Decoded> {
  try {
    const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    // Older browsers and some large photos fail above but still open in an <img>.
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  }
}

function draw(source: CanvasImageSource, width: number, height: number, side: number): HTMLCanvasElement {
  const scale = Math.min(1, side / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This phone is low on memory. Close other apps and try again.");
  // PNG screenshots can have transparency. Flatten onto white so JPEG fallback is not black.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function encode(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
  if (!blob) throw new Error("This phone is low on memory. Close other apps and try again.");
  return blob;
}

export async function makeVariants(file: File): Promise<Variants> {
  let copy: Blob;
  try {
    // Take our own copy at once: Android can withdraw access to a picked file later.
    copy = new Blob([await file.arrayBuffer()], { type: file.type });
  } catch {
    throw new Error("Could not read this photo. If it is stored online (Google Photos or Drive), download it to the phone, then add it again.");
  }
  let decoded: Decoded;
  try {
    decoded = await decode(copy);
  } catch {
    throw new Error("Could not open this photo. Use a JPG or PNG, or take a screenshot of the photo and add that.");
  }
  let large: HTMLCanvasElement | undefined;
  let small: HTMLCanvasElement | undefined;
  try {
    large = draw(decoded.source, decoded.width, decoded.height, MAIN_SIDE);
    small = draw(large, large.width, large.height, THUMB_SIDE);
    let main = await encode(large, "image/webp", 0.82);
    // Older Safari silently returns PNG when asked for WebP. Detect that and use JPEG instead.
    const webp = main.type === "image/webp";
    if (!webp) main = await encode(large, "image/jpeg", 0.85);
    const thumb = await encode(small, webp ? "image/webp" : "image/jpeg", webp ? 0.78 : 0.82);
    return { main, thumb };
  } finally {
    decoded.close();
    // Free canvas memory now instead of waiting for garbage collection.
    for (const canvas of [large, small]) if (canvas) canvas.width = canvas.height = 0;
  }
}
