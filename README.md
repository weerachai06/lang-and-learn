# LearnLang

## ตั้งค่าครั้งแรก

```sh
bun install
# สร้าง apps/api/.dev.vars ใส่ GEMINI_API_KEY=...
bun run db:migrate
```

`bun run dev` หรือ `lan` ครั้งแรกจะสร้าง `apps/api/.auth-secret` และ `apps/api/.signup-code` ให้
รหัสสมัครอยู่ใน `.signup-code` (แก้เป็นค่าที่ต้องการได้ แล้ว restart)
ในเครื่องไม่ส่งอีเมลจริง ลิงก์ยืนยันและตั้งรหัสใหม่พิมพ์อยู่ใน terminal

**บัญชีแรกที่สมัครจะได้ประวัติที่มีอยู่เดิม** สมัครของตัวเองก่อนแจกรหัส

## รัน

```sh
bun run dev                 # http://127.0.0.1:8790
bun run build && cd apps/api && bun run lan   # มือถือ (Wi-Fi เดียวกัน); รันทีละตัวกับ dev
cd apps/api && bun run qr   # QR สำหรับมือถือ
cd apps/api && bun run reset-password <email>   # ทางสำรองเมื่ออีเมลไม่ถึง
bun run check               # typecheck + test + ast-grep
```

## Deploy (ยังไม่เคยทำ)

1. `wrangler d1 create lang-and-learn` แล้วใส่ `database_id` ใน `apps/api/wrangler.jsonc`
2. `wrangler secret put` ทั้ง `GEMINI_API_KEY`, `AUTH_SECRET`, `SIGNUP_CODE`
3. `bun run build`, `wrangler d1 migrations apply lang-and-learn --remote`, `wrangler deploy`
4. สมัครบัญชีของตัวเองทันที แล้ววัดว่า sign-in ไม่เกิน CPU limit

`reset-password` กับ production ใช้ `--remote`
