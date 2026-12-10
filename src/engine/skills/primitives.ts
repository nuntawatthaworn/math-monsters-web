export const TAU = Math.PI * 2;

const hexRgbCache = new Map<string, [number, number, number]>();

function parseHexRgb(color: string): [number, number, number] | null {
  const cached = hexRgbCache.get(color);
  if (cached) return cached;

  const trimmed = color.trim();
  if (!trimmed.startsWith('#')) return null;

  const hex = trimmed.slice(1);
  let r: number;
  let g: number;
  let b: number;

  if (hex.length === 3) {
    r = parseInt(hex[0] + hex[0], 16);
    g = parseInt(hex[1] + hex[1], 16);
    b = parseInt(hex[2] + hex[2], 16);
  } else if (hex.length === 6) {
    r = parseInt(hex.slice(0, 2), 16);
    g = parseInt(hex.slice(2, 4), 16);
    b = parseInt(hex.slice(4, 6), 16);
  } else {
    return null;
  }

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  const rgb: [number, number, number] = [r, g, b];
  hexRgbCache.set(color, rgb);
  return rgb;
}

export function hexToRgba(color: string, alpha: number): string {
  const rgb = parseHexRgb(color);
  if (!rgb) return color;
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;
}

export function radialBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  innerColor: string,
  midColor: string
): void {
  if (radius <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.38, midColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function strokeDoublePass(
  ctx: CanvasRenderingContext2D,
  outerColor: string,
  outerWidth: number,
  outerAlpha: number,
  innerColor: string,
  innerWidth: number,
  innerAlpha: number
): void {
  const baseAlpha = ctx.globalAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.globalAlpha = baseAlpha * outerAlpha;
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = outerWidth;
  ctx.stroke();

  ctx.globalAlpha = baseAlpha * innerAlpha;
  ctx.strokeStyle = innerColor;
  ctx.lineWidth = innerWidth;
  ctx.stroke();

  ctx.globalAlpha = baseAlpha;
}

export function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  if (rot !== 0) ctx.rotate(rot);
  const ix = rx * 0.18;
  const iy = ry * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.quadraticCurveTo(ix, -iy, rx, 0);
  ctx.quadraticCurveTo(ix, iy, 0, ry);
  ctx.quadraticCurveTo(-ix, iy, -rx, 0);
  ctx.quadraticCurveTo(-ix, -iy, 0, -ry);
  ctx.closePath();
  ctx.restore();
}

export function drawTaperedCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  thickness: number,
  skew = 0
): void {
  const steps = 14;
  const clampedSkew = Math.max(-0.85, Math.min(0.85, skew));
  const skewPow = Math.pow(2, -clampedSkew);

  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle, endAngle < startAngle);

  for (let i = steps - 1; i >= 0; i--) {
    const u = i / steps;
    const uWarped = Math.pow(u, skewPow);
    const angle = startAngle + (endAngle - startAngle) * u;
    const rInner = Math.max(0.5, radius - thickness * Math.sin(uWarped * Math.PI));
    ctx.lineTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner);
  }
  ctx.closePath();
}

export function drawJaggedPoints(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  segments: number,
  amp: number,
  seed: number,
  phase: number
): [number, number][] {
  const count = Math.max(2, Math.floor(segments));
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const pts: [number, number][] = [[x0, y0]];
  for (let i = 1; i < count; i++) {
    const f = i / count;
    const env = Math.sin(f * Math.PI);
    const h = Math.sin(i * 12.9898 + seed * 78.233 + phase * 43.17) * 43758.5453;
    const jitter = (h - Math.floor(h)) * 2 - 1;
    const offset = jitter * amp * env;
    pts.push([x0 + dx * f + nx * offset, y0 + dy * f + ny * offset]);
  }
  pts.push([x1, y1]);
  return pts;
}

export function tracePath(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<readonly [number, number]>): void {
  ctx.beginPath();
  if (pts.length === 0) return;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
}

export function drawSpeedSpikes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  innerR: number,
  outerR: number,
  count: number,
  rot: number,
  baseWidth: number
): void {
  ctx.beginPath();
  const halfBase = baseWidth * 0.5;
  for (let i = 0; i < count; i++) {
    const ang = rot + (i / count) * TAU;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const px = -sin * halfBase;
    const py = cos * halfBase;
    const rTip = outerR * (i % 2 === 0 ? 1 : 0.64);

    const bx = x + cos * innerR;
    const by = y + sin * innerR;
    ctx.moveTo(bx + px, by + py);
    ctx.lineTo(x + cos * rTip, y + sin * rTip);
    ctx.lineTo(bx - px, by - py);
    ctx.closePath();
  }
}
