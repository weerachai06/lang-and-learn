# Deploy ขึ้น Cloudflare

ต้องใช้แพ็ก **Workers Paid**: การ hash รหัสผ่านใช้ CPU เกินแพ็กฟรี (10 ms)

## ครั้งแรก (รันใน `apps/api`)

| # | ทำ | หมายเหตุ |
|---|---|---|
| 1 | สมัคร Workers Paid ใน dashboard | |
| 2 | `bunx wrangler login` | |
| 2.1 | dashboard → Email Service → Email Sending → onboard `petch-dev.dev` | ต้องทำก่อน deploy ไม่งั้นบัญชีใหม่ยืนยันอีเมลไม่ได้ |
| 3 | `bunx wrangler d1 create lang-and-learn --location apac` | เอา `database_id` ใส่ `wrangler.jsonc` |
| 4 | `bun run deploy` | check → build → migrate → deploy |
| 5 | `bunx wrangler secret put GEMINI_API_KEY` | ทำซ้ำกับ `AUTH_SECRET`, `SIGNUP_CODE` |
| 6 | `bun run push-data` | ย้ายข้อมูลจากเครื่อง **ก่อนสมัครบัญชีบนเว็บ** |
| 7 | sign in ด้วยบัญชีเดิม แล้วลองคุยเสียงและแปลวิดีโอ | |

- `AUTH_SECRET` ใช้ชุดใหม่ (`openssl rand -hex 32`) `SIGNUP_CODE` ใช้ค่าที่ยาว
- ก่อนใส่ secret ครบ การสมัครและ sign in ใช้ไม่ได้
- ถ้าไม่ย้ายข้อมูล: ข้ามข้อ 6 แล้วสมัครทันที บัญชีแรกเป็น Owner

## ครั้งต่อไป

`bun run deploy`

ย้อน code: `bunx wrangler rollback` (ไม่ย้อน database)

## CI/CD (GitHub Actions)

`.github/workflows/ci.yml`

- ทุก pull request และทุก push เข้า `main`: check และ build
- push เข้า `main`: deploy ต่อ เมื่อเปิดใช้แล้ว

เปิดใช้ deploy หลังทำ "ครั้งแรก" เสร็จ (ต้องมี `database_id` จริงใน `wrangler.jsonc`)

1. สร้าง API token ใน Cloudflare จาก template **Edit Cloudflare Workers** แล้วเพิ่มสิทธิ์ **D1: Edit**
2. `gh secret set CLOUDFLARE_API_TOKEN` และ `gh secret set CLOUDFLARE_ACCOUNT_ID`
3. `gh variable set DEPLOY --body true`

Secret ของแอป (`GEMINI_API_KEY`, `AUTH_SECRET`, `SIGNUP_CODE`) อยู่ที่ Cloudflare ไม่ต้องใส่ใน GitHub
