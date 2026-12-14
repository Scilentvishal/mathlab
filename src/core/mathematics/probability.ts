import { MathError, MathErrorCode } from '../errors';

/** Deterministic seeded PRNG (mulberry32). Needed for reproducible simulations and question generation. */
export type Rng = () => number;
export function createRng(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function assertProbability(p: number, name: string): void {
  if (!Number.isFinite(p) || p < 0 || p > 1) {
    throw new MathError(MathErrorCode.DOMAIN, `${name} must be between 0 and 1`);
  }
}

/** P(A|B) = P(A∩B) / P(B). */
export function conditionalProbability(pAandB: number, pB: number): number {
  assertProbability(pAandB, 'P(A∩B)');
  assertProbability(pB, 'P(B)');
  if (pB === 0) throw new MathError(MathErrorCode.DIVISION_BY_ZERO, 'P(B) must be greater than 0');
  if (pAandB > pB) throw new MathError(MathErrorCode.DOMAIN, 'P(A∩B) cannot exceed P(B)');
  return pAandB / pB;
}

/** Bayes' theorem with a partition: returns posterior P(Hi | E) for each hypothesis. */
export function bayesPosterior(priors: readonly number[], likelihoods: readonly number[]): number[] {
  if (priors.length === 0 || priors.length !== likelihoods.length) {
    throw new MathError(MathErrorCode.INVALID_INPUT, 'priors and likelihoods must have equal, non-zero length');
  }
  priors.forEach((p) => assertProbability(p, 'prior'));
  likelihoods.forEach((p) => assertProbability(p, 'likelihood'));
  const total = priors.reduce((s, p) => s + p, 0);
  if (Math.abs(total - 1) > 1e-9) throw new MathError(MathErrorCode.DOMAIN, 'Priors must sum to 1');
  const evidence = priors.reduce((s, p, i) => s + p * (likelihoods[i] as number), 0);
  if (evidence === 0) throw new MathError(MathErrorCode.DIVISION_BY_ZERO, 'P(E) is 0; posterior is undefined');
  return priors.map((p, i) => (p * (likelihoods[i] as number)) / evidence);
}

/** Roll n dice with `sides` sides; return counts per face (index 0 = face 1). */
export function simulateDice(rng: Rng, rolls: number, sides = 6): number[] {
  const counts = new Array<number>(sides).fill(0);
  for (let i = 0; i < rolls; i += 1) (counts[randomInt(rng, 1, sides) - 1] as number) += 1;
  return counts;
}

export function simulateCoins(rng: Rng, tosses: number, pHeads = 0.5): { heads: number; tails: number } {
  assertProbability(pHeads, 'pHeads');
  let heads = 0;
  for (let i = 0; i < tosses; i += 1) if (rng() < pHeads) heads += 1;
  return { heads, tails: tosses - heads };
}

/** Exact distribution of the sum of two fair dice: P(sum = s). */
export function twoDiceSumProbability(sum: number): number {
  if (!Number.isInteger(sum) || sum < 2 || sum > 12) return 0;
  return (6 - Math.abs(sum - 7)) / 36;
}
