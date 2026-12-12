import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { animateFighterIdle, drawFighter, loadFighterIdle, prepareFighterIdle } from './fighterArt';
import { FIGHTER_IDS, FIGHTERS } from './fightConfig';
import { FIGHTER_FRAMING, STANDARD_BODY_HEIGHT, fighterIdleBounds } from './fighterFraming';

const PER_ROW = 10;
const FIGHTERS_TO_DRAW = FIGHTER_IDS.map((id) => {
  const bodyHeight = STANDARD_BODY_HEIGHT * FIGHTER_FRAMING[id].stature;
  const bounds = fighterIdleBounds(id, bodyHeight);
  // pad: the canvas overhangs its column by the idle sheet's side margin, so layout stays the same.
  return { id, bounds, width: Math.max(110, Math.ceil(bounds.width + 12)), pad: Math.ceil(bounds.width / 8) };
});
const ROWS = Array.from({ length: Math.ceil(FIGHTERS_TO_DRAW.length / PER_ROW) }, (_, row) => {
  const fighters = FIGHTERS_TO_DRAW.slice(row * PER_ROW, (row + 1) * PER_ROW);
  // Leave room for the full idle cell and the fallback art above the tallest fighter in the row.
  const floorY = Math.ceil(Math.max(...fighters.map(({ id, bounds }) =>
    Math.max(bounds.height / 4 - bounds.y, STANDARD_BODY_HEIGHT * FIGHTER_FRAMING[id].stature * 1.08),
  ))) + 12;
  return { fighters, floorY, canvasHeight: floorY + 5 };
});

export function FighterLineup({ onBack }: { onBack: () => void }) {
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [loaded, setLoaded] = useState(0);

  useEffect(() => {
    let active = true;
    let next = 0;
    const stopAnimations: (() => void)[] = [];
    function draw(index: number, now = performance.now()) {
      const canvas = canvases.current[index];
      const ctx = canvas?.getContext('2d');
      if (!active || !canvas || !ctx) return;
      const { id, bounds, width, pad } = FIGHTERS_TO_DRAW[index];
      const { floorY, canvasHeight } = ROWS[Math.floor(index / PER_ROW)];
      const dpr = window.devicePixelRatio || 1;
      const pixelWidth = Math.round((width + pad * 2) * dpr);
      const pixelHeight = Math.round(canvasHeight * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width + pad * 2, canvasHeight);
      drawFighter(ctx, id, pad + (width - bounds.width) / 2 - bounds.x, floorY, STANDARD_BODY_HEIGHT, now, false, 'idle');
    }

    async function loadRowArt() {
      while (active && next < FIGHTERS_TO_DRAW.length) {
        const index = next++;
        const { id } = FIGHTERS_TO_DRAW[index];
        let animating = false;
        function drawFallback() {
          if (!animating) draw(index);
        }
        void loadFighterIdle(id).then((ready) => {
          if (!active || !ready) return;
          animating = true;
          stopAnimations.push(animateFighterIdle(id, (now) => draw(index, now)));
        });
        await prepareFighterIdle(id, drawFallback);
        if (!active) return;
        drawFallback();
        setLoaded((current) => current + 1);
      }
    }

    FIGHTERS_TO_DRAW.forEach((_, index) => draw(index));
    void Promise.all(Array.from({ length: 6 }, loadRowArt));
    return () => {
      active = false;
      for (const stop of stopAnimations) stop();
    };
  }, []);

  return (
    <section className="fight-lineup" aria-labelledby="fight-lineup-title">
      <div className="fight-top">
        <button type="button" className="icon-pill" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          กลับ
        </button>
        <p role="status">{loaded < FIGHTERS_TO_DRAW.length && 'กำลังโหลดภาพตัวละคร…'}</p>
      </div>
      <h1 className="fight-title" id="fight-lineup-title">เทียบขนาด</h1>
      <p className="fight-lineup-legend">เส้นประ · ความสูงคนมาตรฐาน 1.75 ม.</p>
      <div className="fight-lineup-board">
        {ROWS.map(({ fighters, floorY, canvasHeight }, row) => (
          <div className="fight-lineup-row" key={row}>
            <div className="fight-lineup-guide" style={{ top: floorY - STANDARD_BODY_HEIGHT }} aria-hidden="true" />
            <div className="fight-lineup-floor" style={{ top: floorY }} aria-hidden="true" />
            <ol start={row * PER_ROW + 1}>
              {fighters.map(({ id, width, pad }, column) => {
                const index = row * PER_ROW + column;
                return (
                  <li key={id} style={{ width }}>
                    <canvas ref={(node) => { canvases.current[index] = node; }} style={{ width: width + pad * 2, height: canvasHeight, marginInline: -pad }} aria-hidden="true" />
                    <span><b>{index + 1}.</b> {FIGHTERS[id].name}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}
