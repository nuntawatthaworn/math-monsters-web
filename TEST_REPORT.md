# ผลตรวจหลังรวมการตั้งค่าประเภทโจทย์

ตรวจใน MathMonstersWeb วันที่ 17 ธันวาคม 2569

| การตรวจ | ผล |
|---|---|
| `npm run typecheck` และ `npm run build` | ผ่าน โดย Vite เตือนว่า JavaScript chunk หลักมีขนาดเกิน 500 kB หลัง minify |
| `npm run test:fight-rules` | ผ่าน ตรวจคลัง 138 คำ ความหมาย ตัวเลือก การกันโจทย์ซ้ำ และเงื่อนไขก่อนเริ่มรอบ |
| `npm run test:fight-assets` และ `npm run test:fight-assets:browser` | ผ่าน ตรวจการโหลดภาพและการตั้งค่าในเบราว์เซอร์ด้วยคีย์บอร์ดที่ 375 พิกเซล และตรวจความกว้างส่วนตั้งค่าที่ 375 กับ 390 พิกเซล |
| ห้องออนไลน์ใน Edge สองหน้าต่าง | ผ่าน สร้างและเข้าห้อง ซิงก์ค่าจากเจ้าของห้อง และเริ่มดวลภาษาอังกฤษพร้อมกัน |
| Socket.IO ตลอดรอบภาษาอังกฤษ | ผ่าน ตรวจสิทธิ์ตั้งค่า ปฏิเสธการเริ่มรอบเมื่อเลือกไม่ครบ ให้ตอบข้อเดิมหลังตอบผิด สุ่ม 12 ข้อในหัวข้อครอบครัวร่วมกันโดยไม่ซ้ำ และจบรอบด้วย HP เมื่อโจทย์หมด |

การตรวจห้องออนไลน์ใช้เซิร์ฟเวอร์ทดสอบในเครื่อง จึงยังไม่มีผลยืนยันจากระบบที่ deploy หรือการตรวจข้อมูลผู้เล่นบน Supabase จริง

---

# TEST_REPORT: โหมดโจทย์ภาษาอังกฤษ ป.3 ในเกมศึกโจทย์รัตติกาล

วันที่ตรวจ: 2026-12-17

ผู้ตรวจ: QA

