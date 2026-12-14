/** Format a number for display: trims float noise and shows simple fractions as decimals with ≤6 sig. digits. */
export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Object.is(n, -0)) return '0';
  const rounded = Number(n.toPrecision(10));
  if (Number.isInteger(rounded)) return String(rounded);
  return String(Number(rounded.toPrecision(6)));
}

/** For polynomial rendering: " + 3x" / " - 2" etc. */
export function formatSigned(value: number, suffix: string, omitUnit: boolean): string {
  const sign = value < 0 ? '- ' : '+ ';
  const mag = Math.abs(value);
  const text = omitUnit && mag === 1 && suffix ? '' : formatNumber(mag);
  return `${sign}${text}${suffix}`;
}
