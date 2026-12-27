import { readFileSync } from "node:fs";

/** DATABASE_URL from the environment or .dev.vars. The value is never printed. */
export function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  let text = "";
  try { text = readFileSync(new URL("../.dev.vars", import.meta.url), "utf8"); } catch { /* handled below */ }
  const value = text.match(/^DATABASE_URL=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");
  if (!value) throw new Error("DATABASE_URL is missing. Add it to .dev.vars.");
  return value;
}
