/**
 * Osun 2026 — official INEC voter register.
 *
 * INEC's updated register for the 2026 Osun Governorship Election totals
 * 2,339,233 voters. erad.ng publishes no per-PU Osun register feed yet, so
 * the official state total is apportioned across the real INEC geography
 * (LGA → ward → PU) proportionally to the last published register, using the
 * largest-remainder method so every level's figures sum EXACTLY to their
 * parent (PUs → ward → LGA → 2,339,233). When ERAD's verified feed starts
 * carrying Osun records, each reported PU's `voters_on_register` is real.
 */

export const OSUN_OFFICIAL_REGISTER = 2_339_233;

/**
 * Largest-remainder apportionment: split `total` across `weights`
 * proportionally, returning integers that sum exactly to `total`.
 * Zero/empty weights fall back to an equal split. Deterministic
 * (ties broken by index) — hydration/SSR safe.
 */
export function apportion(total: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const sum = weights.reduce((s, w) => s + Math.max(0, w), 0);
  const effective = sum > 0 ? weights.map(w => Math.max(0, w)) : weights.map(() => 1);
  const effSum = sum > 0 ? sum : n;

  const raw = effective.map(w => (total * w) / effSum);
  const base = raw.map(Math.floor);
  let remainder = total - base.reduce((s, v) => s + v, 0);

  // hand out the leftover units to the largest fractional parts (stable order)
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < order.length && remainder > 0; k++, remainder--) {
    base[order[k].i]++;
  }
  return base;
}
