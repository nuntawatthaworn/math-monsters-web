# สเปก: ย้าย server ห้องออนไลน์จาก Render (Express + Socket.IO) ไป Cloudflare Workers + Durable Objects (WebSocket)

สถานะ: BA เขียนแล้ว รอ dev ทำ · ห้าม deploy และห้าม commit (ผู้ใช้จะ `wrangler login` / deploy เอง)

## แนวทางที่ล็อกแล้ว (ไม่เสนอใหม่)
- โฟลเดอร์ใหม่ `worker/` มี `worker/wrangler.toml` (เปิด `nodejs_compat`), Worker entry ตอบ `/api/health` และ upgrade WebSocket ที่ `/ws` (ห้องฝึก/ประลอง) และ `/ws/fight` (ศึกออนไลน์) แล้วส่งต่อไป Durable Object
- DO ตัวเดียวทั้งระบบ: `env.GAME_ROOM.get(env.GAME_ROOM.idFromName('global'))` ถือทุกห้องไว้เหมือน process เดิม
  - shortcut: DO ตัวเดียวคอขวดเรื่องคนเล่นพร้อมกันและ latency (ทุกคนไป region เดียว) → **อัปเกรด:** เมื่อคนเล่นพร้อมกันเกินที่ฟรีรองรับได้ ให้แยก DO ต่อห้อง (`idFromName(roomCode)`)
- ไม่ใช้ hibernation API (`acceptWebSocket` / `webSocketMessage`) เพราะ `setTimeout` ของห้อง (quiz timer, battle timeline, ตั้งเวลาคำถามถัดไป) ต้องเดินต่อ ใช้ `WebSocketPair` + `ws.accept()` แบบธรรมดา
- Shim ฝั่ง server ทำ API เลียนแบบ Socket/Server ของ socket.io เพื่อให้ `roomManager.ts` และ `fightRooms.ts` แก้น้อยที่สุด
- Wrapper ฝั่ง client มี `emit / on / once / off / connect / disconnect / connected / timeout().emit / timeout().emitWithAck` แทน `socket.io-client`
- `npm run dev` ยังใช้ได้: `wrangler dev` ที่พอร์ต 3001 แทน `tsx watch server/index.ts` และ vite proxy `/ws` และ `/api`

---

## 1. รายการ API ของ Socket.IO ที่ใช้จริง (ต้องมีใน shim/wrapper ให้ครบ)

**ฝั่ง server**

| API | ที่ใช้ | ไฟล์ |
|---|---|---|
| `io.on('connection', fn)` | เปิดรับ socket ใหม่ (default namespace) | `server/index.ts:98` |
| `socket.on(event, fn)` | รับ event ทั้งหมด รวม `disconnect` | `server/index.ts:105-167`, `server/fightRooms.ts:147-314` |
| `socket.emit(event, ...args)` | ส่งให้ socket เดียว เช่น `quiz:result`, `fight:state`, `fight:closed` | `server/roomManager.ts:407,460`, `server/fightRooms.ts:61,102,122` |
| `socket.join(code)` / `socket.leave(code)` | เข้า/ออกห้อง (ใช้กับ `io.to`) | `server/roomManager.ts:183,231,242` |
| `socket.data.isAdmin` | เก็บสถานะแอดมินของ socket | `server/index.ts:100-102,156` |
| `socket.handshake.auth?.token` | token Supabase ที่ client ส่งมา | `server/index.ts:101` |
| `socket.handshake.headers` (`origin`, `host`, `x-forwarded-for`) | ใช้เช็ค local ใน `isLocalSocket` | `server/index.ts:67-96` |
| `socket.handshake.address` | ip ของ client ใน `isLocalSocket` | `server/index.ts:73` |
| `socket.id` | ใช้เป็น `playerId` ของผู้เล่น | `server/roomManager.ts:145,210` |
| ack callback (อาร์กิวเมนต์สุดท้ายของ handler) | `room:create`, `room:join`, `tutor:review`, `fight:create`, `fight:join`, `fight:clock`, ฯลฯ | `server/index.ts:107,115,150`, `server/fightRooms.ts:147-172` |
| `io.to(code).emit(event, payload)` | broadcast ทั้งห้อง `room:update` | `server/roomManager.ts:134` |
| `io.to(socketId).emit(event, payload)` | ส่งหา socket ตาม id (ประตูคำถามถัดไป) | `server/roomManager.ts:344,418` |
| `io.of(FIGHT_NAMESPACE)` และ `namespace.on('connection')` | namespace `/fight` (ค่า `'/fight'`) | `server/fightRooms.ts:112,139` |

