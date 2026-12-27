// Creates the admin account, or resets its password. Run it yourself: npm run admin:create
import { createInterface } from "node:readline";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "../worker/password.mjs";
import { databaseUrl } from "./env.mjs";

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let muted = false;
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => { if (!muted || s.includes("\n")) write(muted ? "\n" : s); };
const ask = (q, secret = false) =>
  new Promise((resolve) => {
    rl.question(q, (a) => { muted = false; resolve(a); });
    muted = secret;
  });

const email = (await ask("Admin email: ")).trim().toLowerCase();
const name = (await ask("Display name: ")).trim();
const password = await ask("Password (10 characters or more, hidden): ", true);
const again = await ask("Type it again: ", true);
rl.close();

if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That email address is not valid.");
if (password.length < 10) throw new Error("Use at least 10 characters.");
if (password !== again) throw new Error("The two passwords differ.");

const sql = neon(databaseUrl());
await sql`insert into users (email, name, password_hash, role)
          values (${email}, ${name}, ${await hashPassword(password)}, 'owner')
          on conflict (email) do update set password_hash = excluded.password_hash, name = excluded.name, active = true`;
console.log(`Done. Sign in at /admin with ${email}.`);
