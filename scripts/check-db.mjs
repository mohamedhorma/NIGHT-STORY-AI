#!/usr/bin/env node
/**
 * Checks the Supabase connection and that the schema is installed.
 *   npm run check:db
 * Uses only the public anon key (what the browser uses). Never prints secrets.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const file of [".env.local", ".env"]) {
  const p = path.join(root, file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const ok = (msg) => console.log(`  ✅ ${msg}`);
const ko = (msg) => console.log(`  ❌ ${msg}`);
let failures = 0;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
console.log("\nNIGHT STORY AI — database check\n");
if (!url || !key) {
  ko("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing in .env.local");
  process.exit(1);
}
ok(`Env vars present (${new URL(url).host})`);

// 1. Network + key
try {
  const res = await fetch(`${url}/auth/v1/health`, { headers: { apikey: key } });
  if (res.ok) ok("Supabase reachable, anon key accepted (Auth healthy)");
  else {
    ko(`Auth health returned HTTP ${res.status} — check the URL and anon key`);
    failures++;
  }
} catch (e) {
  ko(`Cannot reach ${url}: ${e.message}`);
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

// 2. Tables (RLS may return 0 rows, but a missing table errors)
const tables = [
  "users", "teams", "team_members", "projects", "activities", "activity_media", "ai_stories",
  "generated_posts", "generated_videos", "templates", "comments", "reactions", "automation_settings",
  "notifications", "ai_requests",
];
const missing = [];
const denied = [];
// Tables a visitor (anon) is meant to read; RLS filters the rows.
const anonReadable = new Set(tables.filter((t) => !["ai_requests", "notifications", "automation_settings"].includes(t)));
for (const t of tables) {
  // Not a HEAD request: HEAD returns 204 with no error body even for missing tables.
  const { error } = await supabase.from(t).select(t === "teams" ? "id" : "*").limit(1);
  if (!error) continue;
  if (error.code === "PGRST205" || error.code === "42P01" || /does not exist|schema cache|relation/i.test(error.message)) missing.push(t);
  else if (error.code === "42501" && anonReadable.has(t)) denied.push(t);
}
if (missing.length) {
  ko(`Missing tables: ${missing.join(", ")} → run supabase/migrations/0001_schema.sql in the SQL Editor`);
  failures++;
} else ok(`All ${tables.length} tables present`);
if (denied.length) {
  ko(`Permission denied on: ${denied.join(", ")} → run supabase/migrations/0002_grants.sql in the SQL Editor`);
  failures++;
} else if (!missing.length) ok("API privileges OK");

// 3. RPC
const { data: stats, error: rpcErr } = await supabase.rpc("public_stats");
if (rpcErr) {
  ko(`RPC public_stats failed: ${rpcErr.message}`);
  failures++;
} else ok(`RPC public_stats OK → ${JSON.stringify(stats)}`);

// 4. Global templates (public read)
const { data: tpl, error: tplErr } = await supabase.from("templates").select("name").is("team_id", null);
if (tplErr || !tpl?.length) {
  ko("Global templates not found (schema not fully applied?)");
  failures++;
} else ok(`Templates: ${tpl.map((t) => t.name).join(", ")}`);

// 5. Demo team (optional)
const { data: demo } = await supabase.from("teams").select("name").eq("is_demo", true);
console.log(demo?.length ? `  ℹ️  Demo data loaded: ${demo.map((d) => d.name).join(", ")}` : "  ℹ️  No demo data (optional: run supabase/seed.sql)");

console.log(failures ? `\n${failures} check(s) failed.\n` : "\nAll checks passed — the backend is ready.\n");
process.exit(failures ? 1 : 0);
