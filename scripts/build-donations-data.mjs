// Build script: parse the national INEC polling-unit CSV into
//   1) a compact bundled geo skeleton (states -> LGAs -> wards, with PU counts + voter sums)
//   2) per-state PU detail files (ward -> [puId, name, voters]) for the leaf drill-down.
//
// Run with:  node scripts/build-donations-data.mjs  (from the app/ directory)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_DIR = join(__dirname, '..');
const CSV = join(APP_DIR, '..', 'attached_assets', 'election_data_original_1782862414843.csv');
const DATA_DIR = join(APP_DIR, 'src', 'data');
const PUS_DIR = join(DATA_DIR, 'pus');

const raw = readFileSync(CSV, 'utf8');

// RFC-4180 CSV parser: handles quoted fields with embedded commas + newlines.
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const rows = parseCSV(raw);
// drop header
rows.shift();

// state -> { id, name, lgas: Map(lgaId -> { id, name, wards: Map(wardId -> { id, name, pus:[], voters }) }) }
const states = new Map();
let totalPUs = 0;
let totalVoters = 0;

for (const parts of rows) {
  if (parts.length < 10) continue;
  const stateName = parts[1].trim();
  const stateId = parts[2].trim();
  const lgaName = parts[3].trim();
  const lgaId = parts[4].trim();
  const wardName = parts[5].trim();
  const wardId = parts[6].trim();
  const puName = parts[7].replace(/\s+/g, ' ').trim();
  const puId = parts[8].trim();
  const voters = parseInt(parts[9].trim(), 10) || 0;

  let st = states.get(stateId);
  if (!st) { st = { id: stateId, name: stateName, lgas: new Map() }; states.set(stateId, st); }
  let lg = st.lgas.get(lgaId);
  if (!lg) { lg = { id: lgaId, name: lgaName, wards: new Map() }; st.lgas.set(lgaId, lg); }
  let wd = lg.wards.get(wardId);
  if (!wd) { wd = { id: wardId, name: wardName, pus: [], voters: 0 }; lg.wards.set(wardId, wd); }
  wd.pus.push([puId, puName, voters]);
  wd.voters += voters;
  totalPUs++;
  totalVoters += voters;
}

const numAsc = (a, b) => Number(a) - Number(b);

// Build geo skeleton (no PU detail) + per-state PU files.
if (existsSync(PUS_DIR)) rmSync(PUS_DIR, { recursive: true, force: true });
mkdirSync(PUS_DIR, { recursive: true });

const geoStates = [];
let totalLGAs = 0;
let totalWards = 0;

for (const stateId of [...states.keys()].sort(numAsc)) {
  const st = states.get(stateId);
  const geoLgas = [];
  const puFile = {}; // "lgaId-wardId" -> [[puId,name,voters],...]
  let stPUs = 0, stVoters = 0, stWards = 0;

  for (const lgaId of [...st.lgas.keys()].sort(numAsc)) {
    const lg = st.lgas.get(lgaId);
    const geoWards = [];
    let lgPUs = 0, lgVoters = 0;

    for (const wardId of [...lg.wards.keys()].sort(numAsc)) {
      const wd = lg.wards.get(wardId);
      geoWards.push({ i: wd.id, n: wd.name, p: wd.pus.length, v: wd.voters });
      puFile[`${lgaId}-${wardId}`] = wd.pus;
      lgPUs += wd.pus.length;
      lgVoters += wd.voters;
    }

    geoLgas.push({ i: lg.id, n: lg.name, p: lgPUs, v: lgVoters, w: geoWards.length, wards: geoWards });
    totalLGAs++;
    stWards += geoWards.length;
    stPUs += lgPUs;
    stVoters += lgVoters;
  }

  geoStates.push({ i: st.id, n: st.name, p: stPUs, v: stVoters, w: stWards, l: geoLgas.length, lgas: geoLgas });
  totalWards += stWards;
  writeFileSync(join(PUS_DIR, `${stateId}.json`), JSON.stringify(puFile));
}

const geo = {
  meta: {
    states: geoStates.length,
    lgas: totalLGAs,
    wards: totalWards,
    pus: totalPUs,
    voters: totalVoters,
    source: 'INEC polling-unit register (2027 General Election projection)',
  },
  states: geoStates,
};

writeFileSync(join(DATA_DIR, 'donationsGeo.json'), JSON.stringify(geo));

console.log('Built donations data:');
console.log('  states:', geoStates.length, 'lgas:', totalLGAs, 'wards:', totalWards, 'pus:', totalPUs, 'voters:', totalVoters);
console.log('  geo file:', join(DATA_DIR, 'donationsGeo.json'));
console.log('  pu files:', PUS_DIR, `(${geoStates.length} files)`);
