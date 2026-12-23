# LearnLang: Architecture (ฉบับร่าง รอ review)

วันที่: 2026-12-22 · สถานะ: M1 เขียนแล้ว (ยังไม่ deploy)

## 0. สรุปผล

| เรื่อง | ข้อเสนอ |
|---|---|
| Voice (คุยสด) | `gemini-4-live` ใน M1 (`gemini-live-1` ยังไม่ได้ทดสอบ) |
| Text (สร้างสถานการณ์, feedback) | Workers AI ผ่าน AI Gateway (ต้อง eval ภาษาเกาหลี) |
| Text (แปลคำบรรยายวิดีโอ) | Gemini, var `TEXT_MODEL` (ดู "วิดีโอ") |
| Hosting | Worker ตัวเดียว + Static Assets |
| Realtime session | Durable Object 1 ตัว ต่อ 1 session |
| Data | D1, R2, Queues |
| API | Elysia (HTTP เท่านั้น) |
| Frontend | React, TanStack Router, React Query, PWA |
| Design | Functional core / imperative shell |
| WASM | ยังไม่ใช้ใน v1 |

**ข้อสำคัญ:** voice model ไม่ได้อยู่บน Cloudflare

- ใน Workers AI docs ไม่พบ TTS ภาษาเกาหลี
- Nova-3 ของ Deepgram รองรับ `ko`
- แต่ Cloudflare ไม่ได้ระบุว่าใช้ `ko` ผ่าน WebSocket ได้
- ส่วนอื่นอยู่บน Cloudflare ทั้งหมด

## การตัดสินใจ (2026-12-22)

- ใช้คนเดียว และเริ่มด้วย Gemini free tier (ข้อมูลอาจถูกนำไปปรับปรุง product)
- Free tier: `gemini-live-1` ได้ 5 RPM, **20 requests/วัน**, 5 session พร้อมกัน
- ดังนั้น M0 ใช้ `gemini-4-live` เป็นค่าเริ่มต้น (หน้า rate limit ไม่ระบุ RPD) และสลับได้
- M0 spike เสร็จแล้ว และนำโค้ดออกจาก repo แล้ว (ผล probe อยู่ด้านล่าง)

## 1. เลือก Voice Model

สมมติ 1 session = 10 นาที (เราพูด 5, AI พูด 5)

| ตัวเลือก | เกาหลี | ค่าใช้จ่าย/10 นาที (ประมาณ) | หมายเหตุ |
|---|---|---|---|
| `gemini-live-1` | มี | ~$0.12 | GA, Google แนะนำสำหรับ production, มี implicit caching, WebRTC |
| `gemini-4-live` | มี | ~$0.12 | GA, สำหรับ integration แบบ `BidiGenerateContent` |
| `gpt-realtime-2.1-mini` | ยังไม่ได้ตรวจ | ~$0.15 | WebRTC |
| `gpt-realtime-2.1` | ยังไม่ได้ตรวจ | ~$0.48 | แพงสุด |
| `agents/voice` (STT→LLM→TTS) | ต้องหา TTS ภายนอก | ยังประเมินไม่ได้ | Beta, latency หลายต่อ |

- ตัวเลขเป็นขั้นต่ำ
- Live API อาจคิด context ที่สะสมซ้ำทุก turn
- ต้องวัดค่าจริงใน spike (caching ของ `gemini-live-1` อาจช่วยลด)
- `gemini-live-1` ไม่รองรับ history seeding บน `BidiGenerateContent`
- ตัวเลข OpenAI แปลงจาก token (สมมติ input 600, output 1,200 token/นาที)
- `gemini-live-duplex-1` ไม่เลือก เพราะเน้นภาษาอังกฤษ
- ใช้ paid tier กับผู้ใช้จริง เพราะ free tier อาจนำข้อมูลไปปรับปรุง product

### Model ตามงาน

| งาน | Model | เมื่อไร |
|---|---|---|
| คุยสด + สวมบทบาท | `gemini-4-live` | v1 |
| สร้างสถานการณ์ | Workers AI LLM | v1 |
| Feedback หลังจบ | Workers AI LLM (สำรอง: Gemini text) | v1 |
| คะแนนการออกเสียง | Azure Pronunciation Assessment | phase 2 |
| รากศัพท์ | Dictionary data + LLM อธิบาย | phase 3 |

