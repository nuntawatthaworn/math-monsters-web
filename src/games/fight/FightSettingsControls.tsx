import { useId, useState } from 'react';
import { OP_META, type MathOp } from '../../../shared/config';
import { FIGHT_MINUTE_OPTIONS, FIGHT_SETTING_LIMITS, STARTING_HP_OPTIONS, validFightSetting, type FightSettingsDraft } from './fightConfig';
import { ENGLISH_TOPICS } from './englishQuestions';
import { vars } from './FightDisplay';
import { FIGHT_OPS } from './fightOnlineProtocol';

type SettingChange = { [K in keyof FightSettingsDraft]: [key: K, value: FightSettingsDraft[K]] }[keyof FightSettingsDraft];

type SettingsProps = {
  values: FightSettingsDraft;
  onChange: (...change: SettingChange) => void;
  disabled?: boolean;
};

function Setting({ name, label, options, values, onChange, disabled }: SettingsProps & {
  name: 'maxHp' | 'minutes';
  label: string;
  options: readonly number[];
}) {
  const id = useId();
  const value = values[name];
  const [custom, setCustom] = useState(value !== null && !options.includes(value));
  const [draft, setDraft] = useState(String(value ?? ''));
  const showCustom = disabled ? value !== null && !options.includes(value) : custom;

  return (
    <div className="fight-setting">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={showCustom ? 'custom' : value ?? ''} disabled={disabled} onChange={(event) => {
        const selection = event.target.value;
        setCustom(selection === 'custom');
        if (selection === 'custom') setDraft(String(value ?? ''));
        else onChange(name, Number(selection));
      }}>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
        <option value="custom">กรอกเอง</option>
      </select>
      {showCustom && (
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
          value={disabled ? value ?? '' : draft}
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

export function FightSettingsControls({ ops, onToggleOp, ...props }: SettingsProps & {
  ops: readonly MathOp[];
  onToggleOp?: (op: MathOp) => void;
}) {
  const radioName = useId();
  return (
    <div className="fight-settings" role="group" aria-label="ตั้งค่าการต่อสู้">
      <fieldset className="fight-setting fight-mode-setting">
        <legend>ประเภทโจทย์</legend>
        <div className="fight-setting-choices">
          <label><input type="radio" name={radioName} checked={props.values.mode === 'math'} disabled={props.disabled} onChange={() => props.onChange('mode', 'math')} /> คณิตศาสตร์</label>
          <label><input type="radio" name={radioName} checked={props.values.mode === 'english'} disabled={props.disabled} onChange={() => props.onChange('mode', 'english')} /> ภาษาอังกฤษ</label>
        </div>
      </fieldset>
      {props.values.mode === 'math' && (
        <fieldset className="fight-setting fight-ops">
          <legend>หมวดคำนวณ</legend>
          <div className="fight-setting-choices">
            {FIGHT_OPS.map((op) => (
              <button type="button" key={op} className="fight-op" style={vars(OP_META[op].color)}
                aria-pressed={ops.includes(op)} disabled={props.disabled || !onToggleOp}
                onClick={() => onToggleOp?.(op)}>
                <strong>{OP_META[op].symbol}</strong> {OP_META[op].label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {props.values.mode === 'english' && (
        <fieldset className="fight-setting fight-topic-setting">
          <legend>หัวข้อภาษาอังกฤษ</legend>
          <div className="fight-setting-choices">
            {ENGLISH_TOPICS.map((topic) => {
              const checked = props.values.englishTopics.includes(topic.id);
              return <label key={topic.id}><input type="checkbox" checked={checked} disabled={props.disabled} onChange={() => {
                const next = checked ? props.values.englishTopics.filter((id) => id !== topic.id) : [...props.values.englishTopics, topic.id];
                props.onChange('englishTopics', next);
              }} /> {topic.label}</label>;
            })}
          </div>
        </fieldset>
      )}
      {props.values.mode !== null && (
        <>
          <Setting {...props} name="maxHp" label="เลือดเริ่มต้น (HP)" options={STARTING_HP_OPTIONS} />
          <Setting {...props} name="minutes" label="เวลาสู้ (นาที)" options={FIGHT_MINUTE_OPTIONS} />
        </>
      )}
    </div>
  );
}
