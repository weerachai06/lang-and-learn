# Design System

Tailwind CSS v4 (config อยู่ใน CSS) · โทนขาว/ดำ สีเน้นน้ำเงิน (แนว Instagram) · รองรับ light และ dark

## โครงสร้าง

```
packages/ui/src/
├─ theme.css        token 3 ชั้น + base + .switch
├─ fonts.ts         IBM Plex Sans Thai 400, 600 (ไทย + Latin)
├─ classes.ts       class ที่ใช้ซ้ำ
├─ components.tsx   Screen (+ เมนูหลัก) · TopBar · Dock · Button · ChoiceCard
│                   Bubble · Switch · Sheet · SheetClose
├─ feedback.tsx     Status · Alert · Loading · CopyButton
├─ fields.tsx       TextField · TextArea
├─ layout.tsx       Section · SectionNav · ChoiceGroup
└─ toast.tsx        toast() · Toaster

apps/web/src/style.css   import theme + token ของรูปปาก
```

component ของ feature (คลื่นเสียง, บทสนทนา, รูปปาก, กระจก) อยู่ใน `apps/web`

## Token 3 ชั้น

```
primitive (--indigo-600)
   └▶ semantic (--primary)          light-dark() ที่ชั้นนี้ที่เดียว
         └▶ Tailwind (bg-primary)   ผ่าน @theme inline
component token (--switch-thumb, --mouth-*) ใช้เมื่อชิ้นนั้นต่างจาก semantic
```

กติกา:
- component ใช้ class semantic เท่านั้น ห้ามใช้ primitive หรือ hex
- ไม่ใช้ `dark:` (theme สลับด้วย `light-dark()`)
- palette เดิมของ Tailwind ถูกลบ (`--color-*: initial`)
- แต่ละ variant ใน `classes.ts` เป็นชุด class ครบ ไม่นำมาซ้อนกันให้ utility ชนกัน

## สี

| Token | ใช้กับ | Light | Dark |
|---|---|---|---|
| `bg` | พื้นหลัง | white | black |
| `fg` | ข้อความ | gray-900 `#121212` | gray-100 `#f5f5f5` |
| `card` | การ์ด, sheet, bubble AI | white | gray-900 `#121212` |
| `muted` | ข้อความรอง, tab ที่ไม่ได้เลือก | gray-600 `#666666` | gray-400 `#a8a8a8` |
| `line` | เส้นแบ่ง | gray-200 `#dbdbdb` | gray-800 `#262626` |
| `control` | ขอบปุ่มและช่องกรอก | gray-500 `#737373` | gray-500 |
| `primary` | ปุ่มหลัก, ลิงก์, ที่เลือกอยู่ | blue-700 `#0069c2` | blue-300 `#4db5ff` |
| `on-primary` | ข้อความบน primary และ danger | white | black |
| `danger` | วางสาย, error | red-700 `#c4122f` | red-300 `#ff8a94` |

Contrast ที่คำนวณแล้ว: ข้อความทุกคู่ ≥ 5.5:1 (ต้องการ 4.5) · `control` ≥ 3.9:1 (ต้องการ 3)

## ตัวอักษร ระยะ มุม

| เรื่อง | ค่า |
|---|---|
| font | IBM Plex Sans Thai → font ของเครื่อง (เกาหลีใช้ font เครื่อง) |
| หัวข้อ | `text-title` 1.375rem, `font-semibold` |
| line height | 1.5 (สระและวรรณยุกต์ไทยซ้อนกัน ห้ามบีบ) |
| น้ำหนัก | 400, 600 |
| ระยะ | scale ของ Tailwind (0.25rem) |
| เป้าแตะ | `min-h-touch` 3rem · พยางค์ 2.75rem |
| มุม | `rounded-control` .5rem · `rounded-card` .75rem · `rounded-sheet` 1.25rem |
| ความกว้าง | `max-w-screen` 30rem |

## Component × State

| Component | ปกติ | เลือก / เปิด | กด | ใช้ไม่ได้ | อื่น ๆ |
|---|---|---|---|---|---|
| ปุ่ม plain | `card` + ขอบ `control` | - | จาง 70% | จาง 50% | focus: เส้น `primary` 3px |
| ปุ่ม primary | พื้น `primary` | - | จาง 70% | จาง 50% | เต็มความกว้าง |
| ปุ่ม danger | พื้น `danger` | - | จาง 70% | จาง 50% | ใช้กับวางสาย |
| การ์ดตัวเลือก | ขอบ `line` | ขอบ + ring `primary` | - | - | focus: เส้นรอบการ์ด |
| Switch | ปุ่มซ้าย พื้น `muted` | ปุ่มขวา พื้น `primary` | - | - | forced colors: checkbox ปกติ |
| Bubble AI | `card`, ชิดซ้าย | - | แตะเปิดรูปปาก | - | ประโยคที่ยังพูดไม่จบแตะไม่ได้ |
| Bubble ผู้ใช้ | `primary`, ชิดขวา | - | - | - | |
| พยางค์ | ข้อความ `fg` | พื้น `primary` | - | - | |
| Sheet | แผ่นล่าง `card` | - | - | - | mounted = เปิด, `onClose` ทำงานหลัง animation ออกจบ |
| ช่องกรอก | `card` + ขอบ `control` | - | - | - | `user-invalid`: ขอบ `danger` |

