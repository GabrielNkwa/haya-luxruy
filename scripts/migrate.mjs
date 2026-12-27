import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { databaseUrl } from "./env.mjs";

const sql = neon(databaseUrl());
const file = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
const statements = file.replace(/^\s*--.*$/gm, "").split(/;\s*$/m).map((s) => s.trim()).filter(Boolean);
for (const s of statements) await sql.query(s);
const tables = await sql`select table_name from information_schema.tables where table_schema = 'public' order by 1`;
console.log("Schema applied. Tables:", tables.map((t) => t.table_name).join(", "));
