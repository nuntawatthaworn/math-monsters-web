import { useEffect, useRef, useState, type CSSProperties, type FC } from 'react';
import { FIGHTERS, GAUGE_MAX, type FighterId } from './fightConfig';
import type { FightVitals } from './fightOnlineProtocol';
import type { Side } from './fightRules';
import { drawFighter, FIGHTER_PNG } from './fighterArt';

export const SIDE_NAME = ['ผู้เล่น 1', 'ผู้เล่น 2'] as const;
export const vars = (color: string) => ({ '--fight-color': color }) as CSSProperties;
export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// การ์ดใช้ภาพเดียวกับในศึก; ถ้าภาพโหลดไม่สำเร็จจะวาด silhouette บน canvas แทน
export const FighterPortrait: FC<{ id: FighterId }> = ({ id }) => {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null);
  const png = FIGHTER_PNG[id];
  const useImage = Boolean(png) && !failed;
  useEffect(() => {
    if (useImage) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#1c1038');
    bg.addColorStop(1, '#05030d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawFighter(ctx, id, 80, 186, 160, 0, false);
  }, [id, useImage]);
  if (useImage) return <img src={png} alt="" className="fight-portrait" loading="lazy" onError={() => setFailed(true)} />;
  return <canvas ref={ref} width={160} height={200} className="fight-portrait" aria-hidden="true" />;
};

export function FightHudSide({ side, fighter: c, maxHp, healing }: { side: Side; fighter: FightVitals; maxHp: number; healing: boolean }) {
  const f = FIGHTERS[c.id];
  return (
    <div className={`fight-hud-side${side === 1 ? ' fight-hud-right' : ''}`} style={vars(f.color)}>
      <div className="fight-name">{SIDE_NAME[side]} · {f.name}</div>
      <div className={`fight-bar${healing ? ' fight-hp-blink' : ''}`} aria-label={`HP ${c.hp} จาก ${maxHp}`}>
        <div className="fight-bar-fill" style={{ width: `${c.hp / maxHp * 100}%` }} />
      </div>
      <div className={`fight-bar fight-gauge${c.gauge >= GAUGE_MAX ? ' fight-gauge-ready' : ''}`} aria-label={`เกจท่าพิเศษ ${c.gauge}`}>
        <div className="fight-bar-fill" style={{ width: `${c.gauge}%` }} />
      </div>
      <small>HP {c.hp}/{maxHp} · เกจ {c.gauge}{c.gauge >= GAUGE_MAX ? ' พร้อมท่าพิเศษ' : ''}{c.shield > 0 && <span className="fight-shield-value"> · โล่ {c.shield}</span>}</small>
    </div>
  );
}
