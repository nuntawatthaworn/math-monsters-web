// ภาพไม้บรรทัดวัดของ (โจทย์ 9.1): ของวางทาบเลข 0 ยาว mm มิลลิเมตร ขีดเล็กทุก 1 มม. ขีดกลางทุก 5 มม. ตัวเลขทุก 1 ซม.
// ของวาดตามรูปร่างจากชื่อ (ไม่รู้จักใช้แท่ง) ขอบซ้ายที่ 0 ขอบขวาที่ mm เสมอ เพื่อให้อ่านค่าได้ถูก
type Shape = 'tube' | 'brush' | 'bottle' | 'pencil' | 'crayon' | 'bar' | 'box' | 'mirror';
const SHAPE_OF: Record<string, Shape> = {
  หลอดยาสีฟัน: 'tube', แปรงสีฟัน: 'brush', ขวดน้ำยาบ้วนปาก: 'bottle', ขวดยาสระผม: 'bottle', ขวดเจลล้างมือ: 'bottle',
  ดินสอ: 'pencil', สีเทียน: 'crayon', ริบบิ้น: 'bar', เชือก: 'bar', แถบกระดาษ: 'bar', ไม้เสียบลูกชิ้น: 'bar',
  ที่แขวนกระดาษทิชชู: 'box', ที่วางสบู่: 'box', กล่องลวดเย็บกระดาษ: 'box', กาวแท่ง: 'box', กบเหลาดินสอ: 'box',
  กระจก: 'mirror',
};

// ขอบล่างของรูปแต่ละแบบ (y) ใช้เลื่อนให้ของวางแนบขอบบนไม้บรรทัด (y 14)
const SHAPE_BOTTOM: Record<Shape, number> = { tube: 12, brush: 13, bottle: 14, pencil: 12, crayon: 12, bar: 11, box: 14, mirror: 13 };
// วาดของบนไม้บรรทัด: y 2–14 อยู่เหนือขอบไม้ (y 14)
function drawObject(shape: Shape, mm: number) {
  switch (shape) {
    case 'tube':
      return (<>
        <rect x="0" y="4" width={mm} height="8" rx="2" fill="#60a5fa" stroke="#1e3a8a" strokeWidth=".6" />
        <rect x="0" y="4" width="5" height="8" fill="#93c5fd" />
        <rect x={mm - 12} y="5" width="12" height="6" rx="1" fill="#1e3a8a" />
      </>);
    case 'brush':
      return (<>
        <rect x="0" y="6" width={mm - 16} height="4" rx="2" fill="#22c55e" />
        <rect x={mm - 16} y="3" width="16" height="10" rx="3" fill="#38bdf8" stroke="#0c4a6e" strokeWidth=".6" />
        <rect x={mm - 12} y="5" width="8" height="6" fill="#f8fafc" />
      </>);
    case 'bottle':
      return (<>
        <rect x="0" y="3" width={mm - 6} height="11" rx="4" fill="#a5f3fc" stroke="#155e75" strokeWidth=".6" />
        <rect x="3" y="5" width="4" height="7" fill="#ffffff" opacity=".7" />
        <rect x={mm - 6} y="5" width="6" height="7" rx="1" fill="#1e3a8a" />
      </>);
    case 'pencil':
      return (<>
        <rect x="0" y="5" width={mm - 12} height="7" fill="#facc15" stroke="#854d0e" strokeWidth=".5" />
        <rect x="0" y="5" width="4" height="7" fill="#f472b6" />
        <polygon points={`${mm - 12},5 ${mm - 12},12 ${mm},8.5`} fill="#fde68a" stroke="#854d0e" strokeWidth=".5" />
        <polygon points={`${mm - 2.2},7.2 ${mm},8.5 ${mm - 2.2},9.8`} fill="#374151" />
      </>);
    case 'crayon':
      return (<>
        <rect x="0" y="5" width={mm - 6} height="7" rx="1" fill="#fb923c" stroke="#7c2d12" strokeWidth=".5" />
        <rect x="6" y="5" width="4" height="7" fill="#fef3c7" />
        <polygon points={`${mm - 6},5 ${mm - 6},12 ${mm},8.5`} fill="#fdba74" />
      </>);
    case 'bar':
      return (<>
        <rect x="0" y="6" width={mm} height="5" fill="#a855f7" stroke="#581c87" strokeWidth=".5" />
        <line x1="0" y1="8.5" x2={mm} y2="8.5" stroke="#f5d0fe" strokeWidth=".5" strokeDasharray="2 2" />
      </>);
    case 'box':
      return (<>
        <rect x="0" y="3" width={mm} height="11" rx="2" fill="#fb923c" stroke="#7c2d12" strokeWidth=".6" />
        <rect x="0" y="3" width={mm} height="3" fill="#c2410c" />
        <rect x={mm * 0.25} y="8" width={mm * 0.5} height="3" fill="#fff7ed" />
      </>);
    case 'mirror':
      return (<>
        <rect x="0" y="4" width={mm} height="9" rx="2" fill="#bae6fd" stroke="#475569" strokeWidth=".6" />
        <line x1="4" y1="11" x2="9" y2="6" stroke="#ffffff" strokeWidth=".8" />
        <line x1="8" y1="12" x2="12" y2="8" stroke="#ffffff" strokeWidth=".8" />
      </>);
  }
}

export function RulerPicture({ item, mm, className }: { item: string; mm: number; className?: string }) {
  const width = (Math.floor(mm / 10) + 2) * 10;
  const ticks = Array.from({ length: width + 1 }, (_, i) => i);
  const shape = Object.prototype.hasOwnProperty.call(SHAPE_OF, item) ? SHAPE_OF[item] : 'bar';
  return (
    <svg viewBox={`-4 0 ${width + 8} 36`} role="img" aria-label={`ไม้บรรทัดวัด${item}`} className={className ?? 'tug-picture-svg'}>
      <g transform={`translate(0 ${14 - SHAPE_BOTTOM[shape]})`}>{drawObject(shape, mm)}</g>
      <line x1={mm} y1="2" x2={mm} y2="16" stroke="#d62828" strokeWidth=".6" strokeDasharray="1.5 1" />
      <rect x="-3" y="14" width={width + 6} height="21" rx="1.5" fill="#fff4c7" stroke="#5b3a00" strokeWidth=".6" />
      {ticks.map((i) => (
        <line key={i} x1={i} y1="14" x2={i} y2={14 + (i % 10 === 0 ? 10 : i % 5 === 0 ? 6 : 4)} stroke="#2a2a2a" strokeWidth={i % 10 === 0 ? 0.8 : i % 5 === 0 ? 0.5 : 0.3} />
      ))}
      {/* ตัวเลขใหญ่ 8.6 หน่วยคงเดิม ไม้ที่มีขีดถึง 10 ซม.ขึ้นไป (ความยาวไม้ตั้งแต่ 80 มม.) จะติดตัวเลขทุก 2 ซม. (ทุกขีด 1 ซม. ยังอยู่) เพื่อไม่ให้เลขสองหลักชนกัน ฐานอยู่ใต้ปลายขีด 1 ซม. */}
      {ticks.filter((i) => i % (width >= 100 ? 20 : 10) === 0).map((i) => (
        <text key={i} x={i} y="31.5" fontSize="8.6" fontWeight="800" textAnchor="middle" fill="#1f2937" stroke="#fff4c7" strokeWidth="1.2" paintOrder="stroke">{i / 10}</text>
      ))}
    </svg>
  );
}