**ฝั่ง client**

| API | ที่ใช้ | ไฟล์ |
|---|---|---|
| `io(url, opts)` + `autoConnect:false` / `connect()` / `disconnect()` | `OnlineFight.tsx` เปิดเอง; `MathMonstersGame.tsx` ต่อทันที | `src/games/fight/OnlineFight.tsx:106-129`, `src/games/mathmonsters/MathMonstersGame.tsx:148-158` |
| `opts.auth` เป็น **function** `(cb) => cb({token})` | ส่ง token ตอน handshake (ปัจจุบัน) | `src/games/mathmonsters/MathMonstersGame.tsx:150-152` |
| `opts.reconnection`, `reconnectionDelay`, `reconnectionDelayMax`, `timeout`, `transports` | ตั้งค่า reconnect | `MathMonstersGame.tsx:153-157`, `OnlineFight.tsx:107` |
| `socket.on` / `socket.once` | `connect`, `disconnect`, `connect_error`, `room:update`, `quiz:question`, `quiz:result`, `fight:state`, `fight:attack`, `fight:impact`, `fight:closed` | `MathMonstersGame.tsx:161-199`, `OnlineFight.tsx:110-117`, `OnlineFightBattle.tsx:65-66` |
| `socket.emit(event, ...args)` | ทุก event ฝั่ง client | `MathMonstersGame.tsx:84,100,240-275`, `OnlineFight.tsx:126-262`, `OnlineFightBattle.tsx:78,118,177` |
| `emit(event, payload, ackCb)` (ack ไม่มี timeout) | `room:create`, `room:join` — **cb รับ `res` ตรงๆ ไม่มี error ตัวแรก** | `MathMonstersGame.tsx:84-96,100-112` |
| `socket.timeout(ms).emit(event, ..., ackCb)` | `fight:create`, `fight:join`, `fight:clock` — **cb รับ `(err, ...args)`** | `OnlineFight.tsx:126-127,138` |
| `socket.timeout(ms).emitWithAck(event)` | `tutor:review` คืน Promise ของค่าที่ server ตอบ | `MathMonstersGame.tsx:281` |
| `socket.connected` | เช็คก่อน emit | `MathMonstersGame.tsx:211,225,280`, `OnlineFight.tsx:155` |
| `socket.id` | ไม่ได้ใช้ (ใช้ `playerId` จาก server แทน) | — |

**ข้อควรระวัง:** การ ack สองแบบ (มี/ไม่มี `.timeout`) ต่างกันที่รูปของ callback ต้องทำให้ wrapper ตรงตามนี้ทั้งสองแบบ

---

## 2. ส่วนที่ใช้ Node ได้แต่ Worker ไม่มี และวิธีแทน

