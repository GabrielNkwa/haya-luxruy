import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { mediaUrl } from "../lib/format";
import { checkFile, makeVariants, type Variants } from "../lib/imageProcessing";
import type { ProductImage } from "../types";
import { useSession } from "./session";

export const MAX_PHOTOS = 8;

/** One slot in the list. It has no `image` until its upload has finished. */
export interface Photo {
  id: string;
  name: string;
  /** Empty until the photo has been resized. */
  preview: string;
  image?: ProductImage;
  /** Kept only until the photo has been resized. */
  file?: File;
  error?: string;
}

// crypto.randomUUID is missing on older Android browsers, so slot ids are just counted.
let slots = 0;

export function usePhotos(initial: ProductImage[]) {
  const { fail } = useSession();
  const [photos, setPhotos] = useState<Photo[]>(() =>
    initial.map((image, i) => ({ id: image.key, name: `Photo ${i + 1}`, preview: mediaUrl(image.thumb), image })),
  );
  const [problems, setProblems] = useState<string[]>([]);
  // Resizing and uploading each run one at a time, to spare phone memory and a slow connection.
  // They are separate so every picked file is read soon, without waiting for the network.
  const resizing = useRef(Promise.resolve());
  const uploads = useRef(Promise.resolve());
  const ready = useRef(new Map<string, Variants & { key?: string }>());
  const removed = useRef(new Set<string>());
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const patch = (id: string, change: Partial<Photo>) => setPhotos((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));

  function upload(id: string) {
    uploads.current = uploads.current.then(async () => {
      const v = ready.current.get(id);
      if (!v || removed.current.has(id)) return;
      try {
        // Keep the first key, so a retry does not send the large photo twice.
        v.key ??= await api.uploadPhoto(v.main);
        const thumb = await api.uploadPhoto(v.thumb);
        ready.current.delete(id);
        patch(id, { image: { key: v.key, thumb } });
      } catch (e) {
        patch(id, { error: fail(e) });
      }
    });
  }

  function resize(id: string, file: File) {
    resizing.current = resizing.current.then(async () => {
      if (removed.current.has(id)) return;
      try {
        const v = await makeVariants(file);
        ready.current.set(id, v);
        const preview = URL.createObjectURL(v.thumb);
        urls.current.push(preview);
        patch(id, { preview, file: undefined });
        upload(id);
      } catch (e) {
        patch(id, { error: fail(e) });
      }
    });
  }

  function add(files: File[]) {
    const rejected: string[] = [];
    const accepted: (Photo & { file: File })[] = [];
    let skipped = 0;
    for (const file of files) {
      const bad = checkFile(file);
      if (bad) rejected.push(bad);
      else if (photos.length + accepted.length >= MAX_PHOTOS) skipped++;
      else accepted.push({ id: `new-${++slots}`, name: file.name, preview: "", file });
    }
    if (skipped) rejected.push(`Only ${MAX_PHOTOS} photos fit. ${skipped} not added.`);
    setProblems(rejected);
    setPhotos((list) => [...list, ...accepted]);
    accepted.forEach((p) => resize(p.id, p.file));
  }

  function retry(p: Photo) {
    patch(p.id, { error: undefined });
    if (p.file) resize(p.id, p.file);
    else upload(p.id);
  }

  function remove(id: string) {
    removed.current.add(id);
    ready.current.delete(id);
    setProblems([]);
    setPhotos((list) => list.filter((p) => p.id !== id));
  }

  function move(index: number, by: -1 | 1) {
    setPhotos((list) => {
      const next = [...list];
      const to = index + by;
      if (to < 0 || to >= next.length) return list;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }

  const uploading = photos.filter((p) => !p.image && !p.error).length;
  const failed = photos.filter((p) => p.error).length;
  return { photos, problems, uploading, failed, add, retry, remove, move };
}
