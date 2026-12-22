# Coding Standards

ใช้ตอน review เฉพาะข้อที่ linter ตรวจไม่ได้ (ข้อที่ตรวจได้อยู่ใน `lint/rules/`)
เหตุผลของแต่ละข้ออยู่ใน `docs/architecture.md`

## Core / shell
- reducer ใน core คืน `[state, effects]` ส่วน I/O ทำใน shell (`SessionDO`)
- abstraction สำหรับเปลี่ยน model มีจุดเดียวคือ `VoiceProvider`

## Session
- ทุกครั้งที่ turn จบ บันทึก turn และ resumption handle ลง DO storage
- feedback ต้อง idempotent ด้วย `session_id` เพราะ Queue ส่งซ้ำได้
- ตั้ง `language_code` จาก `scenario.lang` เสมอ

## ความปลอดภัยและข้อมูล
- `/ws` ต้องผ่าน auth ก่อนถึง Durable Object
- API key ของ provider อยู่ฝั่ง Worker ส่วน browser ได้แค่ ephemeral token
- เก็บเสียงเฉพาะเมื่อผู้ใช้ opt-in

## Content
- คำอธิบายรากศัพท์ต้องมาจาก dictionary data ถ้าไม่พบให้บอกว่าไม่มีข้อมูล
