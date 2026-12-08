import { useState, type FC } from 'react';
import { CONFIG } from '../../shared/config';
// shortcut: borrows the tug-of-war chip/input styles; move them to a shared stylesheet if more screens need them
import '../games/tug-of-war/tug-of-war.css';

const PRESETS: readonly number[] = CONFIG.DURATION_OPTIONS;

/** Preset minutes + a free-typed custom value. onChange only fires with a valid value (0 < m <= MAX_DURATION). */
export const DurationPicker: FC<{ value: number; onChange: (minutes: number) => void; disabled?: boolean }> = ({ value, onChange, disabled }) => {
  const [custom, setCustom] = useState(!PRESETS.includes(value));
  const [text, setText] = useState<string | null>(null);
  const showCustom = custom || !PRESETS.includes(value);

  return (
    <div>
      <div className="tug-modes">
        {PRESETS.map((m) => (
          <button className="btn-chip" key={m} disabled={disabled} aria-pressed={!showCustom && value === m}
            onClick={() => { setCustom(false); onChange(m); }}>{m} นาที</button>
        ))}
        <button className="btn-chip" disabled={disabled} aria-pressed={showCustom} onClick={() => setCustom(true)}>กำหนดเอง</button>
      </div>
      {showCustom && (
        <label className="tug-setting tug-custom-duration">
          เวลา (นาที)
          <input type="number" inputMode="decimal" step="any" min={0} max={CONFIG.MAX_DURATION} disabled={disabled}
            value={text ?? String(value)} placeholder="เช่น 7.5"
            onChange={(e) => {
              setText(e.target.value);
              const m = Number(e.target.value);
              if (m > 0 && m <= CONFIG.MAX_DURATION) onChange(m);
            }}
            onBlur={() => setText(null)} />
        </label>
      )}
    </div>
  );
};