| # | จุดที่มี | ไฟล์ | วิธีแทน |
|---|---|---|---|
| 1 | `import { existsSync, readFileSync } from 'node:fs'` + อ่าน `.env` ตอนโหลดโมดูล | `server/mathTutor.ts:1,7` | ลบทั้งหมด รับ key/model จาก `env` (`OPENAI_API_KEY` เป็น secret ผ่าน `wrangler secret put`, `OPENAI_TUTOR_MODEL` เป็น var) ส่งเข้า `reviewMistake(question, selectedAnswer, cfg)` |
| 2 | `parseEnv` จาก `node:util` | `server/mathTutor.ts:2,7` | ลบพร้อมข้อ 1 ไม่มี `.env` บน Worker |
| 3 | `process.env.*` อ่านตอนโหลดโมดูล | `server/adminAuth.ts:3-4`, `server/index.ts:13-14` | รับค่าจาก `env` ผ่าน constructor/parameter: `isAdminToken(token, {url, anonKey})`, `SUPABASE_URL` / `SUPABASE_ANON_KEY` เป็น var (ค่าเดียวกับ `VITE_SUPABASE_*` ซึ่งเป็น public อยู่แล้ว) |
| 4 | `import crypto from 'node:crypto'` (ใช้ `crypto.randomUUID()`) | `server/questionGenerator.ts:1,127` | ลบบรรทัด import; `crypto.randomUUID()` เป็น global ของ Workers อยู่แล้ว |
| 5 | `import { randomInt } from 'node:crypto'` | `server/fightRooms.ts:1,152` | แทนด้วย `crypto.getRandomValues(new Uint32Array(1))` ได้เลขเดียวกันช่วง 10000–99999 (ใช้ `10000 + (v % 90000)` ยอมรับ bias เล็กน้อยได้ ถ้าต้องเป๊ะให้ rejection sampling) |
| 6 | `performance.timeOrigin + performance.now()` เป็นเวลาในห้อง (`now()`) | `server/fightRooms.ts:40` | เปลี่ยนเป็น `Date.now()` ฝั่ง server (ค่าคงที่ `timeOrigin` ของ Worker ไม่แน่นอน ทำให้ deadline/clock sync ผิด). ฝั่ง client `OnlineFight.tsx:28` คงไว้ได้ |
| 7 | type `NodeJS.Timeout` | `server/roomManager.ts:51,52` | ใช้ `ReturnType<typeof setTimeout>` (fightRooms ใช้แบบนี้อยู่แล้ว) |
| 8 | `import type {...} from 'socket.io'` | `server/roomManager.ts:1`, `server/fightRooms.ts:2,5`, `server/index.ts:6` | ย้าย type ไป `worker/src/socketShim.ts` (ดูข้อ 4) แล้วแก้ import ให้ชี้ไฟล์นั้น |
| 9 | `express`, `cors`, `http`, `express.static(dist)`, `path`, `fs` | `server/index.ts` | ไม่ใช้บน Worker: `dist/` อยู่ที่ Cloudflare Pages อยู่แล้ว; health + CORS ทำใน `worker/src/index.ts` |
| 10 | `socket.handshake.address` (ip จริงของ client) | `server/index.ts:73` | shim ตั้ง `address = request.headers['cf-connecting-ip'] ?? '127.0.0.1'` (fallback เฉพาะตอน `wrangler dev` ที่ไม่มี header นี้) |
| 11 | `x-forwarded-for` | `server/index.ts:68` | คงตรรกะเดิม ค่า header จาก request ของ upgrade ยังอ่านได้ |

**ผลข้างเคียงที่ต้องรู้:** บน Worker ที่ deploy แล้ว `isLocalSocket` จะเป็น false เสมอ (มี `cf-connecting-ip` เป็น ip สาธารณะ) → ปุ่ม debug เพิ่มคะแนน (`quiz:debugAddScore`) เหลือเฉพาะแอดมิน ซึ่งถือว่ายอมรับได้ (ดูคำถามเปิด 3)

---

## 3. โปรโตคอล WebSocket (JSON text)

**เฟรม**
- client→server: `{"e": "<event>", "d": [ ...args ]}`
- client→server ที่ต้องการ ack: เพิ่ม `"ack": <จำนวนเต็มบวก>` (นับเพิ่มต่อ socket เริ่มที่ 1)
- server→client event: `{"e": "<event>", "d": [ ...args ]}`
- server→client ตอบ ack: `{"e": "__ack", "ack": <id เดิม>, "d": [ ...args ]}`
- `d` เป็นอาร์เรย์เสมอ (ตรงกับ `emit(event, ...args)` ของ socket.io) ค่า `undefined` ใน args จะกลายเป็น `null` ตามปกติของ JSON

**การ ack**
- ฝั่ง server: ถ้าเฟรมมี `ack` ให้ส่ง function `reply(...args)` เป็นอาร์กิวเมนต์สุดท้ายของ handler (เหมือน socket.io) ตอบแล้วส่ง `{"e":"__ack", ...}` กลับเมื่อเรียก `reply`
  - เช่น `fight:create` ไม่มี payload → handler รับ `(reply)`; `fight:setting` มี `(key, value)` และไม่มี ack
- ฝั่ง client: ถ้า emit มี callback:
  - ไม่มี `.timeout()` → `cb(...d)` (เช่น `res` ของ `room:create`)
  - มี `.timeout(ms)` → `cb(null, ...d)` เมื่อได้ ack; `cb(new Error('timeout'))` เมื่อเกิน ms แล้วลบ ack id ทิ้ง
  - `emitWithAck(event, ...args)` → Promise resolve ด้วย `d[0]`; reject เมื่อ timeout
- ack ที่ไม่มีผู้รับ (เช่น client หลุดก่อนได้รับ) ไม่ต้องเก็บ server ทิ้งได้

