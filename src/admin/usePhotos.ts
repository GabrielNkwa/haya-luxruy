import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { mediaUrl } from "../lib/format";
import { checkFile, makeVariants } from "../lib/imageProcessing";
import type { ProductImage } from "../types";
import { useSession } from "./session";

export const MAX_PHOTOS = 8;

/** One slot in the list. It has no `image` until its upload has finished. */
export interface Photo {
  id: string;
  name: string;
  preview: string;
  image?: ProductImage;
  file?: File;
  error?: string;
}

export function usePhotos(initial: ProductImage[]) {
  const { fail } = useSession();
  const [photos, setPhotos] = useState<Photo[]>(() =>
    initial.map((image, i) => ({ id: image.key, name: `Photo ${i + 1}`, preview: mediaUrl(image.thumb), image })),
  );
  const [problems, setProblems] = useState<string[]>([]);
  // One upload at a time: kinder to phone memory and to a slow connection.
  const queue = useRef(Promise.resolve());
  const removed = useRef(new Set<string>());
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const patch = (id: string, change: Partial<Photo>) => setPhotos((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));

  function upload(id: string, file: File) {
    queue.current = queue.current.then(async () => {
      if (removed.current.has(id)) return;
      try {
        const v = await makeVariants(file);
        const key = await api.uploadPhoto(v.main);
        const thumb = await api.uploadPhoto(v.thumb);
        patch(id, { image: { key, thumb }, file: undefined });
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
      else {
        const preview = URL.createObjectURL(file);
        urls.current.push(preview);
        accepted.push({ id: crypto.randomUUID(), name: file.name, preview, file });
      }
    }
    if (skipped) rejected.push(`Only ${MAX_PHOTOS} photos fit. ${skipped} not added.`);
    setProblems(rejected);
    setPhotos((list) => [...list, ...accepted]);
    accepted.forEach((p) => upload(p.id, p.file));
  }

  function retry(p: Photo) {
    if (!p.file) return;
    patch(p.id, { error: undefined });
    upload(p.id, p.file);
  }

  function remove(id: string) {
    removed.current.add(id);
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
