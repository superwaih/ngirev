import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://api.edonkast.com/api/v1';
const OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../src/data/edonkastLegislativeBoundaries.json',
);

async function get(path) {
  const response = await fetch(`${API}${path}`);
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload.data)) throw new Error(`${path} did not return a data array`);
  return payload;
}

async function allPages(path) {
  const first = await get(`${path}?page=1&limit=500`);
  const rows = [...first.data];
  for (let page = 2; page <= first.meta.pages; page += 1) {
    rows.push(...(await get(`${path}?page=${page}&limit=500`)).data);
  }
  return rows;
}

const [districtsPayload, constituencies] = await Promise.all([
  get('/senatorial-districts?page=1&limit=500'),
  allPages('/constituencies'),
]);

const normalizeMembers = members => [...members]
  .sort((a, b) => `${a.lga}\0${a.ward}`.localeCompare(`${b.lga}\0${b.ward}`));

const snapshot = {
  version: 1,
  source: {
    publisher: 'EdonKast',
    baseUrl: API,
    documentationUrl: 'https://api.edonkast.com/docs',
    retrievedAt: '2026-08-30T22:08:00.000Z',
  },
  senatorial: districtsPayload.data.map(district => ({
    state: district.state.s_name,
    name: district.name,
    lgas: [...district.lgas.map(lga => lga.name)].sort(),
  })).sort((a, b) => `${a.state}\0${a.name}`.localeCompare(`${b.state}\0${b.name}`)),
  federal: constituencies
    .filter(item => item.consituencyType === 'FEDERAL_HOUSE_OF_REPRESENTATIVES')
    .map(item => ({
      state: item.state.s_name,
      name: item.name,
      wards: normalizeMembers(item.wards.map(ward => ({
        lga: ward.lga.name,
        ward: ward.name,
      }))),
    }))
    .sort((a, b) => `${a.state}\0${a.name}`.localeCompare(`${b.state}\0${b.name}`)),
  stateAssembly: constituencies
    .filter(item => item.consituencyType === 'STATE_HOUSE_OF_ASSEMBLY')
    .map(item => ({
      state: item.state.s_name,
      name: item.name,
      wards: normalizeMembers(item.wards.map(ward => ({
        lga: ward.lga.name,
        ward: ward.name,
      }))),
    }))
    .sort((a, b) => `${a.state}\0${a.name}`.localeCompare(`${b.state}\0${b.name}`)),
};

const canonical = `${JSON.stringify(snapshot)}\n`;
const sha256 = createHash('sha256').update(canonical).digest('hex');
await writeFile(OUTPUT, canonical);
console.log(JSON.stringify({
  output: OUTPUT,
  sha256,
  counts: {
    senatorial: snapshot.senatorial.length,
    federal: snapshot.federal.length,
    stateAssembly: snapshot.stateAssembly.length,
  },
}, null, 2));