LLM ตัวที่จะใช้ ให้เลือกจากการ eval ไม่เลือกจากชื่อ

## 2. System Diagram

```
┌──────────────── Browser (PWA) ────────────────┐
│ React · TanStack Router · React Query         │
│ AudioWorklet: mic 16kHz ↑   speaker 24kHz ↓   │
└──────┬──────────────────────────┬─────────────┘
       │ HTTPS /api/*             │ WSS /ws/session/:id
┌──────▼──────────────────────────▼─────────────┐
│                Cloudflare Worker              │
│   fetch() ─┬─ /api/*  → Elysia                │
│            ├─ /ws/*   → Durable Object        │
│            └─ อื่น ๆ   → Static Assets          │
└──────┬──────────────────────────┬─────────────┘
       │                  ┌───────▼────────────┐
       │                  │ SessionDO          │──WSS──▶ Gemini Live
       │                  │ state · transcript │
       │                  │ quota · reconnect  │
       │                  └───────┬────────────┘
   ┌───▼───┐   ┌─────┐            │ จบ session
   │  D1   │   │ R2  │     ┌──────▼──────┐
   └───▲───┘   └─────┘     │   Queue     │
       │                   └──────┬──────┘
       └──── feedback ◀── consumer ──▶ AI Gateway → Workers AI
```

### ทางเลือกของ transport

| | ผ่าน DO (เสนอ) | Browser ต่อ Gemini ตรง |
|---|---|---|
| Latency | เพิ่ม 1 hop | ต่ำกว่า |
| Prompt | server คุม | lock ใน token ได้บางส่วน (ต้องทดสอบ) |
| Quota | ตัดสายได้ทันที | จำกัดด้วย `uses` / เวลาหมดอายุ |
| Transcript | server เก็บ | client ส่งกลับ |
| เปลี่ยน provider | แก้ฝั่ง server | แก้ฝั่ง client |
| ค่า DO | มี | ไม่มี |

ตัดสินหลังวัดทั้ง 2 ทางใน M0
Google แนะนำ client-to-server สำหรับ browser เพราะ latency ต่ำกว่า
ทางตรงต้องใช้ ephemeral token ที่ Worker ออกให้

## 3. Voice Turn Flow

```
User        Browser           SessionDO            Gemini
 │ กดเริ่ม      │                  │                    │
 │────────────▶│ ── connect ─────▶│ ── setup(prompt) ─▶│
 │ พูด          │ ── PCM chunk ───▶│ ──────────────────▶│
 │             │                  │     (VAD จบประโยค)  │
 │             │◀── PCM chunk ────│◀───────────────────│
 │ พูดแทรก      │ ─────────────────▶│ ──────────────────▶│
 │             │◀── interrupted ──│◀───────────────────│
 │             │ ล้าง playback buffer                   │
```

### สิ่งที่ทำให้คุยเหมือนคนจริง

- AI สวมบทบาท เช่น เจ้าหน้าที่ ตม.
- AI ถามต่อจากคำตอบ ไม่อ่าน script
- พูดแทรกได้ (barge-in)
- มีระดับความยาก: ความเร็ว, คำศัพท์, ความสุภาพ
- ไม่แก้ผิดกลางบทสนทนา ให้ feedback ตอนจบ
- มีปุ่ม "ช่วยด้วย" ขอคำใบ้

### ความเสี่ยง

| ความเสี่ยง | วิธีรับมือ |
|---|---|
| ผู้เรียนหยุดคิด แล้วโดนตัด | ปรับ `silence_duration_ms` หรือมี push-to-talk |
| เสียงลำโพงเข้า mic | `echoCancellation: true` |
| iOS ต้องมี user gesture | เปิด mic/AudioContext จากปุ่ม |
| App อยู่ background | จบ หรือ pause session |
| Connection หลุด หรือครบ ~60 นาที | ใช้ `sessionResumption` |
| Audio-only จำกัด 15 นาที | v1 จำกัด session ไม่เกิน 14 นาที (ภายหลัง: `contextWindowCompression`) |
| Transcript แก้คำผิดให้เอง | กระทบทั้งคะแนนเสียง และ feedback grammar/คำศัพท์ → ทดสอบใน M0 |
| DO อาจถูกวางใน region ที่ Gemini ไม่รองรับ (เช่น ฮ่องกง) | ตั้ง location hint `apac-se`, log colo, ทดสอบ DO ใหม่หลายตัว |

