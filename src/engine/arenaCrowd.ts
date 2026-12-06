import { getCachedImage } from './monsterEngine';

const POSE_SIZE = 256;
const ROWS = [
  { count: 11, railY: 151, size: 107, firstX: 57, spacing: 78 },
  { count: 12, railY: 238, size: 125, firstX: 33, spacing: 76 },
];
const IDLE_POSES = [0, 1, 0, 3];

export function drawArenaCrowd(
  ctx: CanvasRenderingContext2D,
  width: number,
  time: number,
  cheering: boolean
) {
  const sheet = getCachedImage('/assets/arena/student-crowd.png');
  if (!sheet.complete || sheet.naturalWidth === 0) {
    const still = getCachedImage('/assets/arena/arena-bg.png');
    if (still.complete && still.naturalWidth > 0) {
      ctx.drawImage(still, 0, 25, width, 225);
    }
    return;
  }

  // Each row of the sheet contains four poses of the same student.
  for (const [rowIndex, { count, railY, size, firstX, spacing }] of ROWS.entries()) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, railY);
    ctx.clip();

    for (let i = 0; i < count; i++) {
      const student = (i + rowIndex * 2 + Math.floor(i / 4)) % 4;
      const tempo = 1 + (i % 3) * 0.08;
      const phase = time * tempo + i * 0.37 + rowIndex * 0.73;
      const frame = Math.floor(phase * (cheering ? 6 : 2.4)) % 4;
      const pose = cheering ? frame : IDLE_POSES[frame];
      const bob = Math.sin(phase * 5) * (cheering ? 7 : 2.5);
      const x = firstX + i * spacing + Math.sin(phase * 2) * 2;
      ctx.drawImage(
        sheet, pose * POSE_SIZE, student * POSE_SIZE, POSE_SIZE, POSE_SIZE,
        x - size / 2, railY - size * 0.76 + bob, size, size
      );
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
