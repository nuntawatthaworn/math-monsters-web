import { getCachedImage } from './monsterEngine';

const STUDENT_SIZE = 256;
const ATLAS_COLUMNS = 6;
const ROWS = [
  { count: 11, firstStudent: 0, railY: 151, size: 98, firstX: 57, spacing: 78 },
  { count: 12, firstStudent: 11, railY: 238, size: 113, firstX: 33, spacing: 76 },
];

export function drawArenaCrowd(
  ctx: CanvasRenderingContext2D,
  width: number,
  time: number,
  cheering: boolean
) {
  const sheet = getCachedImage('/assets/arena/student-crowd-diverse.webp');
  if (!sheet.complete || sheet.naturalWidth === 0) {
    const still = getCachedImage('/assets/arena/arena-bg.png');
    if (still.complete && still.naturalWidth > 0) {
      ctx.drawImage(still, 0, 25, width, 225);
    }
    return;
  }

  for (const { count, firstStudent, railY, size, firstX, spacing } of ROWS) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, railY);
    ctx.clip();

    for (let i = 0; i < count; i++) {
      const seat = firstStudent + i;
      // Skip the second buzz-cut student so each seat has a distinct face.
      const student = seat < 12 ? seat : seat + 1;
      const phase = time * (1 + (seat % 5) * 0.07) + seat * 0.57;
      const sway = Math.sin(phase * (cheering ? 4 : 2));
      const bounce = cheering ? Math.max(0, Math.sin(phase * 7)) * (5 + seat % 5) : sway * 1.5;
      ctx.save();
      ctx.translate(firstX + i * spacing + sway * 2, railY - bounce);
      ctx.rotate(sway * (cheering ? 0.075 : 0.02));
      ctx.drawImage(
        sheet, (student % ATLAS_COLUMNS) * STUDENT_SIZE, Math.floor(student / ATLAS_COLUMNS) * STUDENT_SIZE,
        STUDENT_SIZE, STUDENT_SIZE, -size / 2, -size * 0.84, size, size
      );
      ctx.restore();
    }
    ctx.restore();

    // Cover the students' lower bodies with the front of each stand.
    const rail = ctx.createLinearGradient(0, railY - 5, 0, railY + 17);
    rail.addColorStop(0, '#a96a50');
    rail.addColorStop(0.23, '#784d43');
    rail.addColorStop(1, '#302031');
    ctx.fillStyle = rail;
    ctx.fillRect(0, railY - 5, width, 22);
    ctx.fillStyle = '#372435';
    for (let x = -4; x < width; x += 75) {
      ctx.fillRect(x, railY + 4, 6, 13);
    }
  }
}
