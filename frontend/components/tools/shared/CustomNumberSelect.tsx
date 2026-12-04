import { useEffect, useRef, useState } from 'react';
import type { Language } from './types';
import { INPUT_CLASS, LABEL_CLASS } from './ToolUi';

type Props = {
  value: number;
  onChange: (value: number) => void;
  options: number[];
  language: Language;
  label: string;
  hint?: string;
  optionLabel: (value: number) => string;
  customMin: number;
  customMax: number;
  customStep?: number;
  customUnit?: string;
  customLabel: string;
  /** Converts the stored value to the number shown in the custom input. */
  scale?: number;
  disabled?: boolean;
  className?: string;
};

const CUSTOM_VALUE = '__custom__';

/**
 * A native select with the usual presets plus a free-text "Custom…" number
 * input. Keeps working exactly like a plain select until Custom is chosen, so
 * existing presets and defaults are untouched.
 */
export default function CustomNumberSelect({
  value,
  onChange,
  options,
  language,
  label,
  hint,
  optionLabel,
  customMin,
  customMax,
  customStep = 1,
  customUnit,
  customLabel,
  scale = 1,
  disabled = false,
  className = 'space-y-1.5'
}: Props) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const toDisplay = (raw: number) => Number((raw * safeScale).toFixed(2));
  const matchesOption = (candidate: number) =>
    options.some(option => Math.abs(option - candidate) < 1e-9);

  const [custom, setCustom] = useState(() => !matchesOption(value));
  const [text, setText] = useState(() => String(toDisplay(value)));
  const [error, setError] = useState('');
  const lastCustomRef = useRef<number | null>(null);

  // Follow parent changes (e.g. applying a preset) unless the change came from
  // this component's own custom input.
  useEffect(() => {
    const lastCustom = lastCustomRef.current;
    if (lastCustom !== null && Math.abs(lastCustom - value) < 1e-9) return;
    setCustom(!options.some(option => Math.abs(option - value) < 1e-9));
    setText(String(toDisplay(value)));
    setError('');
  }, [value]);

  const handleSelect = (raw: string) => {
    if (raw === CUSTOM_VALUE) {
      setCustom(true);
      setText(String(toDisplay(value)));
      setError('');
      return;
    }
    const next = Number(raw);
    if (!Number.isFinite(next)) return;
    setCustom(false);
    setText(String(toDisplay(next)));
    setError('');
    lastCustomRef.current = null;
    onChange(next);
  };

  const handleCustom = (next: string) => {
    setText(next);
    if (!next.trim()) {
      setError(tr('Enter a value.', 'मान दर्ज करें।'));
      return;
    }
    const parsed = Number(next);
    if (!Number.isFinite(parsed)) {
      setError(tr('Enter a valid number.', 'सही संख्या दर्ज करें।'));
      return;
    }
    if (parsed < customMin || parsed > customMax) {
      const suffix = customUnit ? ` ${customUnit}` : '';
      setError(tr(
        `Use ${customMin}–${customMax}${suffix}.`,
        `${customMin}–${customMax}${suffix} के बीच रखें।`
      ));
      return;
    }
    setError('');
    const raw = parsed / safeScale;
    lastCustomRef.current = raw;
    onChange(raw);
  };

  const handleBlur = () => {
    const parsed = Number(text);
    if (!text.trim() || !Number.isFinite(parsed)) {
      setText(String(toDisplay(value)));
      setError('');
      return;
    }
    const clamped = Math.min(customMax, Math.max(customMin, parsed));
    const raw = clamped / safeScale;
    lastCustomRef.current = raw;
    setText(String(clamped));
    setError('');
    onChange(raw);
  };

  return (
    <div className={className}>
      <span className={LABEL_CLASS}>{label}</span>
      <select
        value={custom ? CUSTOM_VALUE : String(value)}
        onChange={event => handleSelect(event.target.value)}
        disabled={disabled}
        aria-label={label}
        className={INPUT_CLASS}
      >
        {options.map(option => (
          <option key={option} value={String(option)}>{optionLabel(option)}</option>
        ))}
        <option value={CUSTOM_VALUE}>{tr('Custom…', 'कस्टम…')}</option>
      </select>

      {custom && (
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
            {customLabel}
          </span>
          <span className="flex items-center gap-2">
            <input
              type="number"
              min={customMin}
              max={customMax}
              step={customStep}
              inputMode="decimal"
              value={text}
              disabled={disabled}
              onChange={event => handleCustom(event.target.value)}
              onBlur={handleBlur}
              aria-invalid={Boolean(error)}
              className={INPUT_CLASS}
            />
            {customUnit && (
              <span className="shrink-0 text-[11px] font-bold text-slate-400">{customUnit}</span>
            )}
          </span>
        </label>
      )}

      {custom && error ? (
        <span className="block text-[10px] font-semibold text-rose-300">{error}</span>
      ) : hint ? (
        <span className="block text-[10px] font-medium text-slate-500">{hint}</span>
      ) : null}
    </div>
  );
}
