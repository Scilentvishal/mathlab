import { MathError, MathErrorCode } from '../errors';

function requireData(data: readonly number[]): void {
  if (data.length === 0) throw new MathError(MathErrorCode.INVALID_INPUT, 'Data set must not be empty');
  if (data.some((v) => !Number.isFinite(v))) throw new MathError(MathErrorCode.INVALID_INPUT, 'Data must be finite numbers');
}

export function mean(data: readonly number[]): number {
  requireData(data);
  return data.reduce((s, v) => s + v, 0) / data.length;
}

export function median(data: readonly number[]): number {
  requireData(data);
  const s = [...data].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[mid] as number) : ((s[mid - 1] as number) + (s[mid] as number)) / 2;
}

/** All modes (multi-modal supported). Returns [] when every value occurs equally often (no mode). */
export function modes(data: readonly number[]): number[] {
  requireData(data);
  const freq = frequencyTable(data);
  const max = Math.max(...freq.map((f) => f.count));
  const top = freq.filter((f) => f.count === max);
  return top.length === freq.length && freq.length > 1 ? [] : top.map((f) => f.value);
}

export function frequencyTable(data: readonly number[]): { value: number; count: number }[] {
  const map = new Map<number, number>();
  data.forEach((v) => map.set(v, (map.get(v) ?? 0) + 1));
  return [...map.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => a.value - b.value);
}

export function variance(data: readonly number[], sample = false): number {
  requireData(data);
  if (sample && data.length < 2) throw new MathError(MathErrorCode.DOMAIN, 'Sample variance needs at least 2 values');
  const m = mean(data);
  const ss = data.reduce((s, v) => s + (v - m) ** 2, 0);
  return ss / (sample ? data.length - 1 : data.length);
}

export function standardDeviation(data: readonly number[], sample = false): number {
  return Math.sqrt(variance(data, sample));
}

/** Histogram bin counts across [min, max] using equal-width bins (last bin is closed). */
export function histogram(data: readonly number[], bins: number): { start: number; end: number; count: number }[] {
  requireData(data);
  if (!Number.isInteger(bins) || bins < 1) throw new MathError(MathErrorCode.INVALID_INPUT, 'bins must be a positive integer');
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  const width = hi === lo ? 1 : (hi - lo) / bins;
  const out = Array.from({ length: bins }, (_, i) => ({ start: lo + i * width, end: lo + (i + 1) * width, count: 0 }));
  data.forEach((v) => {
    const idx = Math.min(bins - 1, Math.floor((v - lo) / width));
    (out[idx] as { count: number }).count += 1;
  });
  return out;
}
