# LearnLang

แอปฝึกพูดภาษาอังกฤษและเกาหลีด้วยการสวมบทบาทคุยกับ AI สำหรับกลุ่มคนเล็ก ๆ ที่มีรหัสสมัคร

## Language

**Learner (ผู้เรียน)**:
คนหนึ่งคนที่ใช้แอปฝึกพูด และเป็นเจ้าของ Preference กับข้อมูลการเรียนของตัวเอง
_Avoid_: user, account, member

**Preference**:
สิ่งที่ Learner เลือกไว้เองว่าอยากให้การฝึกเป็นอย่างไร ทั้งด้านหน้าจอและด้านการเรียน ไม่รวมข้อมูลที่เกิดจากการฝึก
_Avoid_: setting, config

**Level (ระดับความยาก)**:
Preference ที่กำหนดว่า AI คุยยากแค่ไหน ทั้งความเร็ว คำศัพท์ และความสุภาพ
_Avoid_: difficulty, grade

**Scenario (สถานการณ์)**:
โจทย์สวมบทบาทที่มีบทของ Learner และบทของ AI เป็นแบบมีมาให้ หรือ Learner สร้างเอง
_Avoid_: lesson, topic

**Session**:
การคุยฝึกหนึ่งครั้งตาม Scenario หนึ่ง ไม่ได้หมายถึงการ sign-in
_Avoid_: call, login session

**History (ประวัติ)**:
Session ที่ผ่านมาของ Learner พร้อมบทสนทนา
_Avoid_: log

**Owner (เจ้าของแอป)**:
Learner คนแรกที่สมัคร เป็นคนเดียวที่เพิ่มและแก้ Video ได้
_Avoid_: admin

**Video (วิดีโอ)**:
คลิป YouTube ที่มีคำบรรยายเกาหลี พร้อมคำแปลไทย ใช้ร่วมกันทุก Learner เมื่อ Owner เผยแพร่แล้ว ก่อนหน้านั้นเป็นฉบับร่าง
_Avoid_: lesson, clip

**Caption (คำบรรยาย)**:
หนึ่งบรรทัดของ Video: เวลาเริ่ม ข้อความเกาหลี และคำแปลไทย
_Avoid_: transcript, subtitle (Transcript ใช้กับบทสนทนาใน Session เท่านั้น)

**Reset link (ลิงก์ตั้งรหัสใหม่)**:
ที่อยู่ที่ส่งไปทางอีเมลของ Learner เพื่อให้ตั้งรหัสผ่านใหม่เอง ใช้ได้ครั้งเดียว
_Avoid_: invite, magic link

**Verification link (ลิงก์ยืนยันอีเมล)**:
ที่อยู่ที่ส่งไปทางอีเมลตอนสมัคร เพื่อยืนยันว่าอีเมลนั้นเป็นของคนสมัครจริง
_Avoid_: activation link, magic link

**Share link**:
ที่อยู่ของ Video ที่เผยแพร่แล้ว ใครได้ไปก็ดูได้โดยไม่ต้องเป็น Learner
_Avoid_: public page, invite
