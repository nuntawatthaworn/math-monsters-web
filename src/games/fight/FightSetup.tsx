import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { BASIC_DAMAGE, FIGHTERS, FIGHTER_IDS, FIGHT_TITLE, type FighterId, type PoweredAttack } from './fightConfig';
import { FighterPortrait, vars } from './FightDisplay';
import { SKILLS } from './skills';

function attackText({ damage, heal, shield }: PoweredAttack) {
  if (heal) return `ตี ${damage} + ฟื้น ${heal}`;
  if (shield) return `ตี ${damage} + โล่ ${shield}`;
  return `ตี ${damage}`;
}

export function FightSetup({ roomCode, slots, settings, actions, tools, selected, unavailable, locked, onPick, showMoves }: {
  roomCode?: string;
  slots: ReactNode;
  settings: ReactNode;
  actions: ReactNode;
  tools?: ReactNode;
  selected: readonly (FighterId | null)[];
  unavailable?: FighterId | null;
  locked?: boolean;
  onPick: (id: FighterId) => void;
  showMoves?: boolean;
}) {
  return (
    <>
      <header className="fight-setup-heading">
        <div>
          <p>{roomCode ? 'เล่นออนไลน์' : 'เล่นเครื่องเดียว'}</p>
          <h1>{FIGHT_TITLE}</h1>
        </div>
        {roomCode && <div className="fight-room-code"><span>รหัสห้อง</span><strong>{roomCode}</strong></div>}
      </header>
      <div className="fight-setup">
        <div className="fight-setup-sidebar">
          <section className="fight-setup-panel" aria-labelledby="fight-players-title">
            <h2 id="fight-players-title">ผู้เล่น</h2>
            <div className="fight-slots">{slots}</div>
          </section>
          <section className="fight-setup-panel" aria-labelledby="fight-settings-title">
            <h2 id="fight-settings-title">กติกาการต่อสู้</h2>
            {settings}
          </section>
        </div>
        <section className="fight-roster fight-setup-panel" aria-labelledby="fight-roster-title">
          <div className="fight-roster-heading">
            <h2 id="fight-roster-title">เลือกตัวละคร</h2>
            {tools && <div className="fight-roster-tools">{tools}</div>}
          </div>
          <div className="fight-select-grid" role="region" aria-label="รายชื่อตัวละคร" tabIndex={0}>
            {FIGHTER_IDS.map((id) => {
              const fighter = FIGHTERS[id];
              const picked = selected.includes(id);
              const skill = SKILLS[id].skill;
              return (
                <button type="button" key={id} className="fight-card" style={vars(fighter.color)}
                  aria-pressed={picked} disabled={locked || unavailable === id} onClick={() => onPick(id)}>
                  <FighterPortrait id={id} />
                  {picked && <Check className="fight-card-check" size={22} aria-hidden="true" />}
                  <strong>{fighter.name}</strong>
                  {showMoves && (
                    <span className="fight-card-moves">
                      <span>โจมตี · {fighter.basic.name} (ตี {BASIC_DAMAGE})</span>
                      <span>สกิล · {skill.name} ({attackText(skill)})</span>
                      <span>ไม้ตาย · {fighter.special.name} ({attackText(fighter.special)})</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
        <div className="fight-setup-actions">{actions}</div>
      </div>
    </>
  );
}
