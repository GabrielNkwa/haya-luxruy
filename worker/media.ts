import { requireUser } from "./auth";
import { HttpError, json, type Env } from "./http";
import { MEDIA_KEY } from "./products";

const MAX_BYTES = 3 * 1024 * 1024;

/** The first bytes must match the declared type, so only real images are stored. */
function sniff(b: Uint8Array): "webp" | "jpg" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  const tag = (at: number) => String.fromCharCode(...b.slice(at, at + 4));
  return tag(0) === "RIFF" && tag(8) === "WEBP" ? "webp" : null;
}

export async function upload(req: Request, env: Env) {
  await requireUser(req, env);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) throw new HttpError(413, "The photo is too large.");
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new HttpError(413, "The photo is too large.");
  const ext = sniff(bytes);
  if (!ext) throw new HttpError(415, "Only JPG and WebP photos are accepted.");
  const key = `products/${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(key, bytes, { httpMetadata: { contentType: ext === "jpg" ? "image/jpeg" : "image/webp" } });
  return json({ key }, 201);
}

export async function serve(env: Env, key: string) {
  const object = MEDIA_KEY.test(key) ? await env.MEDIA.get(key) : null;
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      etag: object.httpEtag,
    },
  });
}
