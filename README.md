# Math Monsters Web

## รันในเครื่อง

1. ใช้ Node.js 22 ขึ้นไป แล้วรัน `npm ci`
2. คัดลอก `.env.example` เป็น `.env` และตั้งค่า `VITE_SUPABASE_URL` กับ `VITE_SUPABASE_ANON_KEY` สำหรับลงชื่อเข้าใช้
3. รัน `npm run dev` แล้วเปิด http://localhost:5555 ฝั่ง API และ Socket.IO ใช้พอร์ต 3001

รัน `npm run build` เพื่อสร้าง `dist/` แล้วใช้ `npm start` เพื่อเปิดเซิร์ฟเวอร์ที่ http://localhost:3001

## ตรวจและทดสอบการโหลดภาพศึกรัตติกาล

- `npm run check:fight-assets` ตรวจไฟล์ใน `public/` และรายงาน OK หรือ FAIL ของนักสู้ทุกตัว ฉาก และเพลง
- `npm run check:fight-assets -- dist` ตรวจชุดไฟล์หลัง build ทั้งสองคำสั่งต้องมี Python พร้อม Pillow (`python -m pip install Pillow`) และตั้ง `PYTHON` ได้หากใช้ชื่อคำสั่งอื่น
- `npm run test:fight-assets` ทดสอบการใช้แคช การตรวจขนาดภาพ และการโหลดใหม่เมื่อเครือข่ายกลับมา
- `npm run test:fight-assets:browser` เปิดเซิร์ฟเวอร์ทดสอบชั่วคราวและใช้ Edge แบบ headless หากใช้ Chrome ให้ตั้ง `BROWSER_CHANNEL=chrome` เทสต์นี้ตรวจหน้ารอโหลด จำนวนครั้งที่ลองใหม่ การกู้คืน และการเริ่มรอบจากแคช
- `npm run typecheck` และ `npm run build` ตรวจ TypeScript และ production build

GameHub ดาวน์โหลดภาพนักสู้ 34 ตัวและฉาก 7 ฉาก ควบคู่กับชุดเพลงที่ใช้ในเกม รายการของศึกรัตติกาลรวม 145 ไฟล์ ขนาดประมาณ 39.6 MB โดยเพลงสองเพลงอยู่ในรายการโหลดของ GameHub อยู่แล้ว หากภาพของรอบใดโหลดล้มเหลว ให้กด **โหลดใหม่** ในเกมเพื่อดึงเฉพาะไฟล์ที่ยังไม่พร้อม
