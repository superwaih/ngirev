import { describe, expect, it } from 'vitest';
import {
  constituencyPollingUnits,
  getBoundaryReviewReport,
  getConstituencyMembership,
  getConstituencyMembershipReport,
} from './constituencyMembership';

describe('official constituency polling-unit membership', () => {
  it('resolves an explicit whole-LGA State Assembly seat', () => {
    const membership = getConstituencyMembership('SC/687/NW');
    expect(membership.status).toBe('resolved');
    expect(membership.pollingUnitCount).toBeGreaterThan(0);
    const units = constituencyPollingUnits('SC/687/NW');
    expect(units).toHaveLength(membership.pollingUnitCount!);
    expect(new Set(units.map(unit => `${unit.stateId}-${unit.lgaId}-${unit.wardId}-${unit.puId}`)).size)
      .toBe(units.length);
  });

  it('resolves an exact Nasarawa federal constituency against canonical geography', () => {
    const membership = getConstituencyMembership('FC/253/NW');
    expect(membership.status, JSON.stringify(membership)).toBe('resolved');
    expect(membership.pollingUnitCount).toBeGreaterThan(0);
    expect(membership.members.map(member => member.lgaName).sort()).toEqual([
      'AWE',
      'DOMA',
      'KEANA',
    ]);
  });

  it('resolves a reviewed Senate partition and exposes the inherited boundary version', () => {
    expect(getConstituencyMembership('SD/001/AB')).toMatchObject({
      status: 'resolved',
      boundaryVersion: 'inec-2023-reused-for-2027',
      boundaryLabel: '2023 boundaries reused for 2027',
      reviewSource: 'edonkast-snapshot',
    });
  });

  it('uses pinned Mundx evidence only when it completes an exact state partition', () => {
    expect(getConstituencyMembership('SD/022/BO')).toMatchObject({
      status: 'resolved',
      reviewSource: 'edonkast-mundx-snapshots',
    });
    expect(getConstituencyMembership('FC/094/EB')).toMatchObject({
      status: 'resolved',
      reviewSource: 'edonkast-mundx-snapshots',
    });
  });

  it('resolves a split constituency from exact snapshot ward membership', () => {
    const membership = getConstituencyMembership('FC/238/LA');
    expect(membership).toMatchObject({
      status: 'resolved',
      reviewSource: 'edonkast-snapshot',
    });
    expect(membership.pollingUnitCount).toBeGreaterThan(0);
    expect(constituencyPollingUnits('FC/238/LA')).toHaveLength(membership.pollingUnitCount!);
  });

  it('publishes an explicit nationwide exception report', () => {
    const report = getConstituencyMembershipReport();
    expect(report.resolved + report.unresolved).toBe(1459);
    expect(report.unresolved).toBeGreaterThan(0);
    expect(report.exceptions.every(item => item.reason)).toBe(true);
  });

  it('publishes conservative diagnostics for the checked-in evidence snapshots', () => {
    const report = getBoundaryReviewReport();
    expect(report.source.sha256).toBe('0534f748948275e21952563f02a58e1d6fde633741d92aa25108a91b98e92cce');
    expect(report.additionalSource.sha256).toBe('e2ecb515b1fcc266e976c8da42bb35200744a42bf5503c92ef70161371b434a3');
    expect(report.additionalSource.expectedCounts).toEqual({
      senatorial: 109,
      federal: 360,
    });
    expect(report.source.expectedCounts).toEqual({
      senatorial: 109,
      federal: 360,
      state_assembly: 990,
    });
    expect(report.accepted).toEqual({
      senatorial: 100,
      federal: 329,
      state_assembly: 874,
    });
    expect(report.diagnostics).toContain('state_assembly/FCT: N/A; FCT has no State House of Assembly');
    expect(report.diagnostics).toContain('federal/ANAMBRA: partition has 18 overlapping and 0 omitted canonical ward(s)');
    expect(report.diagnostics.some(item => item.startsWith('federal/ENUGU:'))).toBe(false);
  });
});