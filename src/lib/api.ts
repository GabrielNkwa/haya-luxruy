import type { Product, ProductInput, User } from "../types";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new ApiError(0, "No connection. Check your internet and try again.");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? "Something went wrong. Try again.");
  return data as T;
}

const send = (method: string, data?: unknown): RequestInit => ({
  method,
  headers: data === undefined ? undefined : { "content-type": "application/json" },
  body: data === undefined ? undefined : JSON.stringify(data),
});

/** Mobile data drops often, so a failed upload is tried again before anyone is told. */
async function retrying<T>(attempt: () => Promise<T>, tries = 3): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await attempt();
    } catch (e) {
      const passing = e instanceof ApiError && (e.status === 0 || e.status === 408 || e.status === 429 || e.status >= 500);
      if (!passing || n >= tries) throw e;
      await new Promise((resolve) => setTimeout(resolve, n * 1500));
    }
  }
}

/** A request that stalls would otherwise block every upload queued behind it. */
async function postPhoto(blob: Blob) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 60_000);
  try {
    return await call<{ key: string }>("/api/admin/media", { method: "POST", headers: { "content-type": blob.type }, body: blob, signal: stop.signal });
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  products: () => call<{ products: Product[] }>("/api/products").then((r) => r.products),
  product: (slug: string) => call<{ product: Product }>(`/api/products/${encodeURIComponent(slug)}`).then((r) => r.product),
  /** Fire and forget: counting must never delay the WhatsApp tab. */
  enquiry: (id: string) => void fetch(`/api/products/${id}/enquiry`, { method: "POST", keepalive: true }).catch(() => {}),

  me: () => call<{ user: User | null }>("/api/auth/me").then((r) => r.user),
  login: (email: string, password: string) => call<{ user: User }>("/api/auth/login", send("POST", { email, password })).then((r) => r.user),
  logout: () => call<void>("/api/auth/logout", send("POST")),
  changePassword: (current: string, next: string) => call<void>("/api/auth/password", send("POST", { current, next })),

  adminProducts: () => call<{ products: Product[] }>("/api/admin/products").then((r) => r.products),
  createProduct: (p: ProductInput) => call<{ product: Product }>("/api/admin/products", send("POST", p)).then((r) => r.product),
  updateProduct: (id: string, p: ProductInput) => call<{ product: Product }>(`/api/admin/products/${id}`, send("PUT", p)).then((r) => r.product),
  deleteProduct: (id: string) => call<void>(`/api/admin/products/${id}`, send("DELETE")),
  uploadPhoto: (blob: Blob) => retrying(() => postPhoto(blob)).then((r) => r.key),
};