**Auth (ไม่ใส่ token ใน URL)**
- ถ้า wrapper ได้ตัวเลือก `auth` (function) ให้เรียกก่อนเปิด WebSocket แล้วส่งเฟรมแรกสุด `{"e":"__auth","d":[<token หรือ null>]}`
- server รับ `__auth` แล้ว `await isAdminToken(...)` และตั้ง `socket.data.isAdmin` (ทุกเฟรมถัดไปรอผลนี้ก่อนประมวลผลเพื่อกัน race กับ `quiz:debugAddScore`)
- `/ws/fight` ไม่ใช้ auth
- เหตุผล: token ใน query string จะเข้า log ของ edge/Cloudflare

**Lifecycle**
- client `connect` event ยิงหลัง WebSocket เปิด และส่ง `__auth` (ถ้ามี) แล้ว
- client `connect_error` ยิงเมื่อเปิดไม่ได้ (เช่น ไม่มีการตอบรับ) ตามด้วยไม่ reconnect ถ้า `reconnection:false`
- client `disconnect` ยิงเมื่อปิด (ฝั่ง server ปิดหรือ network หลุด)
- reconnect (เฉพาะ `reconnection:true`, ค่าเดิม): delay เริ่ม 1000 ms สูงสุด 3000 ms; ยิง `connect` ใหม่ทุกครั้ง (ให้ `MathMonstersGame` ส่ง pending action ต่อได้)
- **heartbeat:** client ส่ง `{"e":"__ping","d":[]}` ทุก 20 วินาที server ไม่ต้องตอบ (กันการปิด connection/DO ตอนว่าง)
- server เห็นเฟรม event ที่ไม่รู้จักหรือ JSON เสีย → ทิ้งเงียบ ๆ (ไม่ปิด socket)

**Routing (Worker)**
- `GET /api/health` → 200 `{"ok":true,"name":"Math Monsters Web Server"}` พร้อม header `Access-Control-Allow-Origin: *` (เพราะ Pages ดึงข้ามโดเมน)
- `Upgrade: websocket` ที่ `/ws` → DO ใช้ namespace `/` (ห้องฝึกและประลอง)
- `Upgrade: websocket` ที่ `/ws/fight` → DO ใช้ namespace `/fight`
- ใน DO: `const pair = new WebSocketPair(); pair[1].accept(); return new Response(null, {status:101, webSocket: pair[0]})`

**รูปแบบ client wrapper (`src/net/realtime.ts`)**
```ts
connectRealtime({ base: string /* origin หรือ '' */, path: '/ws' | '/ws/fight',
  auth?: (cb: (p: { token: string | null }) => void) => void,
  autoConnect?: boolean, reconnection?: boolean, reconnectionDelay?: number,
  reconnectionDelayMax?: number, timeout?: number }): RealtimeSocket
// RealtimeSocket: connected, connect(), disconnect(), emit(e, ...args), on(e, fn), once(e, fn), off(e, fn?),
//                 timeout(ms) -> { emit(e, ...args, cb?), emitWithAck(e, ...args): Promise<any> }
```
- `base` แปลง `https://` → `wss://`, `http://` → `ws://`; `base === ''` ใช้ `location` ปัจจุบัน (dev ผ่าน vite proxy)
- ตัวเลขใน `d` ส่งตามที่เป็น ไม่ต้องแปลง

---

## 4. ไฟล์ที่ต้องสร้าง / แก้ / ลบ

