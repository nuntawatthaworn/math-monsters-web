// ภาพไม้บรรทัดวัดของ (โจทย์ 9.1): ของวางทาบเลข 0 ความยาว mm มิลลิเมตร ขีดเล็กทุก 1 มม. ขีดกลางทุก 5 มม. ตัวเลขทุก 1 ซม.
export function RulerPicture({ mm }: { mm: number }) {
  const width = (Math.floor(mm / 10) + 2) * 10;
  const ticks = Array.from({ length: width + 1 }, (_, i) => i);
  return (
    <svg viewBox={`-4 0 ${width + 8} 36`} role="img" aria-label="ไม้บรรทัดและของที่วางทาบเลข 0"
      style={{ display: 'block', width: '100%', maxWidth: 440, margin: '0 auto 10px' }}>
      <rect x="0" y="2" width={mm} height="10" fill="#ffc533" stroke="#5b3a00" strokeWidth=".6" />
      <line x1={mm} y1="2" x2={mm} y2="16" stroke="#d62828" strokeWidth=".6" strokeDasharray="1.5 1" />
      <rect x="-3" y="14" width={width + 6} height="21" rx="1.5" fill="#fff4c7" stroke="#5b3a00" strokeWidth=".6" />
      {ticks.map((i) => (
        <line key={i} x1={i} y1="14" x2={i} y2={14 + (i % 10 === 0 ? 8 : i % 5 === 0 ? 6 : 4)} stroke="#2a2a2a" strokeWidth={i % 10 === 0 ? 0.5 : 0.3} />
      ))}
      {ticks.filter((i) => i % 10 === 0).map((i) => (
        <text key={i} x={i} y="31" fontSize="5" textAnchor="middle" fill="#2a2a2a">{i / 10}</text>
      ))}
    </svg>
  );
}
