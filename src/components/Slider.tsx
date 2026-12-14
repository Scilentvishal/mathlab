import { useId } from 'react';

interface SliderProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly unit?: string;
  readonly onChange: (v: number) => void;
}

/** Accessible labelled range input + numeric readout. Keyboard: arrows/Home/End work natively. */
export function Slider({ label, value, min, max, step = 1, unit = '', onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="w-28 shrink-0 text-sm font-medium">{label}</label>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer accent-indigo-600"
      />
      <output htmlFor={id} className="w-20 shrink-0 text-right font-mono text-sm tabular-nums">{Number(value.toFixed(3))}{unit}</output>
    </div>
  );
}
