# ส่งอีเมลด้วย Cloudflare Email Service เพื่อยืนยันอีเมลและตั้งรหัสผ่านใหม่

แก้ [ADR-0001](0001-better-auth-email-password.md) ในข้อที่ว่าไม่ต้องมีบริการส่งอีเมล: Learner ต้องตั้งรหัสใหม่ได้เองโดยไม่ต้องรอ Owner และต้องยืนยันอีเมลตอนสมัคร ไม่งั้นลิงก์ตั้งรหัสอาจส่งไปหาคนอื่น เราส่งจาก `noreply@petch-dev.dev` ผ่าน binding `send_email` เพราะ domain อยู่บน Cloudflare อยู่แล้วและไม่ต้องดูแล API key

## Considered Options

- **Owner ออกลิงก์ให้ในแอป**: ไม่ต้องมีอีเมล แต่ยังต้องรอ Owner
- **Resend**: ต้อง verify domain เหมือนกัน และเพิ่ม API key อีกตัว

## Consequences

- สมัครและตั้งรหัสใหม่ขึ้นกับการส่งอีเมล ถ้าอีเมลไม่ถึง Owner ใช้ `reset-password` (ซึ่งถือว่ายืนยันอีเมลด้วย)
- ตอนรันในเครื่องไม่ส่งจริง แต่พิมพ์ลิงก์ใน terminal (`MAIL_LOG`)
- บัญชีที่สมัครก่อนหน้านี้ถือว่ายืนยันแล้ว (migration 0006)
