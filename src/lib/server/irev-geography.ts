import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { FeatureCollection, Geometry } from 'geojson';
import type { GeographyItem, GeographyQuery, GeographyResponse } from '../irev-geography-types';

type Area = {
  id: string; State: string; LGA: string; Ward: string; stateId: string;
  lgaId: string; bbox?: number[]; available?: boolean; aliases?: string[];
};
type Ward = {
  id: string; State: string; LGA: string; Ward: string; file: string;
  boundaryMatched: boolean; boundaryId: string | null; count: number;
};
type PollingUnit = {
  id: string; name: string; wardId: string; voters: number;
  coordinates: [number, number] | null; locationStatus: string;
};
type BoundaryCatalog = { states: Area[]; lgas: Area[]; wards: Area[] };
type PollingCatalog = { total: number; wards: Ward[] };
const root = path.join(process.cwd(), 'public', 'irev-geography');
const cache = new Map<string, Promise<unknown>>();
async function load<T>(file: string): Promise<T> {
  // Paths below are constructed only from validated IDs or trusted catalog entries.
  let entry = cache.get(file);
  if (!entry) {
    entry = readFile(path.join(root, file), 'utf8').then(JSON.parse);
    cache.set(file, entry);
    if (cache.size > 16) cache.delete(cache.keys().next().value!);
    entry.catch(() => cache.delete(file));
  }
  return entry as Promise<T>;
}
const total = (wards: Ward[]) => wards.reduce((sum, w) => sum + w.count, 0);
const normal = (name: string) => name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
function matchingLga(catalog: BoundaryCatalog, state: Area, name: string) {
  const candidates = catalog.lgas.filter(lga => lga.stateId === state.id &&
    [lga.LGA, ...(lga.aliases ?? [])].some(alias => normal(alias) === normal(name)));
  return candidates.length === 1 ? candidates[0] : undefined;
}
const empty = (): FeatureCollection<Geometry> => ({ type: 'FeatureCollection', features: [] });

export class GeographyInputError extends Error {}