**สร้างใหม่**
- `worker/wrangler.toml` — `main = "src/index.ts"`, `compatibility_flags = ["nodejs_compat"]`, `compatibility_date` ล่าสุดที่ wrangler รับ, `[[durable_objects.bindings]] name="GAME_ROOM" class_name="GameRoom"`, `[[migrations]] tag="v1" new_sqlite_classes=["GameRoom"]` (ฟรีต้องใช้ SQLite-backed), `[vars]` `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `OPENAI_TUTOR_MODEL` (ไม่ใส่ `OPENAI_API_KEY` ในไฟล์นี้: เป็น secret)
- `worker/src/index.ts` — routing ตามข้อ 3, health, CORS
- `worker/src/gameRoom.ts` — class `GameRoom` (DO): สร้าง shim, `new RoomManager(io, cfg)`, `registerFightRooms(io)`, ผูก handler `connection` จาก `fetch`
- `worker/src/socketShim.ts` — shim Socket/Server (`id`, `data`, `handshake`, `emit`, `on`, `join`, `leave`, `disconnect`, `to().emit`, `of(ns).on('connection')`), codec JSON เฟรม (ข้อ 3), และ type ที่ server ใช้แทน socket.io
- `src/net/realtime.ts` — client wrapper (ข้อ 3)
- `src/net/serverUrl.ts` — ค่า URL ของ Worker ที่เดียว (แทน `DEFAULT_REMOTE_SERVER` ที่ซ้ำกันสองไฟล์)

**แก้**
- `server/roomManager.ts` — import type จาก shim (ข้อ 2.8), `NodeJS.Timeout` → `ReturnType<typeof setTimeout>` (ข้อ 2.7), รับ `cfg` ของ tutor
- `server/fightRooms.ts` — import type จาก shim, `randomInt` → crypto global (ข้อ 2.5), `now()` → `Date.now()` (ข้อ 2.6)
- `server/mathTutor.ts` — ลบ `node:fs` / `node:util` และการอ่าน `.env` (ข้อ 2.1–2.2), `reviewMistake(q, sel, cfg)`
- `server/adminAuth.ts` — `isAdminToken(token, cfg)` ไม่อ่าน `process.env`
- `server/questionGenerator.ts` — ลบ `import crypto from 'node:crypto'` (ข้อ 2.4)
- `src/games/mathmonsters/MathMonstersGame.tsx` — เปลี่ยน import จาก `socket.io-client` เป็น `connectRealtime`, ย้าย `auth` callback และตัวเลือก reconnect มาใส่ wrapper, `resolveServerUrl` ใช้ `src/net/serverUrl.ts` และตัดเงื่อนไข `.onrender.com`
- `src/games/fight/OnlineFight.tsx` — เปลี่ยน `io(...)` เป็น `connectRealtime({ path: '/ws/fight', reconnection: false })`, `OnlineFightSocket` type ใช้ type ของ wrapper, health URL ใช้ `serverUrl.ts`
- `src/games/fight/OnlineFightBattle.tsx` — แก้เฉพาะ type ของ `socket` ถ้ามีการ import type จาก `socket.io-client` (ตรวจก่อนแก้)
- `vite.config.ts` — proxy `/socket.io` (ws:true) → `/ws` (ws:true, target `http://localhost:3001`); คง `/api` → `http://localhost:3001`
- `package.json` — `dev:server` → `wrangler dev --config worker/wrangler.toml --port 3001`; เพิ่ม devDeps `wrangler`, `@cloudflare/workers-types`; หลังผ่าน acceptance แล้วค่อยลบ `express`, `cors`, `socket.io`, `socket.io-client`, `@types/cors`, `@types/express` และสคริปต์ `start` (ถ้า `server/index.ts` ถูกลบ); `typecheck` ต้องครอบคลุม `worker/`

**ลบ / ยกเลิก (หลัง acceptance ผ่านและผู้ใช้ยืนยัน)**
- `server/index.ts` — ใช้ Node + Socket.IO ไม่ได้แล้ว (เก็บไว้เป็น rollback ระหว่างทดสอบก่อนได้)
- `server/fightRooms.assert.ts` — ทดสอบด้วย socket.io จริง ใช้ไม่ได้หลังลบ dependency ให้แทนด้วย acceptance ข้อ 5 โดย qa
- `render.yaml` — ปิดบริการ Render หลังผู้ใช้ยืนยันว่า Worker ใช้งานได้

**ห้ามแก้ในงานนี้**
- `SPEC.md` (สเปกงานอื่น), `CLAUDE.md`, `README.md`, `docs/idle/HANDOFF.md` (มี session อื่นแก้ค้างอยู่) — เอกสารที่อ้าง `npm start` / Render ต้องอัปเดตเป็นงานแยกหลัง deploy
- `shared/*`, `src/games/fight/fightOnlineProtocol.ts`, `src/games/fight/fightRules.ts` และไฟล์เกม/UI อื่น — ไม่มี socket.io และไม่ต้องแก้

---

## 5. เกณฑ์ว่าเสร็จ (acceptance) สำหรับ qa ทดสอบในเบราว์เซอร์

เตรียม: `npm run dev` (vite 4777, wrangler 3001) เปิดแท็บ 2 หน้าต่าง (A = host, B = guest) สำหรับเคสหลายคน

