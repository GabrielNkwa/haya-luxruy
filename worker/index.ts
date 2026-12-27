import { changePassword, currentUser, login, logout } from "./auth";
import { HttpError, json, type Env } from "./http";
import { serve, upload } from "./media";
import { productPage } from "./preview";
import { admin, countEnquiry, findPublic, listPublic } from "./products";

async function api(req: Request, env: Env, path: string): Promise<Response> {
  const method = req.method;
  // Browsers send Origin on every write. Refusing a foreign one blocks cross-site requests.
  if (method !== "GET" && method !== "HEAD") {
    const origin = req.headers.get("origin");
    if (origin && origin !== env.SITE_URL && new URL(origin).host !== req.headers.get("host")) throw new HttpError(403, "Request refused.");
  }
  if (path === "/api/products" && method === "GET") return listPublic(env);
  let m = path.match(/^\/api\/products\/([^/]+)\/enquiry$/);
  if (m && method === "POST") return countEnquiry(env, m[1]);
  m = path.match(/^\/api\/products\/([^/]+)$/);
  if (m && method === "GET") {
    const product = await findPublic(env, m[1]);
    if (!product) throw new HttpError(404, "This product is no longer listed.");
    return json({ product });
  }
  if (path === "/api/auth/login" && method === "POST") return login(req, env);
  if (path === "/api/auth/logout" && method === "POST") return logout();
  if (path === "/api/auth/me" && method === "GET") return json({ user: await currentUser(req, env) });
  if (path === "/api/auth/password" && method === "POST") return changePassword(req, env);
  if (path === "/api/admin/media" && method === "POST") return upload(req, env);
  m = path.match(/^\/api\/admin\/products(?:\/([^/]+))?$/);
  if (m) return admin(req, env, m[1]);
  throw new HttpError(404, "Not found.");
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const path = new URL(req.url).pathname;
    try {
      if (path.startsWith("/api/")) return await api(req, env, path);
      if (path.startsWith("/media/")) return await serve(env, path.slice("/media/".length));
      if (path.startsWith("/product/")) return await productPage(req, env, path.slice("/product/".length));
      // Old workers.dev links lead to the site.
      const { search } = new URL(req.url);
      return Response.redirect(env.SITE_URL + path + search, 301);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: "Something went wrong. Try again." }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