## Navigation

```
ฝึกพูด /   วิดีโอ /videos   ประวัติ /history   สร้าง /new   โปรไฟล์ /me
```

- แถบล่างอยู่ใน `Screen` ผ่าน prop `nav`; link อยู่ที่ `apps/web/src/features/nav/tabs.tsx`
- ไม่แสดงตอนคุย และหน้า sign-in
- tab ที่เลือก: `aria-current` + ตัวหนา + เส้นไอคอนหนาขึ้น + พื้นหลังรูปแคปซูล (ไม่พึ่งสีอย่างเดียว)
- มี 3 หมวด (เมนูใหม่ต้องเข้าหมวดใดหมวดหนึ่ง):
  - **พูด** `/`, `/new`, `/history` — สลับ สถานการณ์/ประวัติ ด้วย `SectionNav`
  - **ดู** `/videos` — แยกฉบับร่างกับวิดีโอ
  - **ฉัน** `/me` — ระดับการฝึก, เสียง, บัญชี
- จอ `wide:` เมนูย้ายเป็นแถบด้านซ้าย
- หน้าแก้คำแปลซ่อนแถบ tab กันกดพลาดแล้วงานหาย
- variant `wide:` = จอแนวนอนกว้าง ≥ 40rem (desktop หรือมือถือตะแคง): `Screen wide` ให้วิดีโอซ้าย คำบรรยายขวา
- เต็มจอใช้ปุ่มของแอป (รวมคำบรรยาย) ไม่ใช้ปุ่มของ player

## Motion

| Token | ค่า | ใช้กับ |
|---|---|---|
| `--motion-fast` | 150ms | กดปุ่ม/การ์ด, switch |
| `--motion-enter` | 250ms | `.rise`: การ์ด, รายการประวัติ (เหลื่อมกัน 40ms สูงสุด 8 ชิ้น), bubble ใหม่ |
| `--motion-sheet` | 300ms | sheet เข้า/ออก, เปลี่ยนหน้า |
| `--motion-ease` | cubic-bezier(.2,.8,.2,1) | ทุกตัว |

- เปลี่ยน tab ไม่เลื่อน · เข้าหน้าย่อย (บทสนทนา, การคุย) เลื่อนแบบ `forward`, ออกแบบ `backward` · แถบ tab อยู่กับที่
- `prefers-reduced-motion`: เหลือแค่ fade สั้น ๆ ไม่มีการเคลื่อนที่
- Safari และ Firefox: sheet ตอนออกอาจหายทันที (ยังไม่รองรับ `overlay`)
- animate เฉพาะ `translate`, `scale`, `opacity` และสี

## ใช้งาน

```tsx
import { Button, Dock, Screen, TopBar } from "@learnlang/ui";

<Screen>
  <TopBar title="ชื่อหน้า" />
  <Dock><Button variant="primary" type="submit">ตกลง</Button></Dock>
</Screen>
```

```css
@import "tailwindcss";
@import "@learnlang/ui/theme.css";   /* มี @source ให้ Tailwind เห็น class ใน package */
```

## Feedback และ form

| Component | ไฟล์ | ใช้เมื่อ |
|---|---|---|
| `toast()` + `<Toaster/>` | `toast.tsx` | ยืนยันสั้น ๆ ที่หายเองได้ (คัดลอก, บันทึก) |
| `Status` | `feedback.tsx` | ความคืบหน้าหรือผลที่ต้องค้างบนจอ |
| `Alert` | `feedback.tsx` | ข้อผิดพลาด |
| `Loading` | `feedback.tsx` | สถานะโหลด/ผิดพลาดของ query |
| `CopyButton` | `feedback.tsx` | คัดลอกข้อความ มีช่องให้เลือกเองถ้าถูกปฏิเสธ |
| `TextField`, `TextArea` | `fields.tsx` | ช่องกรอกที่มี label |

- หน้าใน `apps/web` ไม่เขียน `role="status"` / `role="alert"` เอง
- UI ที่ใช้ซ้ำหรือเป็นของทั่วไปให้สร้างใน `packages/ui`
