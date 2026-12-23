// Sets a new password, marks the email verified and signs that learner out everywhere.
// Usage: bun run reset-password <email> [--remote]
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "better-auth/crypto";

const [email, ...flags] = process.argv.slice(2);
if (!email) throw new Error("Usage: bun run reset-password <email> [--remote]");

// Asked for rather than taken as an argument, which would stay in the shell history.
let typing = false;
const muted = new Writable({
  write(chunk, _encoding, done) {
    if (!typing) process.stdout.write(chunk);
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output: muted, terminal: true });
const password = await new Promise<string>((resolve) => {
  prompt.question("รหัสผ่านใหม่ (8 ตัวขึ้นไป): ", resolve);
  typing = true;
});
prompt.close();
process.stdout.write("\n");
if (password.length < 8) throw new Error("สั้นเกินไป");

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;
const user = `(SELECT id FROM auth_user WHERE email = ${quote(email.toLowerCase())})`;
const sql = [
  `UPDATE auth_account SET password = ${quote(await hashPassword(password))} WHERE providerId = 'credential' AND userId = ${user}`,
  `DELETE FROM auth_session WHERE userId = ${user}`,
  // Also the way in for someone whose verification mail never arrives.
  `UPDATE auth_user SET emailVerified = 1 WHERE email = ${quote(email.toLowerCase())}`,
  `SELECT count(*) AS found FROM auth_user WHERE email = ${quote(email.toLowerCase())}`,
].join("; ");
const target = flags.includes("--remote") ? ["--remote"] : ["--local", ...flags];
const result = spawnSync("bunx", ["wrangler", "d1", "execute", "lang-and-learn", ...target, "--json", "--command", sql], { encoding: "utf8" });
if (result.status !== 0) throw new Error(result.stderr || result.stdout);
console.log(/"found":\s*1/.test(result.stdout) ? "เปลี่ยนแล้ว และ sign-out ทุกเครื่องแล้ว" : "ไม่พบอีเมลนี้");
