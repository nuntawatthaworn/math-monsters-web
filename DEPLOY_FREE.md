# วิธีเปิดเว็บเกม Math Monsters ออนไลน์ฟรี 100% + ชื่อเว็บสั้นเข้าเกมง่าย

โครงสร้างแบบแยก 2 ส่วนฟรี เพื่อให้เข้าหน้าเกมไวใน 1 วินาที โหลดรูปมอนสเตอร์ (~166 MB) ลื่นไม่ติดโควต้าแบนด์วิดท์ และไม่ติดหน้าจอรอภาษาอังกฤษของเซิร์ฟเวอร์ฟรี:

1. **Render.com (Free)** — รันระบบห้องและตรวจโจทย์ (`server/index.ts`) ที่โซน Singapore
2. **Cloudflare Pages (Free)** — เปิดหน้าเว็บเกม + รูปมอนสเตอร์ทั้งหมด พร้อมได้ชื่อสั้นๆ เช่น **`mathmon.pages.dev`**

---

## ขั้นตอนที่ 1: นำโค้ดขึ้น GitHub
อัปโหลดโฟลเดอร์โปรเจกต์ `MathMonstersWeb` นี้ขึ้น GitHub Repository ของคุณ (จะเป็น Private หรือ Public ก็ได้)

---

## ขั้นตอนที่ 2: เปิดเซิร์ฟเวอร์หลังบ้านฟรีบน Render.com
1. สมัคร/เข้าเว็บ **https://render.com** (ล็อกอินด้วย GitHub ได้เลย ไม่ต้องใช้บัตรเครดิตสำหรับ Web Service ฟรี)
2. กด **New +** → เลือก **Blueprint** (หรือ **Web Service**) แล้วเลือก Repo GitHub ของโปรเจกต์นี้
   - หากเลือก **Blueprint**: ระบบจะอ่านไฟล์ `render.yaml` ตั้งค่า Region `Singapore` และแผน `Free` ให้อัตโนมัติ กด **Apply** ได้เลย
   - หากเลือก **Web Service** เอง:
     - **Region:** `Singapore (Southeast Asia)`
     - **Build Command:** `npm install`
     - **Start Command:** `npm start`
     - **Instance Type:** `Free`
3. พอ Deploy เสร็จ คัดลอกลิงก์ที่ได้เก็บไว้ (เช่น `https://math-monsters-api.onrender.com`)

---

## ขั้นตอนที่ 3: เปิดหน้าเว็บเกมชื่อสั้นฟรีบน Cloudflare Pages
1. สมัคร/เข้าเว็บ **https://dash.cloudflare.com** → เมนูซ้ายเลือก **Workers & Pages** → กด **Create** → แท็บ **Pages** → **Connect to Git**
2. เลือก Repo GitHub เดียวกัน แล้วตั้งค่าดังนี้:
   - **Project name (ชื่อเว็บของคุณ!):** ตั้งให้สั้นและจำง่าย เช่น `mathmon` หรือ `mm-p3`
     *(จะได้เว็บเข้าเกมสั้นๆ ทันทีคือ **`mathmon.pages.dev`**)*
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. กดเปิดหัวข้อ **Environment variables** แล้วเพิ่ม 1 ตัว:
   - Variable name: `VITE_SERVER_URL`
   - Value: วางลิงก์จาก Render ในขั้นตอนที่ 2 (เช่น `https://math-monsters-api.onrender.com`)
4. กด **Save and Deploy** รอประมาณ 1–2 นาที พร้อมเล่นออนไลน์ทันที!

---

## ทริคเสริมให้เด็กๆ เข้าห้องไวที่สุด
- **ไม่ต้องพิมพ์เว็บเลย:** พอครู/หัวหน้าห้องกด **"สร้างห้องเรียน"** ในหน้า Lobby จะมีปุ่มสีเหลือง **"QR เข้าห้อง"** กดเปิดขึ้นจอใหญ่ให้นักเรียนเอามือถือ/แท็บเล็ตสแกนเด้งเข้าห้องนั้นได้ทันที
- **อยากให้ลิงก์พิมพ์สั้นลงไปอีก:** นำ `https://mathmon.pages.dev` ไปย่อฟรีที่ **https://s.id** หรือ **https://is.gd** เพื่อตั้งชื่อสั้นจิ๋ว เช่น **`s.id/mathmon`** ได้เลย
- **ก่อนเริ่มคาบเรียน 1 นาที:** ครูเปิดหน้าเว็บทิ้งไว้ก่อน 1 ครั้ง เซิร์ฟเวอร์จะตื่นพร้อมรับนักเรียนทั้งห้องแบบไม่ต้องรอแม้แต่วินาทีเดียว!
