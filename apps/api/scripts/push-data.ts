// Copies what is on this machine into an empty database: accounts, history, preferences and videos.
// Usage: bun run push-data                      → the deployed database
//        bun run push-data --persist-to <dir>   → a rehearsal on another local database
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Parents before children. Sign-ins are left out: everyone signs in again on the new address.
const TABLES = ["auth_user", "auth_account", "preferences", "scenarios", "sessions", "turns", "videos", "captions"];
const flags = process.argv.slice(2);
const target = flags.length ? ["--local", ...flags] : ["--remote"];

function d1(where: string[], args: string[]): string {
  const result = spawnSync("bunx", ["wrangler", "d1", "execute", "lang-and-learn", ...where, "--json", ...args], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
  return result.stdout;
}
function select<Row>(where: string[], sql: string): Row[] {
  const output = d1(where, ["--command", sql]);
  return JSON.parse(output.slice(output.indexOf("[")))[0].results;
}
const count = (where: string[], table: string) => select<{ n: number }>(where, `SELECT count(*) AS n FROM ${table}`)[0]!.n;

const literal = (value: unknown) =>
  value === null ? "NULL" : typeof value === "number" ? String(value) : `'${String(value).replaceAll("'", "''")}'`;

// Never mixes two sets of accounts: the first account owns the app.
if (count(target, "auth_user") > 0) throw new Error("ปลายทางมีบัญชีอยู่แล้ว ย้ายได้เฉพาะ database ที่ยังไม่มีใครสมัคร");

const statements: string[] = [];
const expected = new Map<string, number>();
for (const table of TABLES) {
  const rows = select<Record<string, unknown>>(["--local"], `SELECT * FROM ${table} ORDER BY rowid`);
  expected.set(table, rows.length);
  for (const row of rows) {
    // Built-in scenarios are already there from the migrations.
    statements.push(`INSERT OR IGNORE INTO ${table} (${Object.keys(row).map((key) => `"${key}"`).join(", ")}) VALUES (${Object.values(row).map(literal).join(", ")});`);
  }
}
console.log([...expected].map(([table, n]) => `${table} ${n}`).join(" · "));
if (!flags.length && prompt("ย้ายขึ้น Cloudflare? พิมพ์ yes") !== "yes") process.exit(1);

// The file holds password hashes, so it is private to this user and removed at once.
const folder = mkdtempSync(join(tmpdir(), "learnlang-"));
try {
  const file = join(folder, "data.sql");
  writeFileSync(file, statements.join("\n"), { mode: 0o600 });
  d1(target, ["--yes", "--file", file]);
} finally {
  rmSync(folder, { recursive: true, force: true });
}

const short = [...expected].filter(([table, n]) => count(target, table) < n).map(([table]) => table);
if (short.length) throw new Error(`ย้ายไม่ครบ: ${short.join(", ")}`);
console.log("ย้ายครบแล้ว");
