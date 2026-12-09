/**
 * rewards.test.ts – pure domain tests for the rewards/points system.
 */

import { describe, it, expect } from 'vitest';
import {
  pointsForApproval,
  nairaValue,
  validateRedemption,
  computeBalance,
  POINTS_EC8A,
  POINTS_BVAS,
  NAIRA_PER_POINT,
  MIN_REDEMPTION_POINTS,
} from './rewards.js';

describe('pointsForApproval', () => {
  it('returns 150 for EC8A', () => {
    expect(pointsForApproval('EC8A')).toBe(POINTS_EC8A);
    expect(pointsForApproval('EC8A')).toBe(150);
  });

  it('returns 50 for BVAS', () => {
    expect(pointsForApproval('BVAS')).toBe(POINTS_BVAS);
    expect(pointsForApproval('BVAS')).toBe(50);
  });
});

describe('nairaValue', () => {
  it('converts points to naira at 15 per point', () => {
    expect(nairaValue(100)).toBe(1500);
    expect(nairaValue(150)).toBe(2250);
    expect(nairaValue(0)).toBe(0);
    expect(nairaValue(1)).toBe(NAIRA_PER_POINT);
  });

  it('handles large values', () => {
    expect(nairaValue(10000)).toBe(150000);
  });
});

describe('validateRedemption', () => {
  it('rejects non-integer values', () => {
    const r = validateRedemption(99.5, 500);
    expect(r.valid).toBe(false);
    expect((r as { valid: false; reason: string }).reason).toMatch(/positive integer/);
  });

  it('rejects zero or negative', () => {
    expect(validateRedemption(0, 500).valid).toBe(false);
    expect(validateRedemption(-10, 500).valid).toBe(false);
  });

  it(`rejects below minimum (${MIN_REDEMPTION_POINTS})`, () => {
    const r = validateRedemption(99, 500);
    expect(r.valid).toBe(false);
    expect((r as { valid: false; reason: string }).reason).toMatch(/minimum/);
  });

  it('rejects when points exceed available balance', () => {
    const r = validateRedemption(200, 150);
    expect(r.valid).toBe(false);
    expect((r as { valid: false; reason: string }).reason).toMatch(/insufficient/);
  });

  it('accepts exactly the minimum', () => {
    expect(validateRedemption(MIN_REDEMPTION_POINTS, MIN_REDEMPTION_POINTS).valid).toBe(true);
  });

  it('accepts a valid redemption', () => {
    expect(validateRedemption(200, 500).valid).toBe(true);
  });

  it('accepts using the entire balance', () => {
    expect(validateRedemption(500, 500).valid).toBe(true);
  });

  it('rejects when balance is exactly one below requested', () => {
    const r = validateRedemption(101, 100);
    expect(r.valid).toBe(false);
  });
});

describe('computeBalance', () => {
  it('sums positive deltas', () => {
    expect(computeBalance([150, 50, 150])).toBe(350);
  });

  it('handles negative deltas (debits)', () => {
    expect(computeBalance([150, 50, -100])).toBe(100);
  });

  it('returns 0 for empty ledger', () => {
    expect(computeBalance([])).toBe(0);
  });

  it('returns 0 when credits equal debits', () => {
    expect(computeBalance([150, -150])).toBe(0);
  });

  it('correctly models EC8A approval + redemption reserve + refund', () => {
    // Approve EC8A (+150), reserve redemption (-100), reject → refund (+100)
    expect(computeBalance([150, -100, 100])).toBe(150);
  });

  it('correctly models redemption leaving residual balance', () => {
    // Two EC8A approvals, one redemption of 200
    expect(computeBalance([150, 150, -200])).toBe(100);
  });
});

describe('redemption arithmetic', () => {
  it('1 point = ₦15', () => {
    expect(nairaValue(1)).toBe(15);
  });

  it('100 points = ₦1500 (minimum redemption)', () => {
    expect(nairaValue(MIN_REDEMPTION_POINTS)).toBe(1500);
  });

  it('EC8A approval earns ₦2250 worth of points', () => {
    expect(nairaValue(pointsForApproval('EC8A'))).toBe(2250);
  });

  it('BVAS approval earns ₦750 worth of points', () => {
    expect(nairaValue(pointsForApproval('BVAS'))).toBe(750);
  });

  it('reserving 100 points leaves correct balance after two EC8A approvals', () => {
    const ledger = [
      pointsForApproval('EC8A'), // +150
      pointsForApproval('EC8A'), // +150
      -100,                       // reserve
    ];
    expect(computeBalance(ledger)).toBe(200);
  });
});
