import { describe, expect, it } from 'vitest';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { getIrevGeography } from './irev-geography';

describe('uploaded election geography', () => {
  it('reconciles national, state and LGA expectations without introducing results', async () => {
    const country = await getIrevGeography({});
    expect(country.items).toHaveLength(37);
    expect(country.totalExpected).toBe(176846);
    expect(country.items.reduce((sum, s) => sum + s.expected, 0)).toBe(176846);
    expect(country.boundaries.features).toHaveLength(37);
    for (const state of country.items) {
      const data = await getIrevGeography({ state: state.id });
      expect(data.items.reduce((sum, l) => sum + l.expected, 0)).toBe(state.expected);
      expect(data.items.length).toBeGreaterThan(0);
    }
  });
  it('drills through supplied identities into original PU coordinates', async () => {
    const country = await getIrevGeography({});
    const state = country.items.find(s => s.name === 'Abia')!;
    const lgas = await getIrevGeography({ state: state.id });
    const lga = lgas.items.find(l => l.id === '01-01')!;
    const wards = await getIrevGeography({ state: state.id, lga: lga.id });
    expect(wards.items.reduce((sum, w) => sum + w.expected, 0)).toBe(lga.expected);
    const data = await getIrevGeography({ state: state.id, lga: lga.id, ward: '01-01-01' });
    expect(data.level).toBe('pus');
    expect(data.items).toHaveLength(data.totalExpected);
    const unit = data.items.find(p => p.id === '01-01-01-001')!;
    expect(unit.coordinates).toEqual([7.37022026907651, 5.1239562453702]);
    expect(unit.locationStatus).toBe('inside');
    expect(unit.registeredVoters).toBe(968);
    expect(unit).not.toHaveProperty('votes');
    expect(data.breadcrumbs.map(b => b.label)).toEqual(['Nigeria', 'Abia', 'Aba North', 'Eziama']);
  });
  it('retains outside-ward records without relocating their coordinates', async () => {
    const country = await getIrevGeography({});
    const state = country.items.find(s => s.name === 'Osun')!;
    const data = await getIrevGeography({ state: state.id, lga: '29-13', ward: '29-13-03' });
    expect(data.items.find(p => p.id === '29-13-03-006')).toMatchObject({
      coordinates: [4.57568492623976, 7.47042326722292], locationStatus: 'outside_ward',
    });
  });
  it('keeps unmatched electoral wards browsable without inventing a boundary', async () => {
    const root = path.join(process.cwd(), 'public/irev-geography');
    const catalog = JSON.parse(await readFile(path.join(root, 'polling/catalog.json'), 'utf8'));
    const ward = catalog.wards.find((w: { boundaryMatched: boolean }) => !w.boundaryMatched);
    const country = await getIrevGeography({});
    const state = country.items.find(s => s.name === ward.State)!;
    const data = await getIrevGeography({ state: state.id, lga: ward.file.replace('.json', ''), ward: ward.id });
    expect(data.boundaries.features).toHaveLength(0);
    expect(data.items).toHaveLength(ward.count);
    expect(data.items.every(p => !p.boundaryAvailable)).toBe(true);
  });
  it('rejects malformed paths and cross-state or cross-LGA navigation', async () => {
    await expect(getIrevGeography({ state: '../../secrets' })).rejects.toThrow();
    await expect(getIrevGeography({ lga: '01-01' })).rejects.toThrow();
    const country = await getIrevGeography({});
    const state = country.items.find(s => s.name === 'Abia')!;
    await expect(getIrevGeography({ state: state.id, lga: '29-13' })).rejects.toThrow();
    await expect(getIrevGeography({ state: state.id, lga: '01-01', ward: '29-13-03' })).rejects.toThrow();
  });
  it('retains every unique polling unit and consistent catalog counts', async () => {
    const root = path.join(process.cwd(), 'public/irev-geography/polling');
    const files = (await readdir(root)).filter(f => /^\d{2}-\d{2}\.json$/.test(f));
    expect(files).toHaveLength(774);
    const ids = new Set<string>();
    const counts = new Map<string, number>();
    for (const file of files) {
      for (const unit of JSON.parse(await readFile(path.join(root, file), 'utf8'))) {
        expect(ids.has(unit.id)).toBe(false);
        ids.add(unit.id);
        counts.set(unit.wardId, (counts.get(unit.wardId) ?? 0) + 1);
      }
    }
    expect(ids.size).toBe(176846);
    expect(counts.size).toBe(8809);
    const catalog = JSON.parse(await readFile(path.join(root, 'catalog.json'), 'utf8'));
    for (const ward of catalog.wards) expect(counts.get(ward.id)).toBe(ward.count);
  }, 30000);
});
