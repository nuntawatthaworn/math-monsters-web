import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { soundManager } from '../../engine/soundManager';
import { FightArena, type FightArenaHandle } from './FightArena';
import { prepareFightArt } from './fighterArt';
import { FighterLineup } from './FighterLineup';
import { FIGHTERS, FIGHTER_IDS, GAUGE_MAX, IMPACT_MS, SLOW, type FighterId } from './fightConfig';
import { planMove } from './fightRules';
import './skillPreview.css';

const ATTACKS = [
  { label: 'ตีธรรมดา', gauge: 0, streak: 1 },
  { label: 'สกิล', gauge: 0, streak: 3 },
  { label: 'ท่าไม้ตาย', gauge: GAUGE_MAX, streak: 1 },
] as const;
const FIGHTER_OPTIONS = FIGHTER_IDS.map((id) => <option key={id} value={id}>{FIGHTERS[id].name}</option>);

type Props = {
  backgroundCount: number;
  onBack: () => void;
};

export function SkillPreview({ backgroundCount, onBack }: Props) {
  const [attacker, setAttacker] = useState<FighterId>(FIGHTER_IDS[0]);
  const [partner, setPartner] = useState<FighterId>(FIGHTER_IDS[1]);
  const [background, setBackground] = useState(1);
  const [lineupOpen, setLineupOpen] = useState(false);
  const [readyScene, setReadyScene] = useState('');
  const [shaking, setShaking] = useState(false);
  const arenaRef = useRef<FightArenaHandle>(null);
  const impactTimer = useRef<number>();
  const scene = `${attacker}:${partner}:${background}`;
  const loading = readyScene !== scene;

  useLayoutEffect(() => () => window.clearTimeout(impactTimer.current), []);

  useEffect(() => {
    let active = true;
    void prepareFightArt([attacker, partner], background).then(() => {
      if (active) setReadyScene(scene);
    });
    return () => { active = false; };
  }, [attacker, partner, background, scene]);

  function resetPreview() {
    window.clearTimeout(impactTimer.current);
    arenaRef.current?.reset();
    setShaking(false);
  }

  function play(gauge: number, streak: number) {
    const arena = arenaRef.current;
    if (!arena || loading) return;
    resetPreview();
    const move = planMove(attacker, gauge, streak);
    soundManager.unlock();
    soundManager.playAttack(move.sfx, move.kind === 'ultimate' ? 3 : 2);
    arena.play(0, attacker, move);
    impactTimer.current = window.setTimeout(() => {
      soundManager.playImpact(move.kind === 'basic' ? 1 : 2);
      arena.impact(0, attacker, move, move.damage, 0, move.heal ?? 0, move.shield ?? 0);
    }, IMPACT_MS * SLOW[move.kind]);
  }

  if (lineupOpen) return <FighterLineup onBack={() => setLineupOpen(false)} />;

  return (
    <section className="fight-skill-preview" aria-labelledby="fight-skill-preview-title">
      <div className="fight-top">
        <button type="button" className="icon-pill" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          กลับ
        </button>
        <button type="button" className="icon-pill" onClick={() => { resetPreview(); setLineupOpen(true); }}>เทียบขนาด</button>
      </div>
      <h1 className="fight-title" id="fight-skill-preview-title">ทดลองดูสกิล</h1>
      <div className="fight-skill-preview-controls">
        <label>
          ตัวละครผู้ใช้ท่า
          <select value={attacker} onChange={(event) => { resetPreview(); setAttacker(event.target.value as FighterId); }}>
            {FIGHTER_OPTIONS}
          </select>
        </label>
        <label>
          คู่ซ้อม
          <select value={partner} onChange={(event) => { resetPreview(); setPartner(event.target.value as FighterId); }}>
            {FIGHTER_OPTIONS}
          </select>
        </label>
        <label>
          ฉาก
          <select value={background} onChange={(event) => { resetPreview(); setBackground(Number(event.target.value)); }}>
            {Array.from({ length: backgroundCount }, (_, index) => index + 1).map((number) => (
              <option key={number} value={number}>ฉาก {number}</option>
            ))}
          </select>
        </label>
      </div>
      <div className={`fight-canvas-wrap${shaking ? ' fight-shake' : ''}`} onAnimationEnd={() => setShaking(false)}>
        <FightArena ref={arenaRef} background={background} fighters={[attacker, partner]} streak={[0, 0]} shields={[0, 0]} onShake={() => setShaking(true)} />
        {loading && <div className="fight-loading fight-overlay"><p role="status">กำลังโหลดภาพสนามและตัวละคร…</p></div>}
      </div>
      <div className="fight-actions" role="group" aria-label="เลือกท่าที่จะทดลอง">
        {ATTACKS.map(({ label, gauge, streak }) => (
          <button type="button" className="btn-ghost" key={label} disabled={loading} onClick={() => play(gauge, streak)}>{label}</button>
        ))}
      </div>
    </section>
  );
}
