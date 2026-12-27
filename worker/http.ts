export interface Env {
  /** The public site on Vercel, which forwards /api, /media and /product here. */
  SITE_URL: string;
  MEDIA: R2Bucket;
  DATABASE_URL: string;
  JWT_SECRET: string;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

export async function body(req: Request): Promise<Record<string, unknown>> {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "Send a JSON object.");
  return data as Record<string, unknown>;
}