/** Preserve electoral membership and explicit supplied crosswalks; never nearest-match a ward. */
export async function getIrevGeography(query: GeographyQuery): Promise<GeographyResponse> {
  if ((query.state && !/^s-[a-f0-9]{12}$/.test(query.state)) ||
    (query.lga && !/^\d{2}-\d{2}$/.test(query.lga)) ||
    (query.ward && !/^\d{2}-\d{2}-\d{2}$/.test(query.ward)) ||
    (query.lga && !query.state) || (query.ward && !query.lga)) {
    throw new GeographyInputError('Invalid geographic selection.');
  }
  const [catalog, polling] = await Promise.all([
    load<BoundaryCatalog>('boundaries/catalog.json'), load<PollingCatalog>('polling/catalog.json'),
  ]);
  const state = query.state ? catalog.states.find(s => s.id === query.state) : undefined;
  if (query.state && !state) throw new GeographyInputError('State not found.');
  const stateWards = state ? polling.wards.filter(w => w.State === state.State) : polling.wards;
  const lgaWards = query.lga ? stateWards.filter(w => w.file === `${query.lga}.json`) : [];
  if (query.lga && !lgaWards.length) throw new GeographyInputError('LGA does not belong to the selected state.');
  const lgaName = lgaWards[0]?.LGA;
  const lgaBoundary = state && lgaName ? matchingLga(catalog, state, lgaName) : undefined;
  const ward = query.ward ? lgaWards.find(w => w.id === query.ward) : undefined;
  if (query.ward && !ward) throw new GeographyInputError('Ward does not belong to the selected LGA.');
  const breadcrumbs: GeographyResponse['breadcrumbs'] = [{ label: 'Nigeria', query: {} }];
  if (state) breadcrumbs.push({ label: state.State, query: { state: state.id } });
  if (lgaName) breadcrumbs.push({ label: lgaName, query: { state: state!.id, lga: query.lga } });
  if (ward) breadcrumbs.push({ label: ward.Ward, query: { ...query } });
  let items: GeographyItem[];
  let boundaries = empty();
  let bbox: number[] | null = state?.bbox ?? [2.69, 4.27, 14.68, 13.89];
  let level: GeographyResponse['level'];
  if (!state) {
    level = 'states';
    items = catalog.states.map(s => ({ id: s.id, name: s.State,
      expected: total(polling.wards.filter(w => w.State === s.State)), boundaryAvailable: true }));
    const source = await load<FeatureCollection<Geometry>>('boundaries/states.geojson');
    boundaries = { ...source, features: source.features.map(f => ({ ...f, properties: {
      ...f.properties, navId: String(f.id), expected: items.find(i => i.id === f.id)?.expected ?? 0,
    } })) };
  } else if (!query.lga) {
    level = 'lgas';
    const files = [...new Set(stateWards.map(w => w.file))];
    const matches = new Map<string, string>();
    items = files.map(file => {
      const wards = stateWards.filter(w => w.file === file);
      const boundary = matchingLga(catalog, state, wards[0].LGA);
      const id = file.replace('.json', '');
      if (boundary) matches.set(boundary.id, id);
      return { id, name: wards[0].LGA, expected: total(wards), boundaryAvailable: !!boundary };
    });
    const source = await load<FeatureCollection<Geometry>>(`boundaries/lgas/${state.id}.geojson`);
    boundaries = { ...source, features: source.features.map(f => ({ ...f, properties: {
      ...f.properties, navId: matches.get(String(f.id)) ?? '',
      expected: items.find(i => i.id === matches.get(String(f.id)))?.expected ?? null,
    } })) };
  } else if (!ward) {
    level = 'wards';
    items = lgaWards.map(w => ({ id: w.id, name: w.Ward, expected: w.count, boundaryAvailable: w.boundaryMatched }));
    const source = await load<FeatureCollection<Geometry>>(`boundaries/wards/${state.id}.geojson`);
    const ids = new Set(lgaWards.filter(w => w.boundaryMatched).map(w => w.boundaryId));
    boundaries = { ...source, features: source.features.filter(f =>
      ids.has(String(f.id)) || (lgaBoundary && f.properties?.lgaId === lgaBoundary.id),
    ).map(f => {
      const matches = lgaWards.filter(w => w.boundaryMatched && w.boundaryId === f.id);
      return { ...f, properties: { ...f.properties, navId: matches.length === 1 ? matches[0].id : '',
        expected: matches.length ? total(matches) : null,
        electoralWardIds: matches.map(w => w.id).join(','),
      } };
    }) };
    bbox = lgaBoundary?.bbox ?? state.bbox ?? null;
  } else {
    level = 'pus';
    const units = await load<PollingUnit[]>(`polling/${ward.file}`);
    items = units.filter(pu => pu.wardId === ward.id).map(pu => ({
      id: pu.id, name: pu.name, expected: 1, boundaryAvailable: ward.boundaryMatched,
      coordinates: pu.coordinates, locationStatus: pu.locationStatus, registeredVoters: pu.voters,
    }));
    if (ward.boundaryMatched) {
      const source = await load<FeatureCollection<Geometry>>(`boundaries/wards/${state.id}.geojson`);
      boundaries = { ...source, features: source.features.filter(f => f.id === ward.boundaryId).map(f =>
        ({ ...f, properties: { ...f.properties, navId: '', expected: ward.count } })) };
    }
    bbox = catalog.wards.find(w => w.id === ward.boundaryId)?.bbox ?? lgaBoundary?.bbox ?? state.bbox ?? null;
  }
  items.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return {
    level, selection: { state: state?.State, lga: lgaName, ward: ward?.Ward },
    items, boundaries, bbox, breadcrumbs,
    totalExpected: ward ? ward.count : query.lga ? total(lgaWards) : state ? total(stateWards) : polling.total,
    source: 'Uploaded polling-unit registry and original coordinates; GRID3 v3.0 (24 states) / v1.0 fallback (13 states). Geography is not election-result evidence.',
  };
}
