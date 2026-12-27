import { neon } from "@neondatabase/serverless";
import { body, HttpError, json, type Env } from "./http";
import { hashPassword, verifyPassword } from "./password.mjs";

const COOKIE = "hl_session";
const LIFETIME = 7 * 24 * 60 * 60;
const MAX_ATTEMPTS = 10;
const enc = new TextEncoder();

export interface User { id: string; email: string; name: string; role: "owner" | "admin" | "staff" }

const b64url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function key(env: Env) {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) throw new HttpError(500, "Sign-in is not configured on the server.");
  return crypto.subtle.importKey("raw", enc.encode(env.JWT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

// The token is bound to the password hash, so changing the password signs every other device out.
const stamp = (hash: string) => hash.slice(-12);

async function sign(env: Env, sub: string, pv: string) {
  const payload = b64url(enc.encode(JSON.stringify({ sub, pv, exp: Math.floor(Date.now() / 1000) + LIFETIME })).buffer as ArrayBuffer);
  return `${payload}.${b64url(await crypto.subtle.sign("HMAC", await key(env), enc.encode(payload)))}`;
}

const cookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export async function currentUser(req: Request, env: Env): Promise<User | null> {
  const token = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1];
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  let claims: { sub: string; pv: string; exp: number };
  try {
    if (!(await crypto.subtle.verify("HMAC", await key(env), unb64url(sig), enc.encode(payload)))) return null;
    claims = JSON.parse(new TextDecoder().decode(unb64url(payload)));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    return null;
  }
  if (claims.exp < Date.now() / 1000) return null;
  const sql = neon(env.DATABASE_URL);
  const [row] = await sql`select id, email, name, role, password_hash from users where id = ${claims.sub} and active`;
  if (!row || stamp(row.password_hash) !== claims.pv) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

export async function requireUser(req: Request, env: Env): Promise<User> {
  const user = await currentUser(req, env);
  if (!user) throw new HttpError(401, "Sign in to continue.");
  return user;
}

export async function login(req: Request, env: Env) {
  const data = await body(req);
  const email = String(data.email ?? "").trim().toLowerCase();
  const password = String(data.password ?? "");
  if (!email || !password || email.length > 200 || password.length > 200) throw new HttpError(400, "Enter your email and password.");
  const sql = neon(env.DATABASE_URL);
  const [{ count }] = await sql`select count(*)::int as count from login_attempts where email = ${email} and at > now() - interval '15 minutes'`;
  if (count >= MAX_ATTEMPTS) throw new HttpError(429, "Too many attempts. Wait 15 minutes and try again.");
  const [row] = await sql`select id, email, name, role, password_hash from users where email = ${email} and active`;
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    await sql`insert into login_attempts (email) values (${email})`;
    await sql`delete from login_attempts where at < now() - interval '1 day'`;
    throw new HttpError(401, "Wrong email or password.");
  }
  await sql`delete from login_attempts where email = ${email}`;
  const user: User = { id: row.id, email: row.email, name: row.name, role: row.role };
  return json({ user }, 200, { "set-cookie": cookie(await sign(env, row.id, stamp(row.password_hash)), LIFETIME) });
}

export const logout = () => new Response(null, { status: 204, headers: { "set-cookie": cookie("", 0) } });

export async function changePassword(req: Request, env: Env) {
  const user = await requireUser(req, env);
  const data = await body(req);
  const next = String(data.next ?? "");
  if (next.length < 10 || next.length > 200) throw new HttpError(400, "The new password needs at least 10 characters.");
  const sql = neon(env.DATABASE_URL);
  const [row] = await sql`select password_hash from users where id = ${user.id}`;
  if (!(await verifyPassword(String(data.current ?? ""), row.password_hash))) throw new HttpError(400, "The current password is wrong.");
  const hash = await hashPassword(next);
  await sql`update users set password_hash = ${hash} where id = ${user.id}`;
  return new Response(null, { status: 204, headers: { "set-cookie": cookie(await sign(env, user.id, stamp(hash)), LIFETIME) } });
}