- AI Gateway กับ audio ของ Live model ยังไม่ยืนยัน ให้ต่อตรงก่อน
- Azure `ko-KR` ให้คะแนนระดับ phoneme แต่ไม่มี prosody

### ใครพูดก่อน และภาษาเสียง

- บางสถานการณ์ AI ต้องเริ่มก่อน (เช่น ตม.) → ทดสอบใน M0 ว่าสั่งได้
- ตั้ง `language_code` จาก `scenario.lang` เสมอ
- ถ้าไม่ตั้ง เสียงอาจอิงสำเนียง `en-US`

### ความทนทานของ SessionDO

```
turn จบ ──▶ DO storage (turn + resumption handle)
จบ session ──▶ flush ลง D1 ──▶ Queue ──▶ feedback (key = session_id)
```

- ข้อมูลใน memory หายได้ (eviction, deploy)
- Queue ส่งซ้ำได้ จึงต้องใช้ `session_id` กัน feedback ซ้ำ

## 4. Functional Core / Imperative Shell

```
learnlang/
├─ packages/
│  ├─ core/            ◀ pure ล้วน ไม่มี I/O
│  │  ├─ session/        (state, event) → [state, effects]
│  │  ├─ scenario/       schema, buildPrompt()
│  │  └─ feedback/       scoring, summary
│  ├─ contracts/         schema ที่ web และ api ใช้ร่วมกัน
│  └─ ui/                design token + shared components
├─ apps/
│  ├─ api/             ◀ shell
│  │  ├─ index.ts        route: api / ws / assets
│  │  ├─ features/       scenario, session, feedback
│  │  ├─ do/             SessionDO
│  │  └─ adapters/       gemini, workers-ai, d1, r2
│  └─ web/             ◀ shell
│     ├─ routes/         TanStack Router
│     ├─ features/       query hooks, UI
│     └─ audio/          AudioWorklet
└─ package.json          bun workspaces
```

กติกา:

```
shell ──▶ core        ได้
core  ──▶ shell       ห้าม
core  ──▶ fetch/DB/Date.now/random    ห้าม (ส่งค่าเข้ามาแทน)
```

ตัวอย่าง flow:

```
event จาก Gemini → adapter แปลงเป็น domain event
                 → reducer (core)
                 → [state ใหม่, effects]
                 → SessionDO ทำ effects
```

- มี interface `VoiceProvider` จุดเดียว สำหรับเปลี่ยน model
- ส่วนอื่นยังไม่ทำ abstraction

## 5. Data Model (D1)

```
users ─┬─< scenarios
       └─< sessions ─┬─< turns
                     └── feedback
```

| Table | field หลัก |
|---|---|
| `scenarios` | lang, category, title, situation, ai_role, user_role, goal, level, opening_line, source(builtin/custom) |
| `sessions` | scenario_id, provider, seconds, cost_estimate |
| `turns` | speaker, text, at_ms |
| `feedback` | mistakes(json), better_phrases(json) |

- หมวดเริ่มต้น: ตม., คอนเสิร์ต, ชีวิตประจำวัน
- M1: ผู้ใช้สร้างสถานการณ์เองได้ กำหนดบทของตัวเอง (`user_role`) และบทของ AI (`ai_role`)
- M3: ผู้ใช้สั่ง AI ช่วยสร้างให้ได้

```
ฟอร์ม: situation + user_role + ai_role
   ▼
core/scenario: validate (จำกัดความยาว) → buildPrompt()
   ▼
D1 (source = custom) ──▶ เลือกจาก list แล้วคุย
```
- ไม่เก็บเสียงเป็นค่าเริ่มต้น (R2 เฉพาะเมื่อ opt-in)
- Phase 2 ให้คะแนนเสียง ต้องมี audio: เสนอเก็บเฉพาะเมื่อ opt-in

## 6. Stack

| ส่วน | ใช้ | หมายเหตุ |
|---|---|---|
| Package, test, script | Bun | production รันบน `workerd` ไม่ใช่ Bun |
| API | Elysia + Eden + React Query | Cloudflare adapter ยัง experimental, pin version |
| WebSocket | Durable Object โดยตรง | ไม่ผ่าน Elysia |
| UI | Tailwind v4 + `packages/ui` | token และ component: `docs/design-system.md` |
| PWA | `vite-plugin-pwa` | offline: หน้าจอ + ประวัติ, คุยสดต้อง online |
| Deploy | Wrangler | |
| Auth | Better Auth + D1 | `docs/adr/0001`, `/ws` ห้ามเปิดโดยไม่มี auth |

