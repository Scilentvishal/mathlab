/** Structured domain errors. Used across the mathematics engine so UIs can show precise messages. */
export const MathErrorCode = {
  DOMAIN: 'DOMAIN',
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  INVALID_INPUT: 'INVALID_INPUT',
  UNSUPPORTED: 'UNSUPPORTED',
  PARSE: 'PARSE',
} as const;
export type MathErrorCode = (typeof MathErrorCode)[keyof typeof MathErrorCode];

export class MathError extends Error {
  readonly code: MathErrorCode;
  constructor(code: MathErrorCode, message: string) {
    super(message);
    this.name = 'MathError';
    this.code = code;
  }
}

export function assertFinite(value: number, name: string): void {
  if (!Number.isFinite(value)) {
    throw new MathError(MathErrorCode.INVALID_INPUT, `${name} must be a finite number`);
  }
}

export function assertPositive(value: number, name: string): void {
  assertFinite(value, name);
  if (value <= 0) throw new MathError(MathErrorCode.DOMAIN, `${name} must be greater than 0`);
}
