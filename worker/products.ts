import { neon } from "@neondatabase/serverless";
import { requireUser } from "./auth";
import { body, HttpError, json, type Env } from "./http";

const CATEGORIES = ["sets", "necklaces", "earrings", "bracelets", "rings", "accessories"];
const STATUSES = ["available", "sold_out", "hidden"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MEDIA_KEY = /^products\/[0-9a-f-]{36}\.(webp|jpg)$/;

interface Image { key: string; thumb: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;

function toProduct(r: Row, admin = false) {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    price: r.price,
    description: r.description,
    status: r.status,
    featured: r.featured,
    images: r.images,
    createdAt: r.created_at,
    ...(admin ? { enquiries: r.enquiries, updatedAt: r.updated_at } : {}),
  };
}

function parse(data: Record<string, unknown>) {
  const name = String(data.name ?? "").trim();
  const category = String(data.category ?? "");
  const status = String(data.status ?? "available");
  const description = String(data.description ?? "").trim();
  const price = data.price === null || data.price === undefined || data.price === "" ? null : Number(data.price);
  if (name.length < 2 || name.length > 120) throw new HttpError(400, "Give the product a name (2 to 120 characters).");
  if (!CATEGORIES.includes(category)) throw new HttpError(400, "Pick a category.");
  if (!STATUSES.includes(status)) throw new HttpError(400, "Pick a status.");
  if (description.length > 2000) throw new HttpError(400, "Keep the description under 2000 characters.");
  if (price !== null && (!Number.isInteger(price) || price < 0 || price > 100_000_000))
    throw new HttpError(400, "The price must be a whole number of naira.");
  const images = Array.isArray(data.images) ? (data.images as Image[]) : [];
  if (images.length > 8) throw new HttpError(400, "Use at most 8 photos.");
  if (!images.every((i) => i && MEDIA_KEY.test(i.key) && MEDIA_KEY.test(i.thumb)))
    throw new HttpError(400, "A photo did not upload correctly. Remove it and add it again.");
  return {
    name, category, status, description, price,
    featured: data.featured === true,
    images: JSON.stringify(images.map((i) => ({ key: i.key, thumb: i.thumb }))),
  };
}

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "item";

export async function listPublic(env: Env) {
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`select * from products where status <> 'hidden' order by featured desc, created_at desc limit 500`;
  return json({ products: rows.map((r) => toProduct(r)) });
}

export async function findPublic(env: Env, slug: string): Promise<ReturnType<typeof toProduct> | null> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const sql = neon(env.DATABASE_URL);
  const [row] = await sql`select * from products where slug = ${slug} and status <> 'hidden'`;
  return row ? toProduct(row) : null;
}

export async function countEnquiry(env: Env, id: string) {
  if (UUID.test(id)) {
    const sql = neon(env.DATABASE_URL);
    await sql`update products set enquiries = enquiries + 1 where id = ${id} and status <> 'hidden'`;
  }
  return new Response(null, { status: 204 });
}

export async function admin(req: Request, env: Env, id?: string) {
  const user = await requireUser(req, env);
  const sql = neon(env.DATABASE_URL);
  if (id && !UUID.test(id)) throw new HttpError(404, "Product not found.");

  if (req.method === "GET" && !id) {
    const rows = await sql`select * from products order by created_at desc limit 1000`;
    return json({ products: rows.map((r) => toProduct(r, true)) });
  }
  if (req.method === "POST" && !id) {
    const p = parse(await body(req));
    const slug = `${slugify(p.name)}-${crypto.randomUUID().slice(0, 6)}`;
    const [row] = await sql`insert into products (slug, name, category, price, description, status, featured, images, created_by)
      values (${slug}, ${p.name}, ${p.category}, ${p.price}, ${p.description}, ${p.status}, ${p.featured}, ${p.images}::jsonb, ${user.id})
      returning *`;
    return json({ product: toProduct(row, true) }, 201);
  }
  if (req.method === "PUT" && id) {
    const p = parse(await body(req));
    const [old] = await sql`select images from products where id = ${id}`;
    if (!old) throw new HttpError(404, "Product not found.");
    const [row] = await sql`update products set name = ${p.name}, category = ${p.category}, price = ${p.price},
      description = ${p.description}, status = ${p.status}, featured = ${p.featured}, images = ${p.images}::jsonb, updated_at = now()
      where id = ${id} returning *`;
    const kept = new Set((row.images as Image[]).flatMap((i) => [i.key, i.thumb]));
    const dropped = (old.images as Image[]).flatMap((i) => [i.key, i.thumb]).filter((k) => !kept.has(k));
    if (dropped.length) await env.MEDIA.delete(dropped);
    return json({ product: toProduct(row, true) });
  }
  if (req.method === "DELETE" && id) {
    const [row] = await sql`delete from products where id = ${id} returning images`;
    if (!row) throw new HttpError(404, "Product not found.");
    const keys = (row.images as Image[]).flatMap((i) => [i.key, i.thumb]);
    if (keys.length) await env.MEDIA.delete(keys);
    return new Response(null, { status: 204 });
  }
  throw new HttpError(405, "Method not allowed.");
}