**ก่อนเริ่ม (ทุกเคส)**
- [ ] `npm run typecheck` ผ่าน และ `npm run build` ผ่าน
- [ ] `grep -r "socket.io" src worker server` ไม่เจอการ import (ยกเว้นไฟล์ที่ระบุให้ลบ)
- [ ] `wrangler dev` ขึ้นโดยไม่มี error `node:` ใน log
- [ ] `GET http://localhost:4777/api/health` และ `GET http://localhost:3001/api/health` ตอบ `ok:true`
- [ ] Network ใน devtools: เห็น WebSocket `/ws` และ `/ws/fight` สถานะ 101; ไม่มี request `/socket.io/`

**โหมดหลายคนและโหมดฝึกคนเดียว (namespace `/ws`)**
- [ ] **สร้างห้อง:** A กด "สร้างห้อง" ใส่ชื่อ → เข้า lobby เห็นรหัสห้อง 4 ตัว และเห็นชื่อตัวเองในรายชื่อผู้เล่น 1 คน
- [ ] **เข้าห้อง:** B ใส่รหัสห้อง → ทั้งสองหน้าต่างเห็นผู้เล่น 2 คน; รหัสผิดขึ้นข้อความ `ไม่พบห้องรหัส "…"`
- [ ] **เลือกมอนสเตอร์:** B เปลี่ยนมอนสเตอร์ → A เห็นการเปลี่ยนภายในไม่เกิน 1 วินาที
- [ ] **ตั้งค่า (เฉพาะ host):** A เปลี่ยนเวลาและเปิด/ปิดประเภทโจทย์ได้ B กดไม่มีผล
- [ ] **เริ่มเกม:** A กดเริ่ม → ทั้งสองหน้าต่างเข้าหน้าตอบโจทย์และเห็นโจทย์ต่างกันได้ (ตัวเลือก 1 ข้อ 1 คำตอบ)
- [ ] **ตอบถูก:** คลิกคำตอบที่ถูก → ข้อความ "ถูกต้อง! +1 คะแนน" คะแนนเพิ่ม โจทย์ถัดไปมาหลัง 800 ms (หรือ 2200 ms ถ้าขึ้นร่าง)
- [ ] **ตอบผิด:** คลิกผิด → ปุ่มที่ผิดขึ้นสีแดง (`wrong`) และปุ่มที่ถูกขึ้นสีเขียว (`correct`) ตามที่ `QuizScreen.tsx:304-305` ทำอยู่แล้ว (ไม่มีข้อความเฉลยเป็นตัวหนังสือ — ข้อความคือ "ยังไม่ถูกนะ ลองข้อต่อไป!") ปุ่มทั้ง 4 ถูก disabled จนกว่าโจทย์ถัดไปจะมา = 800 ms (หรือ 2200 ms ถ้าขึ้นร่าง) ไม่มีการล็อกนานกว่านั้น
- [ ] **หมดเวลา:** ตั้งเวลาต่ำสุด รอจนหมด → หน้าจอเปลี่ยนไปหน้า battle (ภาพต่อสู้) แล้วเป็น results ไม่ค้าง
- [ ] **จบก่อนเวลา:** host กดจบ → เข้า battle ทันที
- [ ] **โหมดคนเดียวมีบอท:** สร้างห้องคนเดียว (solo) → เริ่ม → จบ → battle มีผู้เล่น 4 คน (ตัวเอง + บอท 3 ตัว) → results
- [ ] **รีเซ็ต:** host กด "กลับล็อบบี้" → กลับ lobby คะแนนเป็น 0 บอทหายไป
- [ ] **ขอคำอธิบาย (tutor):** solo ตอบผิดแล้วอยู่ results กดขอคำอธิบาย → ได้ข้อความภายใน 12 วินาที (แหล่ง `lesson` หรือ `ai` ก็ได้)
- [ ] **หลุดและกลับมา:** B ปิดแท็บ → A เห็น B `connected` เป็น false ไม่ค้างหรือ error; A ออกเอง → ห้องถูกลบ/เปลี่ยน host ตามที่ server ทำ
- [ ] **reconnect:** ตัดเน็ตชั่วคราว (offline ใน devtools) แล้วกลับ → หน้าเข้าใหม่เองภายใน 5 วินาที และคำสั่ง "สร้างห้อง" ที่ค้างไว้ถูกส่งซ้ำได้

