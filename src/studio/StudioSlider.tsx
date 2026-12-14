import { useId } from 'react';

interface StudioSliderProps {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly unit?: string;
  readonly onChange: (value: number) => void;
}

export function StudioSlider({ label, value, min, max, step = 0.1, unit = '', onChange }: StudioSliderProps) {
  const id = useId();
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium text-slate-300">{label}</label>
        <output htmlFor={id} className="font-mono text-cyan-300 tabular-nums">
          {Number(value.toFixed(2))}{unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-cyan-400"
      />
    </div>
  );
}
