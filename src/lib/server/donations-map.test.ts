import { describe, it, expect } from 'vitest';
import { allocateFunding, getDonationsMap, queryForPollingUnit } from './donations-map';
import type { DonationsMapResponse } from '../donations-map-types';

function rollups(data: DonationsMapResponse) {
  const stats = Object.values(data.coverage);
  expect(stats.every(Boolean)).toBe(true);
  for (const field of ['required', 'registered', 'fundedEstimate', 'openSlots', 'fundingGapEstimate'] as const) {
    expect(stats.reduce((sum, item) => sum + item![field], 0)).toBe(data.scope[field]);
  }
  for (const item of stats) {
    expect(item!.fundedEstimate).toBeLessThanOrEqual(item!.registered);
    expect(item!.registered + item!.openSlots).toBe(item!.required);
  }
}
describe('donation geography coverage', () => {
  it('allocates whole reporter stipends exactly and deterministically', () => {
    const children = ['a', 'b', 'c'].map(id => ({ id, reportersNeeded: 5, reportersRegistered: 2 }));
    expect([...allocateFunding(children, 5).values()].reduce((a, b) => a + b, 0)).toBe(5);
    expect(allocateFunding(children, 5)).toEqual(allocateFunding([...children].reverse(), 5));
    expect([...allocateFunding(children, 100).values()]).toEqual([2, 2, 2]);
  });
  it('uses the national registry and preserves exact rollups through every drill-down level', async () => {
    const national = await getDonationsMap({});
    expect(national.geography.items).toHaveLength(37);
    expect(national.geography.totalExpected).toBe(176846);
    expect(national.scope.registered).toBe(15238);
    expect(national.scope.fundedEstimate).toBe(5130);
    rollups(national);
    const state = national.geography.items.find(item => item.name.toLowerCase() === 'abia')!;
    const lgas = await getDonationsMap({ state: state.id });
    expect(lgas.scope).toEqual(national.coverage[state.id]);
    rollups(lgas);
    const lga = lgas.geography.items[0];
    const wards = await getDonationsMap({ state: state.id, lga: lga.id });
    expect(wards.scope).toEqual(lgas.coverage[lga.id]);
    rollups(wards);
    const ward = wards.geography.items[0];
    const units = await getDonationsMap({ state: state.id, lga: lga.id, ward: ward.id });
    expect(units.scope).toEqual(wards.coverage[ward.id]);
    rollups(units);
    expect(units.geography.items.length).toBe(ward.expected);
    expect(await queryForPollingUnit(units.geography.items[0].id)).toEqual({ state: state.id, lga: lga.id, ward: ward.id });
  }, 30000);
  it('rejects invalid paths rather than matching a different place', async () => {
    await expect(getDonationsMap({ state: '../../bad' })).rejects.toThrow();
    await expect(queryForPollingUnit('99-99-99-999')).rejects.toThrow();
    await expect(queryForPollingUnit('DEMO/1/2/3')).rejects.toThrow();
  });
});
