import { describe, expect, it, vi } from 'vitest';
import {
  getElectionCoverageCatalog,
  parseElectionCoverageSelection,
  pollingUnitCountForCoverage,
  populateElectionPollingUnits,
  validateElectionCoverage,
} from './electionCoverage';

describe('election polling-unit coverage', () => {
  it('exposes the full national register and state totals', () => {
    const catalog = getElectionCoverageCatalog();
    expect(catalog.national).toMatchObject({
      stateCount: 37,
      pollingUnitCount: 176846,
    });
    expect(catalog.states.find(state => state.name === 'Lagos')).toMatchObject({
      pollingUnitCount: 13325,
    });
    expect(catalog.states.find(state => state.name === 'FCT - Abuja')).toBeTruthy();
  });

  it('requires national coverage only for Presidential elections', () => {
    const national = parseElectionCoverageSelection({ mode: 'national' });
    expect(national).not.toBeNull();
    expect(validateElectionCoverage('Presidential', 'National', national!)).toEqual({ mode: 'national' });
    expect(() => validateElectionCoverage(
      'Presidential',
      'Lagos',
      { mode: 'state', state: 'Lagos' },
    )).toThrow(/National polling-unit coverage/);
    expect(() => validateElectionCoverage(
      'Senatorial',
      'National',
      national!,
    )).toThrow(/official INEC constituency/);
  });

  it('requires matching state coverage for non-legislative state elections', () => {
    const coverage = parseElectionCoverageSelection({ mode: 'state', state: 'Lagos' });
    expect(coverage).toEqual({ mode: 'state', state: 'Lagos' });
    expect(validateElectionCoverage('Governorship', 'Lagos', coverage!)).toEqual(coverage);
    expect(() => validateElectionCoverage(
      'Governorship',
      'Ogun',
      coverage!,
    )).toThrow(/must match/);
  });

  it('requires a resolved, type-compatible official constituency for legislative elections', () => {
    const coverage = parseElectionCoverageSelection({
      mode: 'constituency',
      constituency_id: 'SC/687/NW',
    });
    expect(coverage).toEqual({ mode: 'constituency', constituencyId: 'SC/687/NW' });
    expect(validateElectionCoverage('State Assembly', 'Nasarawa', coverage!)).toEqual(coverage);
    expect(pollingUnitCountForCoverage(coverage!)).toBeGreaterThan(0);
    expect(() => validateElectionCoverage('Senatorial', 'Nasarawa', coverage!))
      .toThrow(/level must match/);
    expect(() => validateElectionCoverage('State Assembly', 'Lagos', coverage!))
      .toThrow(/state must match/);
  });

  it('resolves and inserts every polling unit in a selected state in chunks', async () => {
    const query = vi.fn(async (_sql: string, params: unknown[]) => ({
      rowCount: JSON.parse(String(params[1])).length,
      rows: [],
    }));
    const inserted = await populateElectionPollingUnits(
      { query } as never,
      'EL-TEST-LAGOS',
      { mode: 'state', state: 'Lagos' },
    );
    expect(inserted).toBe(13325);
    expect(pollingUnitCountForCoverage({ mode: 'state', state: 'Lagos' })).toBe(13325);
    expect(query).toHaveBeenCalledTimes(3);
  });

  it('resolves every polling unit in all 36 states and the FCT for National coverage', async () => {
    const query = vi.fn(async (_sql: string, params: unknown[]) => ({
      rowCount: JSON.parse(String(params[1])).length,
      rows: [],
    }));
    const inserted = await populateElectionPollingUnits(
      { query } as never,
      'EL-TEST-NATIONAL',
      { mode: 'national' },
    );
    expect(inserted).toBe(176846);
    expect(query.mock.calls.length).toBeGreaterThan(37);
  });
});