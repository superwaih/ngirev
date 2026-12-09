/**
 * rewards.ts – pure domain logic for the points / rewards system.
 *
 * All functions here are pure (no I/O) so they are easy to unit-test.
 */

export const POINTS_EC8A = 150;
export const POINTS_BVAS = 50;
export const NAIRA_PER_POINT = 15;
export const MIN_REDEMPTION_POINTS = 100;

export type FormType = 'EC8A' | 'BVAS';

/** Points awarded per approved submission by form type. */
export function pointsForApproval(formType: FormType): number {
  return formType === 'EC8A' ? POINTS_EC8A : POINTS_BVAS;
}

/** Naira equivalent for a points amount. */
export function nairaValue(points: number): number {
  return points * NAIRA_PER_POINT;
}

/** Validate a redemption request before writing to DB. */
export type RedemptionValidation =
  | { valid: true }
  | { valid: false; reason: string };

export function validateRedemption(
  requestedPoints: number,
  availablePoints: number,
): RedemptionValidation {
  if (!Number.isInteger(requestedPoints) || requestedPoints <= 0) {
    return { valid: false, reason: 'points must be a positive integer' };
  }
  if (requestedPoints < MIN_REDEMPTION_POINTS) {
    return {
      valid: false,
      reason: `minimum redemption is ${MIN_REDEMPTION_POINTS} points`,
    };
  }
  if (requestedPoints > availablePoints) {
    return {
      valid: false,
      reason: `insufficient points: have ${availablePoints}, requested ${requestedPoints}`,
    };
  }
  return { valid: true };
}

/** Compute balance from an array of ledger deltas. */
export function computeBalance(ledgerDeltas: number[]): number {
  return ledgerDeltas.reduce((sum, d) => sum + d, 0);
}
