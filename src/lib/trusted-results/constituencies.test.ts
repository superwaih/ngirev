import { describe, expect, it } from 'vitest';
import geo from '@/data/donationsGeo.json';
import {
  constituencyLevelForElectionType,
  getConstituency,
  getConstituencies,
  getConstituencyCounts,
} from './constituencies';

describe('INEC constituency catalogue', () => {
  it('contains the official counts with unique stable IDs', () => {
    expect(getConstituencyCounts()).toEqual({
      senatorial: 109,
      federal: 360,
      state_assembly: 990,
    });
    const records = getConstituencies();
    expect(records).toHaveLength(1_459);
    expect(new Set(records.map(record => record.id)).size).toBe(records.length);
    expect(records.every(record =>
      record.code && typeof record.composition === 'string',
    )).toBe(true);
  });

  it('filters within a state and level without inferring polling-unit membership', () => {
    const ekitiSenatorial = getConstituencies({ state: 'ekiti', level: 'senatorial' });
    expect(ekitiSenatorial).toHaveLength(3);
    expect(ekitiSenatorial.every(record => record.state === 'Ekiti')).toBe(true);
    expect(getConstituencies({ state: 'Ekiti', level: 'federal' })).toHaveLength(6);
    expect(getConstituency('SD/037/EK')?.name).toBe('EKITI NORTH');
    expect(getConstituency('SD/037/EK')).not.toHaveProperty('pollingUnits');
  });

  it('normalizes the INEC NW code to canonical Nasarawa', () => {
    const nasarawa = getConstituencies({ state: 'nasarawa' });
    expect(nasarawa).toHaveLength(32);
    expect(nasarawa.every(record => record.state === 'Nasarawa')).toBe(true);
    expect(getConstituencies({ state: 'nassarawa' })).toHaveLength(0);
  });

  it('uses only canonical polling-register state labels', () => {
    const catalogueStates = new Set(
      getConstituencies().map(record => record.state.toLocaleLowerCase()),
    );
    const geographyStates = new Set(
      geo.states.map(state => state.n.toLocaleLowerCase()),
    );
    expect(catalogueStates).toEqual(geographyStates);
  });

  it('maps trusted-results election labels to catalogue levels', () => {
    expect(constituencyLevelForElectionType('Senatorial')).toBe('senatorial');
    expect(constituencyLevelForElectionType('House of Reps')).toBe('federal');
    expect(constituencyLevelForElectionType('State Assembly')).toBe('state_assembly');
  });
});