**โหมดต่อสู้ออนไลน์ 2 จอ (namespace `/fight`)**
- [ ] **สร้าง/เข้าห้อง:** A "สร้างห้อง" → ได้รหัส 5 หลัก; B ใส่รหัสนั้น → ทั้งสองเห็นอีกฝั่ง; รหัสผิดขึ้น `ไม่พบห้อง…`; ห้องที่มี 2 คนแล้วคนที่ 3 ได้ `ห้องนี้เต็มแล้ว`
- [ ] **เลือกตัวละคร:** แต่ละคนเลือกได้ตัวของตัวเอง และตัวที่อีกฝั่งเลือกแล้วจะถูกล็อก
- [ ] **ตั้งค่า:** host เปลี่ยน mode (math/english), ตัวเลือก op, maxHp, minutes ได้ → B เห็นค่าตามทันที; B เปลี่ยนไม่ได้
- [ ] **พร้อม:** host ต้องเลือกตัวและตั้งค่าครบก่อนปุ่มพร้อม; ทั้งคู่กดพร้อม → เข้าหน้าโหลด → ทั้งคู่โหลดเสร็จ → เริ่มรอบ
- [ ] **โจทย์และโจมตี:** ทั้งสองจอเห็นโจทย์ของตัวเองและนับเวลาถอยหลังตรงกันภายใน 1 วินาที; ตอบถูกแล้ว ทั้งสองจอเห็นท่าโจมตีและ HP อีกฝั่งลด
- [ ] **ตอบผิด:** HP ตัวเองลดตามกติกา และขึ้นข้อความ `ผิด — เฉลย: … (-N HP)`
- [ ] **จบรอบ:** HP ฝั่งหนึ่งเป็น 0 หรือหมดเวลา → ทั้งสองจอเห็นผู้ชนะ และมีปุ่มแข่งอีกรอบ; ทั้งคู่กดอีกรอบ → รอบใหม่เริ่ม
- [ ] **ออกกลางคัน:** A ออกจากห้อง (หรือปิดแท็บ) → B เห็นข้อความ `อีกฝ่ายออกจากห้อง…` และกลับเมนู
- [ ] **โหลดค้าง:** (ไม่บังคับ) ปล่อยให้อีกฝั่งไม่โหลด 180 วินาที → `รอโหลดภาพเกินเวลา…` และกลับเมนู

**ไม่ผ่านเมื่อ:** มี error ใน console ที่ไม่อยู่ในรายการข้างบน, มี request polling `/socket.io/`, หน้าค้างหรือเวลาไม่ตรงกันเกิน 1 วินาที, หรือเคสใดขาดในรายการข้างบน

---

## คำถามเปิด (ผู้ใช้ตัดสินใจ / ต้องยืนยัน)
1. **URL ของ Worker** จะเป็นอะไร (เช่น `math-monsters-api.<subdomain>.workers.dev`) — BA ใส่ค่าเป็น placeholder ใน `src/net/serverUrl.ts`; ผู้ใช้ส่งค่าจริงหลัง deploy ก่อนเปิดใช้งาน
2. **เก็บ `server/index.ts` / `render.yaml` ไว้เป็น rollback หรือไม่** — ค่าเริ่มต้นของสเปก: เก็บไว้จนผู้ใช้ยืนยันว่า Worker ใช้งานได้จริง แล้วค่อยลบ
3. **ปุ่ม debug เพิ่มคะแนนบน Worker ที่ deploy** — ค่าเริ่มต้น: ใช้ได้เฉพาะแอดมิน (เพราะ `isLocalSocket` เช็ค ip จริง) ถ้าอยากให้ใช้ได้ในเครื่องผู้พัฒนาต้องบอกว่าจะยอมรับความเสี่ยงอะไร
4. **DO ไม่ hibernate และอาจถูก evict** — ค่าเริ่มต้น: ใช้ heartbeat 20 วินาที ถ้า DO ถูกเก็บไปห้องจะหายเหมือนตอนที่ Render รีสตาร์ต (ยอมรับได้หรือไม่)
5. **ขีดจำกัดแพลน Free ของ Workers/Durable Objects** (จำนวน request, GB-s, SQLite) ต้องตรวจเอกสารปัจจุบันก่อน deploy — BA ยังไม่ได้ยืนยันตัวเลขล่าสุด
6. **ใช้ `Date.now()` แทน `performance.timeOrigin + performance.now()` บนเซิร์ฟเวอร์** — ตัดสินใจไว้ตามข้อ 2.6 ถ้า qa เจอเวลานับถอยหลังคลาดเคลื่อนให้กลับมาพิจารณา