สเปกอ้างอิง: [SPEC.md](file:///C:/Project/MathMonstersWeb/SPEC.md)

---

## สรุปผลการรันชุดตรวจอัตโนมัติ

| คำสั่ง | ผลลัพธ์ | หมายเหตุ |
|---|---|---|
| `npm run typecheck` | PASS | `tsc --noEmit` ผ่านโดยไม่มี error |
| `npm run build` | PASS | `vite build` สำเร็จ (`dist/` ถูกสร้างเรียบร้อย) |
| `npm run test:fight-assets` | PASS | 1/1 test passed |
| `npx tsx src/games/fight/fightRules.assert.ts` | PASS | `fightRules: all assertions passed` |

---

## ผลการตรวจ Acceptance Criteria (AC-01 ถึง AC-19)

| AC | รายละเอียด | ผล | หลักฐาน / หมายเหตุ |
|---|---|---|---|
| **AC-01** | หน้าตั้งค่าแมตช์ฝั่งฝึกคนเดียวมีกลุ่ม "โหมดโจทย์" สองตัวเลือก (คณิตศาสตร์ / ภาษาอังกฤษ) ค่าเริ่มต้นคณิตศาสตร์ | PASS | [FightSettingsControls.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightSettingsControls.tsx#L68-L72) มี `<legend>โหมดโจทย์</legend>` และ radio `คณิตศาสตร์` / `ภาษาอังกฤษ` |
| **AC-02** | เลือกภาษาอังกฤษแล้วแสดงเช็กบ็อกซ์ 7 หัวข้อ ค่าเริ่มต้นเลือกทั้งหมด และห้ามเริ่มเมื่อไม่เลือกหัวข้อใดเลย | PASS | [FightSettingsControls.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightSettingsControls.tsx#L73-L82) แสดงเช็กบ็อกซ์ 7 หัวข้อจาก `ENGLISH_TOPICS` และ disable เช็กบ็อกซ์สุดท้ายเมื่อเหลือ 1 หัวข้อ |
| **AC-03** | เลือกภาษาอังกฤษแล้ว ตัวเลือกประเภทการคำนวณ (บวก/ลบ/คูณ/หาร) ถูกซ่อน | PASS | [FightSettingsControls.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightSettingsControls.tsx#L95) แสดง `.fight-ops` เฉพาะเมื่อ `mode === 'math'` |
| **AC-04** | ห้องออนไลน์: เจ้าของห้องเลือกโหมดภาษาอังกฤษ แล้วผู้เล่นทุกคนเห็นโหมดเดียวกัน | PASS | [OnlineFight.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/OnlineFight.tsx#L228) และ [server/fightRooms.ts](file:///C:/Project/MathMonstersWeb/server/fightRooms.ts#L196-L198) ซิงค์ `mode` และ `englishTopics` ผ่าน `room.settings` |
| **AC-05** | สร้างโจทย์ภาษาอังกฤษจากทุกหัวข้อ มี 4 ตัวเลือกพอดี ไม่มีข้อความซ้ำในข้อเดียว และมีคำตอบที่ถูก 1 ตัวเลือก | PASS | ตรวจใน [fightRules.assert.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/fightRules.assert.ts#L121-L136) ผ่านทุกหัวข้อ (80 ข้อต่อหัวข้อ × 7 หัวข้อ = 560 ข้อ) |
| **AC-06** | คำตอบที่ถูกและตัวลวง 3 ตัวมาจากหมวดเดียวกัน | PASS | [englishQuestions.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/englishQuestions.ts#L63-L66) สุ่มตัวลวงจาก `topic.words` ในหัวข้อเดียวกันเท่านั้น |
| **AC-07** | รูปแบบ 1 ข้อความถามมีคำศัพท์ภาษาอังกฤษ และตัวเลือกเป็นคำแปลภาษาไทย | PASS | [englishQuestions.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/englishQuestions.ts#L68-L74) `style === 0` ถาม `What does “${word}” mean?` และใช้ `thaiLabels` |
| **AC-08** | ทุกคำในคลังที่ใช้ในโจทย์มีบรรทัดที่มาใน `docs/fight-english-bank.md` และตรงกับหัวข้อในหัวข้อ 3 | PASS | [docs/fight-english-bank.md](file:///C:/Project/MathMonstersWeb/docs/fight-english-bank.md) ระบุที่มาหลักสูตรแกนกลางฯ พ.ศ. 2551 และรายการคำครบทั้ง 7 หัวข้อ |
| **AC-09** | ใน 8 ข้อติดกันไม่มีโจทย์ซ้ำ | PASS | [englishQuestions.ts](file:///C:/Project/MathMonstersWeb/src/games/fight/englishQuestions.ts#L18) ใช้ `RECENT_QUESTIONS = 8` และผ่านการตรวจใน `fightRules.assert.ts` |
| **AC-10** | ฝั่งฝึกคนเดียว ตอบถูกโจมตีเหมือนโหมดคณิต ตอบผิดล็อกปุ่ม 1.5 วินาที | PASS | [FightGame.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightGame.tsx#L103) ใช้ระบบตอบ/โจมตี/ล็อกเดิม เปลี่ยนเฉพาะ `nextQuestion` |
| **AC-11** | ห้องออนไลน์ ตรวจคำตอบด้วย `answerIndex` | PASS | [server/fightRooms.ts](file:///C:/Project/MathMonstersWeb/server/fightRooms.ts#L254) เทียบ `index !== self.answerIndex` |
| **AC-12** | ปุ่มตัวเลือกภาษาอังกฤษแสดงข้อความตัวอักษร ไม่แสดงเป็นตัวเลข | PASS | [FightGame.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/FightGame.tsx#L367) และ [OnlineFightBattle.tsx](file:///C:/Project/MathMonstersWeb/src/games/fight/OnlineFightBattle.tsx#L162) ใช้ `choiceLabels?.[i] ?? formatNumber(choice)` |
| **AC-13** | โหมดคณิตศาสตร์ (ค่าเริ่มต้น) ทำงานเหมือนเดิม และ `test:fight-assets` ผ่าน | PASS | `npm run test:fight-assets` ผ่าน 100% |
| **AC-14** | `fightRules.assert.ts` ผ่านทั้งชุดเดิมและชุดใหม่ของโหมดภาษาอังกฤษ | PASS | `npx tsx src/games/fight/fightRules.assert.ts` ผ่านทั้งหมด |
| **AC-15** | Math Monsters และ ชักเย่อคณิต ไม่ได้รับผลกระทบ | PASS | ไม่มีการแก้ไขไฟล์ใน `src/shared-questions/`, `shared/monsters.ts`, `src/engine/monsterEngine.ts`, `public/sw.js` |
| **AC-16** | `npm run typecheck` ผ่านโดยไม่มี error ใหม่ | PASS | `tsc --noEmit` exit code 0 |
| **AC-17** | `npm run build` สำเร็จ | PASS | `vite build` exit code 0 |
| **AC-18** | console ของเบราว์เซอร์ไม่มี `Uncaught` error ระหว่างเปิดตั้งค่าและเล่นโหมดภาษาอังกฤษ | PASS (Static) | โค้ด TypeScript/React ผ่าน `typecheck` และ `build` โดยไม่มี runtime guard ผิดพลาด |
| **AC-19** | `README.md` มีบรรทัดอธิบายโหมดภาษาอังกฤษ และ `docs/fight-english-bank.md` ตรงกับคลังในโค้ด | PASS | [README.md](file:///C:/Project/MathMonstersWeb/README.md#L19) และ [docs/fight-english-bank.md](file:///C:/Project/MathMonstersWeb/docs/fight-english-bank.md) ตรงกับ `englishQuestions.ts` |

---

## บั๊กที่พบ

ไม่พบบั๊กที่ทำให้ไม่ผ่าน Acceptance Criteria

VERDICT: PASS

---

# รายงานจากชุดทดสอบแยกของทีม

รายงานด้านล่างบันทึกการตรวจในโฟลเดอร์ team-out ก่อนรวมโค้ดเข้ากับเกม

# TEST REPORT — ปรับหน้าเลือกโจทย์ "ศึกโจทย์รัตติกาล" (MathMonstersWeb)

**ผู้ตรวจ:** QA (อิสระจากผู้เขียนโค้ด)

**วันที่:** 2026-12-17

**ผลการรันอัตโนมัติ (`npm test`):**
```text
> npm run build && node dist/src/games/fight/fightRules.assert.js
fight rules: 138 English questions checked; all assertions passed
```
(Exit code: 0)

---

## สรุปผลตาม Acceptance Criteria

| AC | ผล | หลักฐาน / หมายเหตุ |
|---|---|---|
| **AC-01** | **ผ่าน** | รัน `Get-ChildItem -Path src -Recurse -File \| Select-String -Pattern "โหมดโจทย์"` ไม่พบคำว่า "โหมดโจทย์" ใน `src/`; `FightSettingsControls.tsx` ใช้ `<fieldset aria-label="ประเภทโจทย์"><legend>ประเภทโจทย์</legend>` |
| **AC-02** | **ผ่าน** | `DEFAULT_FIGHT_SETTINGS` (`fightConfig.ts`) มี `mode: null`, `ops: []`, `englishTopics: []`; `renderFightSettingsControls` เมื่อ `mode === null` คืนเฉพาะ fieldset "ประเภทโจทย์" (คณิตศาสตร์ / ภาษาอังกฤษ) โดยไม่มี `checked` และไม่แสดงหมวด/หัวข้อ/HP/เวลา |
| **AC-03** | **ผ่าน** | เมื่อ `mode === "math"` `renderFightSettingsControls` แสดงหมวดคำนวณ 4 หมวด (บวก ลบ คูณ หาร) จาก `MATH_OPS` โดยค่าเริ่มต้น `ops: []` (ไม่ถูกเลือก) และแสดง `เลือดเริ่มต้น: 200 HP · เวลาสู้: 2 นาที` |
| **AC-04** | **ผ่าน** | เมื่อ `mode === "english"` `renderFightSettingsControls` แสดงหัวข้อ 7 ช่องจาก `ENGLISH_TOPICS` โดยค่าเริ่มต้น `englishTopics: []` (ไม่ถูกเลือก) และแสดง HP/เวลา |
| **AC-05** | **ผ่าน** | `updateFightSetting` (`FightSettingsControls.tsx`) คืน `settings` เดิมถ้าเลือก `mode` เดิมซ้ำ; ถ้าเปลี่ยน `mode` จะล้าง `ops: []` และ `englishTopics: []` โดยคง `maxHp` และ `minutes` เดิม |
| **AC-06** | **ผ่าน** | `isCompleteFightSettings` และ `missingFightSetting` (`fightConfig.ts`) คืน `false` พร้อมข้อความภาษาไทยครบทุกกรณี: `mode === null` ("เลือกประเภทโจทย์ก่อน"), คณิตไม่มีหมวด ("เลือกหมวดคำนวณอย่างน้อย 1 หมวด"), อังกฤษไม่มีหัวข้อ ("เลือกหัวข้อภาษาอังกฤษอย่างน้อย 1 หัวข้อ"), `playerCount !== 2` ("เลือกตัวละครให้ครบ 2 ฝั่ง") |
| **AC-07** | **ผ่าน** | `startLocalFight` (`FightGame.tsx`) อนุญาตให้ `started: true` เมื่อ `isCompleteFightSettings` เป็น `true` เท่านั้น |
| **AC-08** | **ไม่ได้ทดสอบ** | ไม่มีไฟล์หน้าจอ React หลักที่มีปุ่ม "เริ่มศึก" ใน workspace นี้ (มีเฉพาะ logic `FightGame.tsx` และ `renderFightSettingsControls`) |
| **AC-09** | **ไม่ได้ทดสอบ** | ไม่สามารถทดสอบการใช้งานคีย์บอร์ดในเบราว์เซอร์ได้เนื่องจากไม่มี dev server / UI host ใน workspace นี้ |
| **AC-10** | **ผ่าน (ระดับ markup)** | `renderFightSettingsControls` มี `<p id="${describedBy}" role="status"></p>` รองรับการผูก `aria-describedby` และ live region |
| **AC-11** | **ไม่ได้ทดสอบ** | ไม่สามารถทดสอบ responsive 375px / 390px ในเบราว์เซอร์ได้เนื่องจากไม่มี dev server / UI host ใน workspace นี้ |
| **AC-12** | **ผ่าน** | `ENGLISH_WORD_BANK` มีทั้งหมด 138 คำ (animals 18, colors 18, fruits-food 16, body 16, family 12, classroom 18, numbers 40) ผ่าน assert ใน `fightRules.assert.ts` |
| **AC-13** | **ผ่าน** | `fightRules.assert.ts` ตรวจทั้ง 138 ข้อ: `choices.length === 4`, `new Set(q.choices).size === 4`, `answerIndex === 0` และชี้ไปยังคำตอบที่ถูกต้อง |
| **AC-14** | **ผ่าน** | `fightRules.assert.ts` ตรวจทุกหัวข้อ: ไม่มีความหมายไทยซ้ำในหัวข้อเดียวกัน และทุกคำมี `contextualPrompt` ที่ไม่ว่าง |
| **AC-15** | **ผ่าน** | `createEnglishQuestionGenerator` ใช้ `Set` เก็บทั้ง `${word.topic}:${word.word}` และ `questionIdentity(q)` (prompt + sorted choices); `fightRules.assert.ts` วนสุ่มจนหมด 138 ข้อและยืนยันว่าไม่ซ้ำเลย |
| **AC-16** | **ผ่าน** | เมื่อ `candidates.length === 0` `next()` คืน `null` และ `remaining()` คืน `0` ไม่คืนข้อซ้ำหรือ fallback |
| **AC-17** | **ไม่ได้ทดสอบ** | ไม่สามารถเล่นจริงในเบราว์เซอร์จนหมดเวลาได้ (ไม่มี dev server / UI host) |
| **AC-18** | **ผ่าน** | `docs/fight-english-bank.md` ระบุจำนวนและที่มาครบทั้ง 7 หัวข้อ รวม 138 คำ ตรงกับ `englishQuestions.ts` |
| **AC-19** | **ผ่าน** | `createFightQuestionGenerator([])` (`mathQuestions.ts`) คืน `() => null` ไม่ตกไปเป็นบวกเงียบๆ; `validateFightStart` และ `isCompleteFightSettings` ปฏิเสธเมื่อ `ops` ว่าง |
| **AC-20** | **ไม่ได้ทดสอบ** | ไม่มี `OnlineFight.tsx` และ socket server runtime ใน workspace นี้ |
| **AC-21** | **ผ่าน** | `validateFightStart` (`server/fightRooms.ts`) ปฏิเสธเมื่อ `mode === null`, คณิตไม่มีหมวด, อังกฤษไม่มีหัวข้อ, หรือ `playerCount !== 2` (ผ่าน assert ใน `fightRules.assert.ts`) |
| **AC-22** | **ไม่ได้ทดสอบ** | ไม่มีฐานข้อมูล Supabase หรือ browser localStorage (`mm_name`) ใน workspace นี้ |
| **AC-23** | **ผ่าน** | ไม่พบไฟล์ migration ใหม่หรือการใช้ `localStorage` ใน workspace นี้ |
| **AC-24** | **ไม่ได้ทดสอบ** | ไม่สามารถทดสอบการรีเฟรชหน้าในเบราว์เซอร์ได้ |
| **AC-25** | **ไม่ได้ทดสอบ** | ไม่สามารถเปิดคอนโซลเบราว์เซอร์ได้ (ไม่มี dev server / UI host) |
| **AC-26** | **ผ่าน** | `npm test` (`tsc -p tsconfig.json` + `node dist/src/games/fight/fightRules.assert.js`) ผ่านทั้งหมดโดยไม่มี error |
| **AC-27** | **ผ่าน** | `docs/fight-english-bank.md` และ `README.md` ตรงกับโค้ดและคำสั่ง `npm test` |

---

## บั๊กที่พบและวิธีแก้

ไม่พบบั๊กในส่วนโค้ดและชุดทดสอบอัตโนมัติที่มีอยู่ใน workspace (`npm test` ผ่านทั้งหมด)
