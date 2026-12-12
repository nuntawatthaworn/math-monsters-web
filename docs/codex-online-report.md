# ศึกโจทย์รัตติกาลออนไลน์

หน้าแรกมีโหมดเล่นเครื่องเดียว สร้างห้อง และเข้าห้องด้วยรหัส 5 หลัก ผู้สร้างเป็นผู้เล่น 1 และเลือกหมวดโจทย์ เมื่อทั้งสองคนพร้อมและโหลดภาพเสร็จ เซิร์ฟเวอร์จึงเริ่มจับเวลา เซิร์ฟเวอร์ใช้ `fightRules.ts` คำนวณผลการต่อสู้และส่งโจทย์ให้เฉพาะเจ้าของโดยไม่มีฟิลด์เฉลย

เมื่ออีกฝ่ายออกหรือหลุด ระบบแจ้งเตือน กลับหน้าแรก และลบห้อง หากทั้งสองคนกดดวลใหม่ ระบบใช้รหัส ตัวละคร และหมวดเดิม พร้อมสุ่มฉากใหม่

## วิธีรันทดสอบ

```powershell
npm run typecheck
npm run build
npx --no-install tsx src/games/fight/fightRules.assert.ts
npx --no-install tsx server/fightRooms.assert.ts
npx --no-install tsx server/fightRooms.assert.ts --wait-for-timeout
```

สคริปต์ออนไลน์เปิดเซิร์ฟเวอร์ทดสอบเองและเล่นจน KO ตัวเลือก `--wait-for-timeout` เพิ่มการรอจนครบ 120 วินาทีเพื่อทดสอบผลเสมอ หาก `tsx` ใช้งานไม่ได้บน Windows ที่จำกัดสิทธิ์ ใช้ `esbuild` ที่ติดตั้งอยู่แล้วสำหรับสอง assert ได้

```powershell
node -e "require('esbuild').buildSync({entryPoints:['src/games/fight/fightRules.assert.ts','server/fightRooms.assert.ts'],bundle:true,platform:'node',packages:'external',format:'cjs',outdir:'.fight-assert-build',outExtension:{'.js':'.cjs'}})"
node .fight-assert-build/src/games/fight/fightRules.assert.cjs
node .fight-assert-build/server/fightRooms.assert.cjs --wait-for-timeout
```

## ผลการตรวจ

- `typecheck` และ `build` ผ่าน โดย Vite แจ้งเตือนขนาด bundle
- Assert เดิมและการดวลออนไลน์จน KO ผ่าน ครอบคลุมรหัสผิด ห้องเต็ม สิทธิ์เลือกหมวด โจทย์ส่วนตัว การรอโหลด คำตอบผิดและส่งซ้ำ การดวลใหม่ และการลบห้องเมื่อหลุด
- เมื่อปล่อยให้หมดเวลา 120 วินาทีโดย HP เท่ากัน ทั้งสองฝั่งได้รับผลเสมอตรงกัน
- ทดสอบ Chromium สองหน้าต่างโดยจำลองมือถือขนาด 320 และ 360 พิกเซล ตรวจโหมดเครื่องเดียว การรออีกฝ่ายโหลดภาพ การตอบด้วยคีย์และการแตะ HP ที่ตรงกัน และการกลับหน้าแรกเมื่ออีกฝ่ายออก
- ยังไม่ได้ทดสอบกับอุปกรณ์จริงสองเครื่องหรือบนเซิร์ฟเวอร์ production เมื่อแยกโฮสต์ frontend กับ backend ให้กำหนด `VITE_SERVER_URL` เป็น URL ของ backend ตอน build