### WASM

v1 ไม่ใช้ เพราะ

- AudioWorklet ทำ capture, resample, playback ได้
- VAD ทำที่ฝั่ง model
- งานหนักไม่ได้อยู่บนเครื่องผู้ใช้

จะพิจารณาเมื่อวัดแล้วพบ:

- เสียงกระตุกจาก audio processing เกินเวลาต่อ frame
- หรือ ต้องทำ noise suppression / VAD ในเครื่อง

### เงื่อนไขของ Gemini (สำคัญถ้าเปิด public)

- ผู้ใช้ต้องอายุ 18+
- ห้าม app ที่คนอายุต่ำกว่า 18 น่าจะเข้าใช้
- มีวลี "not for consumer use" ใน terms (เห็นเพียงบางส่วน) → ต้องอ่านเองก่อนเปิด public

## 7. เพิ่ม Feature (ตัวอย่าง: รากศัพท์)

```
packages/core/etymology/      rules, format
apps/api/features/etymology/  GET /api/words/:lang/:word
apps/web/features/etymology/  หน้า UI
        │
        ▼
D1 (import dictionary) ── ไม่พบ ──▶ บอกว่าไม่มีข้อมูล
        │ พบ
        ▼
LLM อธิบายจากข้อมูลนั้น
```

- อังกฤษ: Wiktionary (dump จาก Kaikki)
- เกาหลี: 표준국어대사전 / 우리말샘 (มีราก Hanja)
- ตรวจ license ก่อน import
- ไม่ให้ LLM เดารากศัพท์เอง

## 8. Milestones

```
M0 spike   mic → DO → Gemini  และ  mic → Gemini ตรง
           verify: latency 2 ทาง, เกาหลี, barge-in, AI พูดก่อน, iOS,
                   พูดผิดโดยตั้งใจแล้วดู transcript, region, ค่าใช้จ่าย
   ▼
M1         auth + scenario list + สร้างสถานการณ์/role เอง + คุยได้
           verify: คุยจบ 3 หมวด ทั้ง 2 ภาษา, สร้างเองแล้ว AI เล่นตามบท
   ▼
M2         transcript + feedback
           verify: eval LLM ด้วยบทสนทนาตัวอย่าง
   ▼
M3         AI ช่วยสร้างสถานการณ์ + PWA install
   ▼
M4         pronunciation score · รากศัพท์
```

เกณฑ์ M0 (เสนอ): เริ่มได้ยินเสียงตอบ < 1.5 วินาที หลังพูดจบ

## M0: ผล probe (2026-12-22, local, `gemini-4-live`)

| เรื่อง | en-US | ko-KR |
|---|---|---|
| AI พูดก่อน | ได้ | ได้ |
| transcript เก็บคำผิด (`VERBATIM`) | เก็บ | เก็บ |
| เสียงตอบแรกหลังพูดจบ (2 turns) | 825, 886 ms | 1027, 1096 ms |
| ephemeral token ที่ล็อก prompt | ได้ | ได้ |

- ใช้เสียงสังเคราะห์ (`say`) ยังไม่ใช่เสียงผู้เรียนจริง
- ต่อตรงจากเครื่องถึง Gemini ไม่ใช่ latency ของ path ที่ deploy
- `promptTokenCount` เพิ่มทุก turn (2187 → 2653) บ่งว่า context สะสม
- server ส่ง frame แบบ binary

## M1: การตัดสินใจ (2026-12-22)

- Transport: ผ่าน `SessionDO` เท่านั้น (latency หลัง deploy ยังไม่ได้วัด)
- Model: var `VOICE_MODEL` = `models/gemini-4-live`
- ภาษาผูกกับสถานการณ์; built-in 3 หมวด × 2 ภาษา
- Auth: ดู "Learner และ sign-in" ด้านล่าง
- Turn เก็บใน DO storage; จบการเชื่อมต่อทุกแบบ flush ลง D1 (`sessions`, `turns`) เพื่อหน้าประวัติ (เขียนซ้ำได้ ไม่ซ้ำแถว; ไม่เก็บ session ที่ผู้เรียนไม่ได้พูด)
- Queue, feedback เป็นของ M2
- ยังไม่ทำ: R2, PWA

