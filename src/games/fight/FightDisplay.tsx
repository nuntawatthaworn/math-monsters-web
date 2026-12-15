import { useEffect, useRef, useState, type CSSProperties, type FC } from 'react';
import { FIGHTERS, GAUGE_MAX, type FighterId } from './fightConfig';
import type { FightVitals } from './fightOnlineProtocol';
import type { Side } from './fightRules';
import { animateFighterIdle, drawFighter, loadFighterIdle, loadFighterPortrait } from './fighterArt';
import { FIGHTER_FRAMING, fighterIdleBounds } from './fighterFraming';

export const SIDE_NAME = ['ผู้เล่น 1', 'ผู้เล่น 2'] as const;
export const vars = (color: string) => ({ '--fight-color': color }) as CSSProperties;
export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const FighterPortrait: FC<{ id: FighterId }> = ({ id }) => {
  const [portraitId, setPortraitId] = useState<FighterId>();
  const [animatedId, setAnimatedId] = useState<FighterId>();
  const [failedId, setFailedId] = useState<FighterId>();
  const placeholder = useRef<HTMLSpanElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const animated = animatedId === id;
  const ready = animated || portraitId === id;
  useEffect(() => {
    let active = true;
    const load = () => {
      const portrait = loadFighterPortrait(id).then((loaded) => {
        if (active && loaded) setPortraitId(id);
        return loaded;
      });
      const idle = loadFighterIdle(id).then((loaded) => {
        if (active && loaded) setAnimatedId(id);
        return loaded;
      });
      void Promise.all([portrait, idle]).then(([hasPortrait, hasIdle]) => {
        if (active && !hasPortrait && !hasIdle) setFailedId(id);
      });
    };
    const target = placeholder.current;
    const observer = target && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
        if (!active || !entries.some((entry) => entry.isIntersecting)) return;
        observer?.disconnect();
        load();
      })
      : undefined;
    if (observer && target) observer.observe(target);
    else load();
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [id]);

  useEffect(() => {
    if (!ready) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (animated) {
      const unitBounds = fighterIdleBounds(id, FIGHTER_FRAMING[id].stature);
      // ชีต idle กว้างกว่าช่องปกติ 1.25 เท่า (800/640) จึงย่อให้พอดีทั้งช่อง ไม่ตัดปีกหรืออาวุธ
      const height = canvas.width / (unitBounds.width * 1.25);
      const x = (canvas.width - unitBounds.width * height) / 2 - unitBounds.x * height;
      const footY = canvas.height - 8 - (unitBounds.y + unitBounds.height) * height;
      return animateFighterIdle(id, (now) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawFighter(ctx, id, x, footY, height, now, false, 'idle');
      });
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawFighter(ctx, id, 80, 186, 160, performance.now(), false);
  }, [animated, id, ready]);
  if (!ready) return <span ref={placeholder} className="fight-portrait">{failedId === id ? 'โหลดภาพไม่สำเร็จ' : 'กำลังโหลดภาพ…'}</span>;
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
