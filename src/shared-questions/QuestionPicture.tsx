import type { ReactNode } from 'react';
import type { TugQuestion } from './tugQuestions';
import { RulerPicture } from './RulerPicture';
import { digitalText, dialWindowKg } from './weightTopics';

// ภาพประกอบโจทย์ทั้งหมดแสดงในการ์ดทับครึ่งสนามของทีม (ไม้บรรทัด ของ 1–2 ชิ้น รูปทรง)
// ไอคอนของ: emoji เฉพาะที่เป็น Unicode 11 หรือเก่ากว่า (Windows 10 แสดงได้) ที่เหลือวาด SVG viewBox 40×40 เส้นหนา สีแบน
// ทุกชิ้นวาดขนาดเท่ากัน (ไม่ย่อสัดส่วนจริง) จึงไม่บอกว่าชิ้นไหนยาวหรือสูงกว่า
type Icon = { emoji: string } | { svg: ReactNode };
const E = (emoji: string): Icon => ({ emoji });
const S = (svg: ReactNode): Icon => ({ svg });

const box = (fill: string) => (
  <>
    <rect x="5" y="13" width="30" height="20" rx="3" fill={fill} />
    <rect x="5" y="13" width="30" height="6" rx="2" fill="#00000033" />
  </>
);

const ITEM_ICONS: Record<string, Icon> = {
  // 9.1 ของในหนังสือ (ไม้บรรทัดวาดตามรูปร่างใน RulerPicture ไอคอนนี้ใช้เฉพาะเช็กว่ามีภาพ)
  // หลอดยาสีฟัน: ตัวหลอดแบนมีรอยบีบปลาย และฝาสีเข้มทางขวา
  'หลอดยาสีฟัน': S(<>
    <rect x="4" y="12" width="23" height="16" rx="3" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1.2" />
    <path d="M7 12 V28 M10 12 V28" stroke="#1e3a8a" strokeWidth="1" />
    <rect x="14" y="17" width="9" height="6" rx="1" fill="#fff" opacity=".7" />
    <rect x="27" y="14" width="9" height="12" rx="2" fill="#1e3a8a" />
    <path d="M30 14 V26 M33 14 V26" stroke="#60a5fa" strokeWidth=".8" />
  </>),
  'แปรงสีฟัน': S(<><rect x="4" y="18" width="26" height="4" rx="2" fill="#22c55e" /><rect x="28" y="15" width="8" height="10" rx="2" fill="#38bdf8" /></>),
  'ที่แขวนกระดาษทิชชู': S(<><rect x="22" y="26" width="14" height="6" rx="1" fill="#f8fafc" stroke="#64748b" strokeWidth="1.2" /><circle cx="16" cy="20" r="12" fill="#f8fafc" stroke="#64748b" strokeWidth="2.2" /><circle cx="16" cy="20" r="4.5" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" /></>),
  'ที่วางสบู่': S(<><rect x="4" y="25" width="32" height="6" rx="2" fill="#94a3b8" /><rect x="10" y="16" width="20" height="9" rx="4" fill="#f9a8d4" /></>),
  'กระจก': S(<><ellipse cx="20" cy="17" rx="11" ry="13" fill="#bae6fd" stroke="#475569" strokeWidth="2.5" /><rect x="18" y="29" width="4" height="8" fill="#475569" /></>),
  'ขวดน้ำยาบ้วนปาก': E('🧴'),
  'ขวดยาสระผม': E('🧴'),
  'ขวดเจลล้างมือ': E('🧴'),
  'สีเทียน': E('🖍️'),
  'กล่องลวดเย็บกระดาษ': S(box('#94a3b8')),
  'กาวแท่ง': S(<><rect x="6" y="15" width="24" height="10" rx="2" fill="#f5f5f4" stroke="#78716c" /><rect x="30" y="15" width="6" height="10" rx="1" fill="#2563eb" /></>),
  'กบเหลาดินสอ': S(<><rect x="6" y="12" width="28" height="16" rx="4" fill="#f97316" /><circle cx="20" cy="20" r="5" fill="#fef3c7" stroke="#7c2d12" strokeWidth="1.5" /></>),
  'ริบบิ้น': E('🎀'),
  'เชือก': S(<path d="M4 28 C12 8 20 36 28 16 S36 22 36 14" fill="none" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />),
  'แถบกระดาษ': S(<><rect x="4" y="14" width="32" height="12" rx="1.5" fill="#a78bfa" stroke="#5b21b6" strokeWidth="1.5" /><path d="M9 20 H31" stroke="#ede9fe" strokeWidth="1.5" strokeDasharray="3 3" /></>),
  'ดินสอ': E('✏️'),
  'ไม้เสียบลูกชิ้น': S(<><line x1="5" y1="35" x2="35" y2="5" stroke="#d6a86b" strokeWidth="2.5" strokeLinecap="round" /><circle cx="14" cy="26" r="4" fill="#f97316" /><circle cx="24" cy="16" r="4" fill="#f97316" /></>),
  // 9.6 ตระกูลความยาว
  'มดแดง': S(<>
    <path d="M12 18 L8 9 M14 17 L17 8" stroke="#7f1d1d" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    <path d="M14 24 L8 31 M19 25 V32 M25 24 L31 31" stroke="#7f1d1d" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="10" cy="20" r="4.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
    <circle cx="20" cy="20" r="4.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
    <ellipse cx="30" cy="20" rx="6" ry="5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
  </>),
  'หนอนคืบ': S(<>
    <path d="M2 37 H38" stroke="#a3a3a3" strokeWidth="1.5" />
    <circle cx="8" cy="32" r="4.5" fill="#84cc16" stroke="#3f6212" strokeWidth="1.3" />
    <circle cx="14" cy="24" r="4.5" fill="#84cc16" stroke="#3f6212" strokeWidth="1.3" />
    <circle cx="21" cy="21" r="4.5" fill="#84cc16" stroke="#3f6212" strokeWidth="1.3" />
    <circle cx="28" cy="24" r="4.5" fill="#84cc16" stroke="#3f6212" strokeWidth="1.3" />
    <circle cx="34" cy="30" r="5.5" fill="#65a30d" stroke="#3f6212" strokeWidth="1.3" />
    <circle cx="36" cy="28" r="1.2" fill="#fff" />
  </>),
  // เมล็ดรูปไต: มีรอยแยกรูปเว้า (ขั้วเมล็ด) และเงาสะท้อนสีอ่อน
  'เมล็ดถั่วแดง': S(<>
    <path d="M7 22 C5 12 14 7 21 10 C29 13 35 20 33 28 C31 35 22 36 17 31 C13 27 9 28 7 22 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
    <path d="M13 26 C17 21 22 22 25 25" fill="none" stroke="#7f1d1d" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M12 16 C15 12 19 12 22 13" fill="none" stroke="#fecaca" strokeWidth="2" strokeLinecap="round" />
  </>),
  // ฝักถั่วเขียวที่มีเมล็ดถั่วเขียวกลม ๆ อยู่ข้างใน 3 เม็ด
  'เมล็ดถั่วเขียว': S(<>
    <path d="M3 24 C7 12 31 11 37 21 C31 31 10 33 3 24 Z" fill="#15803d" stroke="#14532d" strokeWidth="1.3" strokeLinejoin="round" />
    <circle cx="13" cy="22" r="4" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
    <circle cx="21" cy="21" r="4" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
    <circle cx="29" cy="22" r="4" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
    <circle cx="12" cy="20.5" r="1" fill="#dcfce7" /><circle cx="20" cy="19.5" r="1" fill="#dcfce7" /><circle cx="28" cy="20.5" r="1" fill="#dcfce7" />
  </>),
  'คลิปหนีบกระดาษ': S(<path d="M14 26 V12 a6 6 0 0 1 12 0 V28 a4 4 0 0 1 -8 0 V16" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" />),
  'ตะปู': S(<>
    <rect x="9" y="5" width="22" height="6" rx="3" fill="#64748b" stroke="#334155" strokeWidth="1.2" />
    <path d="M16 11 H24 L22 33 L20 37 L18 33 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" strokeLinejoin="round" />
  </>),
  'ต้นกล้าถั่วงอก': S(<>
    <path d="M20 33 V16" stroke="#a16207" strokeWidth="5" strokeLinecap="round" />
    <path d="M20 33 V16" stroke="#fef9c3" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M20 16 C14 16 10 12 9 6 C15 6 20 9 20 16 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.2" />
    <path d="M20 16 C26 16 30 12 31 6 C25 6 20 9 20 16 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.2" />
    <ellipse cx="20" cy="35" rx="6" ry="3.5" fill="#facc15" stroke="#a16207" strokeWidth="1" />
  </>),
  'แท่งดินสอสั้น': S(<>
    <rect x="4" y="15" width="22" height="10" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />
    <rect x="4" y="15" width="5" height="10" fill="#f472b6" stroke="#9d174d" strokeWidth="1" />
    <path d="M26 15 L35 20 L26 25 Z" fill="#fde68a" stroke="#a16207" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M33.5 18.6 L35 20 L33.5 21.4 Z" fill="#374151" />
  </>),
  // ขวดน้ำพลาสติก: ฝาสีน้ำเงินมีร่องข้าง วางบนคอขวดใส
  'ฝาขวดน้ำ': S(<>
    <path d="M14 20 V23 Q9 26 9 30 V36 Q9 38 11 38 H29 Q31 38 31 36 V30 Q31 26 26 23 V20 Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M12 28 H28" stroke="#0369a1" strokeWidth="1" opacity=".5" />
    <rect x="10" y="4" width="20" height="13" rx="2.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.3" />
    <path d="M13 6 V15 M16.5 6 V15 M20 6 V15 M23.5 6 V15 M27 6 V15" stroke="#1e3a8a" strokeWidth="1" />
    <rect x="10" y="4" width="20" height="3" rx="1.5" fill="#60a5fa" />
  </>),
  'รถกระบะ': S(<>
    <path d="M2 20 H22 V30 H2 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.2" />
    <path d="M22 14 H31 L37 22 V30 H22 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M25 16.5 H30.5 L34 22 H25 Z" fill="#bfdbfe" />
    <circle cx="10" cy="32" r="4" fill="#1f2937" />
    <circle cx="31" cy="32" r="4" fill="#1f2937" />
  </>),
  'รถบรรทุก': E('🚚'),
  'รถประจำทาง': E('🚌'),
  'เรือประมง': S(<>
    <path d="M4 22 H36 L31 30 H9 Z" fill="#b45309" stroke="#78350f" strokeWidth="1.2" strokeLinejoin="round" />
    <rect x="13" y="13" width="10" height="9" fill="#fff" stroke="#334155" strokeWidth="1.2" />
    <path d="M26 5 V22" stroke="#334155" strokeWidth="1.5" />
    <path d="M0 35 Q5 32 10 35 T20 35 T30 35 T40 35" fill="none" stroke="#0ea5e9" strokeWidth="2" />
  </>),
  'อาคารเรียน': E('🏫'),
  'เสาธง': S(<>
    <rect x="7" y="4" width="2.6" height="32" fill="#6b7280" />
    <path d="M9.6 6 Q15 2 20 6 T30 6 V16 Q25 12 20 16 T9.6 16 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1" />
    <rect x="3" y="35" width="12" height="3" rx="1.5" fill="#78716c" />
  </>),
  'ต้นมะพร้าว': E('🌴'),
  'เสาไฟฟ้า': S(<>
    <rect x="18" y="5" width="4" height="34" rx="1" fill="#92400e" />
    <rect x="6" y="9" width="28" height="3" rx="1" fill="#78350f" />
    <circle cx="8" cy="8" r="2" fill="#e5e7eb" stroke="#64748b" strokeWidth=".8" />
    <circle cx="32" cy="8" r="2" fill="#e5e7eb" stroke="#64748b" strokeWidth=".8" />
    <path d="M0 9 Q20 16 40 9" fill="none" stroke="#334155" strokeWidth="1" />
  </>),
  'หอนาฬิกา': S(<>
    <path d="M10 13 L20 3 L30 13 Z" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.2" strokeLinejoin="round" />
    <rect x="12" y="13" width="16" height="24" fill="#e2e8f0" stroke="#334155" strokeWidth="1.5" />
    <circle cx="20" cy="20" r="5" fill="#fff" stroke="#334155" strokeWidth="1.5" />
    <path d="M20 20 V16.5 M20 20 H22.8" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="17.5" y="29" width="5" height="8" fill="#64748b" />
  </>),
  'สะพานข้ามแม่น้ำ': S(<>
    <rect x="0" y="26" width="40" height="14" fill="#38bdf8" />
    <path d="M4 26 Q20 6 36 26" fill="none" stroke="#57534e" strokeWidth="2.5" />
    <rect x="0" y="20" width="40" height="5" rx="1" fill="#a8a29e" stroke="#57534e" strokeWidth="1" />
    <rect x="8" y="25" width="3" height="13" fill="#57534e" />
    <rect x="29" y="25" width="3" height="13" fill="#57534e" />
  </>),
  'ถนนหน้าโรงเรียน': S(<>
    <rect x="0" y="0" width="40" height="40" rx="3" fill="#86efac" />
    <path d="M14 0 H26 L38 40 H2 Z" fill="#525252" />
    <path d="M20 4 V36" stroke="#fef08a" strokeWidth="2" strokeDasharray="4 4" />
  </>),
  // เขื่อนคอนกรีตขวางแม่น้ำ: ด้านซ้ายน้ำสูง (เหนือเขื่อน) ด้านขวาน้ำต่ำกว่า มีประตูระบายน้ำบนสันเขื่อนและน้ำล้นทางขวา
  'เขื่อน': S(<>
    <rect x="0" y="0" width="40" height="40" fill="#86efac" />
    <rect x="0" y="5" width="17" height="35" fill="#0284c7" />
    <rect x="25" y="22" width="15" height="18" fill="#7dd3fc" />
    <path d="M0 5 H17" stroke="#e0f2fe" strokeWidth="1.4" />
    <path d="M25 22 H40" stroke="#e0f2fe" strokeWidth="1.2" />
    <path d="M14 4 H26 V40 H14 Z" fill="#d6d3d1" stroke="#44403c" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="16" y="1" width="3" height="4" fill="#44403c" />
    <rect x="21" y="1" width="3" height="4" fill="#44403c" />
    <path d="M26 9 Q33 13 40 13 V17 Q33 17 26 13 Z" fill="#f8fafc" stroke="#38bdf8" strokeWidth=".8" />
    <path d="M17 13 H23 M17 20 H23 M17 28 H23 M17 35 H23" stroke="#a8a29e" strokeWidth="1" />
  </>),
  // ปากอุโมงค์ในเนินเขา มีรางรถไฟวิ่งเข้าไปและไฟหน้ารถ
  'อุโมงค์รถไฟ': S(<>
    <rect x="0" y="0" width="40" height="40" rx="3" fill="#bbf7d0" />
    <path d="M0 40 V16 Q20 2 40 16 V40 Z" fill="#a8a29e" stroke="#57534e" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M9 40 V30 A11 11 0 0 1 31 30 V40 Z" fill="#1f2937" />
    <circle cx="20" cy="31" r="2.5" fill="#fde047" />
    <path d="M4 40 H36" stroke="#78350f" strokeWidth="2" />
    <path d="M13 37 V40 M20 37 V40 M27 37 V40" stroke="#78350f" strokeWidth="1.2" />
  </>),
  'ทางเดินในสวนสาธารณะ': S(<>
    <rect x="0" y="0" width="40" height="40" rx="4" fill="#86efac" />
    <path d="M12 40 C12 30 30 28 30 20 C30 13 20 11 22 0" fill="none" stroke="#d6a86b" strokeWidth="5" strokeLinecap="round" />
    <circle cx="33" cy="8" r="5" fill="#15803d" />
    <rect x="32" y="11" width="2" height="6" fill="#92400e" />
  </>),
  'ภูเขาลูกเล็ก': S(<path d="M0 37 Q20 2 40 37 Z" fill="#84cc16" stroke="#3f6212" strokeWidth="1.5" />),
  'ยอดดอย': S(<>
    <path d="M2 37 L20 5 L38 37 Z" fill="#65a30d" stroke="#365314" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M13 16 L20 5 L27 16 L23 13 L20 17 L17 13 Z" fill="#fff" />
  </>),
  'น้ำตกใหญ่': S(<>
    <rect x="2" y="3" width="36" height="34" rx="2" fill="#a8a29e" stroke="#57534e" strokeWidth="1.2" />
    <rect x="14" y="3" width="12" height="28" fill="#38bdf8" />
    <path d="M17 6 V28 M20 6 V28 M23 6 V28" stroke="#e0f2fe" strokeWidth="1" />
    <ellipse cx="20" cy="33" rx="14" ry="3.5" fill="#0284c7" />
  </>),
  // 9.3 ของที่วัดด้วยเครื่องมือ
  // กล่องดินสอ: กล่องมีฝาเปิด และดินสอ 3 แท่งโผล่ขึ้นมาจากกล่อง
  'กล่องดินสอ': S(<>
    <path d="M11 20 L9 6" stroke="#facc15" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M18 20 L18 4" stroke="#f97316" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M25 20 L28 6" stroke="#22c55e" strokeWidth="3.2" strokeLinecap="round" />
    <rect x="6" y="20" width="28" height="16" rx="2" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.2" />
    <rect x="4" y="17" width="32" height="5" rx="2" fill="#60a5fa" stroke="#1e3a8a" strokeWidth="1.2" />
    <rect x="16" y="22" width="8" height="3" rx="1" fill="#fde68a" />
  </>),
  'ยางลบ': S(<><rect x="6" y="14" width="28" height="12" rx="2" fill="#f472b6" /><rect x="24" y="14" width="10" height="12" rx="2" fill="#93c5fd" /></>),
  'ต้นไม้': S(<>
    <rect x="17" y="24" width="6" height="13" rx="1" fill="#92400e" />
    <circle cx="20" cy="16" r="11" fill="#22c55e" stroke="#15803d" strokeWidth="1.5" />
    <circle cx="13" cy="21" r="5" fill="#16a34a" />
    <circle cx="27" cy="21" r="5" fill="#16a34a" />
  </>),
  // ลำตัวคน (รูปคนยืน) มีสายวัดตัวสีเหลืองพันรอบเอว มีขีดบอกหน่วย
  'รอบเอว': S(<>
    <circle cx="20" cy="6" r="4.5" fill="#fcd9b0" stroke="#92400e" strokeWidth="1" />
    <path d="M12 12 H28 L30 38 H10 Z" fill="#3b82f6" stroke="#1e3a8a" strokeWidth="1.2" strokeLinejoin="round" />
    <rect x="8" y="20" width="24" height="5" rx="1" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />
    <path d="M11 20 V25 M14 20 V23 M17 20 V25 M20 20 V23 M23 20 V25 M26 20 V23 M29 20 V25" stroke="#a16207" strokeWidth=".9" />
  </>),
  'เตียงนอน': E('🛏️'),
  'โต๊ะประชุม': S(<>
    <rect x="2" y="14" width="36" height="6" rx="1.5" fill="#b45309" stroke="#78350f" strokeWidth="1.2" />
    <rect x="5" y="20" width="3" height="16" fill="#78350f" />
    <rect x="32" y="20" width="3" height="16" fill="#78350f" />
  </>),
  'ประตู': E('🚪'),
};

const FALLBACK: Icon = S(<rect x="8" y="8" width="24" height="24" rx="6" fill="#cbd5e1" />);

export function hasItemIcon(name: string) {
  return Object.prototype.hasOwnProperty.call(ITEM_ICONS, name);
}

// ไอคอนของชิ้นเดียว ไม่รู้จักชื่อจะได้รูปทรงกลาง ๆ ไม่ให้แอปพัง
export function ItemIcon({ name }: { name: string }) {
  const icon = hasItemIcon(name) ? ITEM_ICONS[name] : FALLBACK;
  return (
    <span className="tug-item-icon" role="img" aria-label={name}>
      {'emoji' in icon ? icon.emoji : (
        <svg viewBox="0 0 40 40" aria-hidden="true">{icon.svg}</svg>
      )}
    </span>
  );
}

// ของ 1–2 ชิ้นวางข้างกันในการ์ด (ไม่ได้ย่อสัดส่วนจริง จึงไม่บอกว่าชิ้นไหนยาวกว่า)
export function ItemsPicture({ items }: { items: readonly string[] }) {
  return (
    <div className={`tug-picture-items tug-picture-items-${items.length}`}>
      {items.map((name) => (
        <figure key={name}>
          <ItemIcon name={name} />
          <figcaption>{name}</figcaption>
        </figure>
      ))}
    </div>
  );
}

// จุดบนวงหน้าปัด: มุมวัดตามเข็มนาฬิกาจากเลข 12 (องศา) รัศมีเป็นหน่วย viewBox 100
const polar = (deg: number, r: number) => {
  const rad = (deg * Math.PI) / 180;
  return [50 + r * Math.sin(rad), 50 - r * Math.cos(rad)] as const;
};

// หน้าปัดกลม ขีดทุก 100 ก. (100 ขีดต่อรอบ) ขีดหนาทุก 1 กก.
function DialFace() {
  return (
    <>
      <circle cx="50" cy="50" r="46" fill="#f8fafc" stroke="#334155" strokeWidth="3" />
      {Array.from({ length: 100 }, (_, i) => {
        const major = i % 10 === 0;
        const [x1, y1] = polar(i * 3.6, major ? 39 : 42);
        const [x2, y2] = polar(i * 3.6, 46);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" strokeWidth={major ? 1.8 : 0.7} />;
      })}
    </>
  );
}

// หน้าปัดอ่านค่า (10.1): ตัวเลขกิโลกรัมทุก 1 กก. ในช่วง 10 กก. และเข็มชี้ตรงค่าของ grams
export function DialPicture({ grams }: { grams: number }) {
  const start = dialWindowKg(grams);
  const [nx, ny] = polar(((grams - start * 1000) / 10000) * 360, 35);
  return (
    <div className="tug-picture-items tug-picture-items-1 tug-picture-dial">
      <figure>
        <span className="tug-item-icon" role="img" aria-label="หน้าปัดมีเข็ม">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <DialFace />
            {Array.from({ length: 10 }, (_, k) => {
              const [x, y] = polar(k * 36, 28);
              return <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="800" fill="#1e293b">{start + k}</text>;
            })}
            <line x1="50" y1="50" x2={nx} y2={ny} stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="50" cy="50" r="3.2" fill="#dc2626" />
          </svg>
        </span>
      </figure>
    </div>
  );
}

// จอดิจิทัล (10.1) แสดงตัวเลขกิโลกรัมทศนิยมหนึ่งตำแหน่งให้เด็กอ่าน
export function DigitalPicture({ grams }: { grams: number }) {
  return (
    <div className="tug-picture-items tug-picture-items-1 tug-picture-dial">
      <figure>
        <span className="tug-item-icon tug-digital" role="img" aria-label="จอดิจิทัล">
          <span className="tug-digital-screen">
            <span className="tug-digital-value">{digitalText(grams)}</span>
            <span className="tug-digital-unit">กก.</span>
          </span>
        </span>
      </figure>
    </div>
  );
}

// เครื่องชั่งหน้าปัดกลมพร้อมตัวอักษรกำกับและความจุ (บทที่ 10.2) เข็มชี้ 0 ที่ 12 นาฬิกา ใช้เลือกเครื่องชั่ง ไม่ต้องอ่านค่า
export function DialsPicture({ dials }: { dials: readonly { letter: string; capacity: string }[] }) {
  return (
    <div className={`tug-picture-items tug-picture-items-${dials.length}`}>
      {dials.map(({ letter, capacity }) => (
        <figure key={letter}>
          <span className="tug-item-icon" role="img" aria-label={`เครื่องชั่ง ${letter}`}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <DialFace />
              <line x1="50" y1="50" x2={polar(0, 34)[0]} y2={polar(0, 34)[1]} stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="50" cy="50" r="3.2" fill="#334155" />
              <text x="50" y="74" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1e293b">{letter}</text>
            </svg>
          </span>
          <figcaption className="tug-dial-caption">{capacity}</figcaption>
        </figure>
      ))}
    </div>
  );
}

// รูปทรงเรขาคณิต (โจทย์ graphic) ใช้สีและเส้นขอบชัด วาดไม่มีแกนสมมาตรเพื่อไม่ให้เฉลยในภาพ
const SHAPES: Record<NonNullable<TugQuestion['graphic']>, { name: string; body: ReactNode }> = {
  rectangle: { name: 'รูปสี่เหลี่ยมผืนผ้า', body: <rect x="8" y="26" width="84" height="48" rx="3" /> },
  square: { name: 'รูปสี่เหลี่ยมจัตุรัส', body: <rect x="20" y="20" width="60" height="60" rx="3" /> },
  triangle: { name: 'รูปสามเหลี่ยมหน้าจั่ว', body: <polygon points="50,14 88,84 12,84" /> },
};

export function ShapePicture({ shape }: { shape: NonNullable<TugQuestion['graphic']> }) {
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={SHAPES[shape].name} className="tug-picture-svg">
      <g fill="#ffc533" stroke="#7c2d12" strokeWidth="3" strokeLinejoin="round">{SHAPES[shape].body}</g>
    </svg>
  );
}

export const hasPicture = (question: Pick<TugQuestion, 'art' | 'graphic'>) => Boolean(question.art || question.graphic);

// ภาพทั้งหมดของโจทย์ หนึ่งชนิดต่อหนึ่งโจทย์ ใช้ในการ์ดเดียวกันทุกแบบ
export function QuestionPicture({ question }: { question: Pick<TugQuestion, 'art' | 'graphic'> }) {
  const { art, graphic } = question;
  if (art?.kind === 'ruler') return <RulerPicture item={art.item} mm={art.mm} />;
  if (art?.kind === 'items') return <ItemsPicture items={art.items} />;
  if (art?.kind === 'dials') return <DialsPicture dials={art.dials} />;
  if (art?.kind === 'dial') return <DialPicture grams={art.grams} />;
  if (art?.kind === 'digital') return <DigitalPicture grams={art.grams} />;
  if (graphic) return <ShapePicture shape={graphic} />;
  return null;
}