## รูปปาก (2026-12-22)

```
ประโยค AI ──▶ core/pronunciation (pure) ──▶ Unit[][] ──▶ SVG ปาก
               เกาหลี: กฎจากตัวฮันกึล
               อังกฤษ: CMUdict (lazy import, ISC)
```

- ใช้เฉพาะกฎที่เปลี่ยนรูปปาก: 연음, 받침 คู่, 의, 져/쳐
- เปิดหน้ารูปปาก = พักการคุย (`AudioContext.suspend()` หยุดทั้ง mic และเสียงตอบ) ปิดแล้วคุยต่อ; เวลาจำกัด 14 นาทียังนับ
- แตะคำ: อ่านทั้งคำด้วย `speechSynthesis` ของเครื่อง (ไม่ใช้โควตา)
- ตัวเลข และคำที่ไม่อยู่ใน dictionary แสดง "ไม่มีข้อมูล"
- ปากเป็น SVG ครึ่งหน้าล่าง วาดจากตัวเลขชุดเดียว แล้ว interpolate ด้วย `requestAnimationFrame` (ฟันบนอยู่กับที่ ฟันล่างและคางขยับ)
- โหมดกระจก: กล้องหน้า (video อย่างเดียว) ปิดเป็นค่าเริ่มต้น ถ้า Learner เปิดไว้จะจำเป็น Preference และกล้องเปิดพร้อมหน้ารูปปาก ภาพไม่ออกจากเครื่อง
- พจนานุกรมเกาหลีที่พบ: [Korean MFA dictionary](https://mfa-models.readthedocs.io/en/latest/dictionary/Korean/Korean%20MFA%20dictionary%20v3_0_0.html) (CC BY 4.0, 17,968 คำ) ยังไม่ใช้

## Learner และ sign-in (2026-12-22)

```
request ─┬─ /api/auth/*  → Better Auth (สมัคร, ยืนยันอีเมล, sign-in, sign-out, ตั้ง/เปลี่ยนรหัสผ่าน)
         └─ อื่น ๆ        → gate: cookie → learner id (ไม่มี = 401)
                              └─ ใส่ header x-learner-id (เขียนทับเสมอ) ─▶ Elysia / SessionDO
```

| ข้อมูล | เจ้าของ |
|---|---|
| `scenarios` | built-in ทุกคนเห็น, custom เห็นเฉพาะเจ้าของ (`learner_id`) |
| `sessions`, `turns` | เจ้าของเท่านั้น, `/ws` เทียบ learner id กับ meta ใน DO |
| `preferences` | 1 แถวต่อ Learner (JSON), PATCH merge ใน SQL |

- ข้อมูลก่อนมี sign-in (`learner_id` ว่าง) เป็นของบัญชีแรกที่สมัคร
- สมัครต้องมี `SIGNUP_CODE`; ไม่ตั้ง `AUTH_SECRET` = เข้าไม่ได้เลย
- ต้องยืนยันอีเมลก่อน sign-in; ลิงก์ยืนยันและลิงก์ตั้งรหัสใหม่อายุ 1 ชั่วโมง (`docs/adr/0002`)
- ตั้งรหัสใหม่ = sign-out ทุกเครื่อง; เปลี่ยนรหัสใน `/me` = sign-out เครื่องอื่น
- cookie 90 วัน ต่ออายุเมื่อเปิดแอป
- Level (ง่าย/กลาง/ยาก แยกตามภาษา) ใส่ใน prompt ตอนสร้าง Session
- เปิด rate limit ของ Better Auth ไว้ (sign-in/สมัคร 3 ครั้งต่อ 10 วินาที) แต่เก็บใน memory ต่อ isolate จึงกันการเดารหัสได้ไม่เต็มที่

## วิดีโอ (2026-12-22)

```
link + transcript ที่ copy จาก "Show transcript" + บริบท (ไม่บังคับ)
  ▼ core/video: ตรวจ link, อ่านเวลา+ข้อความ (≤ 60 นาที, 1800 บรรทัด)
D1 videos, captions  ◀ เก็บเกาหลีก่อนเรียก AI (แปลพลาด = ลองใหม่ได้ ไม่ต้อง paste ใหม่)
  ▼ Gemini Interactions API ครั้งละ 60 บรรทัด (ส่งเกาหลีทั้งคลิปเป็นบริบท) บันทึกทีละช่วง
Owner แก้ ─▶ เผยแพร่ ─▶ ทุกคน: YouTube IFrame player + คำบรรยายวิ่งตามเวลา
```

- ผู้ใช้ paste เอง เพราะ YouTube API ดาวน์โหลด caption ได้เฉพาะวิดีโอที่ตัวเองแก้ไขได้ และไม่ scrape
- AI ตอบ `{i, ko, th, unsure}` โดย `ko` คือต้นประโยคเกาหลีที่คัดลอกกลับมา server รับคำแปลเฉพาะเมื่อ `ko` ตรงกับบรรทัดนั้น (เลขอย่างเดียวกันเลื่อนไม่ได้: model เคยใส่คำแปลผิดเลข) บรรทัดที่ไม่ผ่านจะถูกขอใหม่
- เพิ่ม/แปล/แก้ ได้เฉพาะ Owner (ตรวจที่ server); ฉบับร่างคนอื่นมองไม่เห็น
- ชื่อคลิปและช่องมาจาก oEmbed; ดึงไม่ได้ก็แก้ชื่อเองได้
- ห้ามวางอะไรทับ player และต้องสูงอย่างน้อย 200px (กติกาของ YouTube)
- ทดสอบ 300 บรรทัด: `gemini-3.6-flash` ตอบครบใน 46 วินาที (ตอนทดสอบ `gemini-3.8-flash` ตอบ 503)
- ใช้ free tier: Google อาจนำข้อความไปปรับปรุง product

### Share link

```
/share/<share_id> ─▶ GET /api/share/<share_id> (ไม่ต้อง sign-in) ─▶ เฉพาะ Video ที่เผยแพร่แล้ว
```

- `share_id` สุ่ม 32 ตัว ไม่ใช้ YouTube id เพราะเดาได้
- ไม่ส่งบริบทที่ Owner เขียนไว้
- เป็น path เดียวใต้ `/api` ที่ไม่ผ่าน gate และลบ `x-learner-id` ที่ผู้เรียกส่งมา
- ยังไม่มีวิธียกเลิก link

## ORM (2026-12-22)

- Query ของแอปใช้ Drizzle; schema ที่ `apps/api/src/adapters/schema.ts`
- Migration ยังเป็น SQL ใน `migrations/` ผ่าน Wrangler เท่านั้น ห้ามใช้ `drizzle-kit push`
- ส่วนที่ยังเป็น `sql` ใน Drizzle: เขียนหลายแถวผ่าน `json_each` (D1 จำกัดจำนวน parameter), `json_patch`, เงื่อนไขของ `saveChunk`
- Better Auth เข้าถึง D1 ของตัวเอง

## 9. แหล่งอ้างอิง

- [Cloudflare Agents: Voice](https://developers.cloudflare.com/agents/communication-channels/voice/)
- [Workers AI models](https://developers.cloudflare.com/workers-ai/models/)
- [Workers AI: nova-3](https://developers.cloudflare.com/workers-ai/models/nova-3/)
- [AI Gateway Realtime](https://developers.cloudflare.com/ai-gateway/usage/websockets-api/realtime-api/)
- [Deepgram languages](https://developers.deepgram.com/docs/models-languages-overview)
- [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Gemini Live](https://ai.google.dev/gemini-api/docs/live)
- [OpenAI pricing](https://developers.openai.com/api/docs/pricing)
- [Azure pronunciation assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment)
- [Elysia on Cloudflare Worker](https://elysiajs.com/integrations/cloudflare-worker)

## PWA และ offline

- `apps/web/public/manifest.webmanifest` + `icon-*.png`: ติดตั้งเป็นแอปได้
- `apps/web/public/sw.js`: เก็บเฉพาะหน้าเปล่า (`index.html`) กับ CSS/JS ใน `/assets`
  - หน้า: ถาม network ก่อน ใช้ที่เก็บไว้เมื่อ offline
  - CSS/JS: ใช้ที่เก็บไว้ก่อน (ชื่อไฟล์มี hash)
  - `/api`, `/ws`, ข้อมูล, font, รูป: ไม่เก็บ
