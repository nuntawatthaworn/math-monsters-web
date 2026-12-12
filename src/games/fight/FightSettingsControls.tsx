import { useId, useState, type ReactNode } from 'react';
import { OP_META, type MathOp } from '../../../shared/config';
import { FIGHT_MINUTE_OPTIONS, FIGHT_SETTING_LIMITS, STARTING_HP_OPTIONS, validFightSetting, type FightSettings } from './fightConfig';
import { vars } from './FightDisplay';
import { FIGHT_OPS } from './fightOnlineProtocol';

export type FightSettingsDraft = { [Key in keyof FightSettings]: number | null };

type SettingsProps = {
  values: FightSettingsDraft;
  onChange: (key: keyof FightSettings, value: number | null) => void;
  disabled?: boolean;
};

function Setting({ name, label, options, values, onChange, disabled }: SettingsProps & {
  name: keyof FightSettings;
  label: string;
  options: readonly number[];
}) {
  const id = useId();
  const value = values[name];
  const [custom, setCustom] = useState(value !== null && !options.includes(value));
  const [draft, setDraft] = useState(String(value ?? ''));

  return (
    <div className="fight-setting">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={custom ? 'custom' : value ?? ''} disabled={disabled} onChange={(event) => {
        const selection = event.target.value;
        setCustom(selection === 'custom');
        if (selection === 'custom') setDraft(String(value ?? ''));
        else onChange(name, Number(selection));
      }}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
        <option value="custom">กรอกเอง</option>
      </select>
      {custom && (
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={FIGHT_SETTING_LIMITS[name]}
          step={1}
          aria-label={`กรอก${label}`}
          aria-invalid={value === null}
          aria-describedby={value === null ? `${id}-error` : undefined}
          disabled={disabled}
          value={draft}
          onChange={(event) => {
            const number = event.target.valueAsNumber;
            setDraft(event.target.value);
            onChange(name, validFightSetting(name, number) ? number : null);
          }}
        />
      )}
      {value === null && <small id={`${id}-error`}>กรอกจำนวนเต็ม 1–{FIGHT_SETTING_LIMITS[name].toLocaleString('th-TH')}</small>}
    </div>
  );
}

export function FightSettingsControls(props: SettingsProps) {
  return (
    <div className="fight-settings" role="group" aria-label="ตั้งค่าการต่อสู้">
      <Setting {...props} name="maxHp" label="เลือดเริ่มต้น (HP)" options={STARTING_HP_OPTIONS} />
      <Setting {...props} name="minutes" label="เวลาสู้ (นาที)" options={FIGHT_MINUTE_OPTIONS} />
    </div>
  );
}

export function FightSetupOptions({ ops, onToggleOp, children }: {
  ops: readonly MathOp[];
  onToggleOp?: (op: MathOp) => void;
  children: ReactNode;
}) {
  return (
    <div className="fight-setup-options">
      <div className="fight-ops" role="group" aria-label="หมวดโจทย์">
        {FIGHT_OPS.map((op) => {
          const selected = ops.includes(op);
          return (
            <button type="button" key={op} className="fight-op" style={vars(OP_META[op].color)}
              aria-pressed={selected} disabled={!onToggleOp || (selected && ops.length === 1)}
              onClick={() => onToggleOp?.(op)}>
              <strong>{OP_META[op].symbol}</strong> {OP_META[op].label}
            </button>
          );
        })}
      </div>
      {children}
    </div>
  );
}
