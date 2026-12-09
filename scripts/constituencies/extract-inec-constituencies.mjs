/**
 * Rebuild src/data/inecConstituencies.json from INEC's constituency workbook.
 *
 * Usage:
 *   node scripts/constituencies/extract-inec-constituencies.mjs --input /tmp/inec-constituencies.xls
 *   node scripts/constituencies/extract-inec-constituencies.mjs
 *
 * With no input, the official URL is tried first and the archived copy is the
 * fallback. The digest check deliberately prevents a changed remote document
 * from silently changing this catalogue.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const EXPECTED_SHA256 = 'a094e8cadd3f7a47986ed546a1a6d9fb3707feaa879492f43f33fa9c116d751b';
// The former INEC download URL is retained as the canonical publisher URL.
const OFFICIAL_PAGE_URL = 'https://inecnigeria.org/downloads-all/name-of-senatorial-districts-federal-and-state-constituencies-nationwide/';
const OFFICIAL_URL = 'https://inecnigeria.org/wp-content/uploads/2019/02/Name-of-Senatorial-DistrictsFederal-and-State-Constituencies-Nationwide-1.xls';
const WAYBACK_URL = 'https://web.archive.org/web/20250214080511id_/https://inecnigeria.org/wp-content/uploads/2019/02/Name-of-Senatorial-DistrictsFederal-and-State-Constituencies-Nationwide-1.xls';
const SOURCE_ID = 'inec-constituencies-xls-2011';
const here = dirname(fileURLToPath(import.meta.url));
const outputPath = resolve(here, '../../src/data/inecConstituencies.json');

const STATE_BY_CODE = {
  AB: 'Abia', AD: 'Adamawa', AK: 'Akwa Ibom', AN: 'Anambra', BA: 'Bauchi',
  BN: 'Benue', BO: 'Borno', BY: 'Bayelsa', CR: 'Cross River', DT: 'Delta',
  EB: 'Ebonyi', ED: 'Edo', EK: 'Ekiti', EN: 'Enugu', FCT: 'FCT',
  GM: 'Gombe', IM: 'Imo', JG: 'Jigawa', KB: 'Kebbi', KD: 'Kaduna',
  KG: 'Kogi', KN: 'Kano', KT: 'Katsina', KW: 'Kwara', LA: 'Lagos',
  NG: 'Niger', NW: 'Nasarawa', OD: 'Ondo', OG: 'Ogun', OS: 'Osun',
  OY: 'Oyo', PL: 'Plateau', RV: 'Rivers', SO: 'Sokoto', TR: 'Taraba',
  YB: 'Yobe', ZF: 'Zamfara',
};

const SHEETS = [
  { name: 'SEN. DIST.', prefix: 'SD', level: 'senatorial', collation: true },
  { name: 'FED. CONST.', prefix: 'FC', level: 'federal', collation: true },
  { name: 'STATE CONST.', prefix: 'SC', level: 'state_assembly', collation: false },
];

function option(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function loadWorkbookBytes() {
  const input = option('--input');
  if (input) return readFile(resolve(process.cwd(), input));
  let officialError;
  try {
    return await download(OFFICIAL_URL);
  } catch (error) {
    officialError = error;
  }
  try {
    return await download(WAYBACK_URL);
  } catch (error) {
    throw new Error(`Could not download INEC workbook (${officialError}; ${error})`);
  }
}

function requiredText(value, label) {
  const text = String(value ?? '').trim();
  if (!text) throw new Error(`Missing ${label}`);
  return text;
}

function parseSheet(workbook, config) {
  const sheet = workbook.Sheets[config.name];
  if (!sheet) throw new Error(`Missing expected worksheet: ${config.name}`);
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false });
  // Three State Assembly cells omit the final slash (SC/076GM, SC/561KB
  // and SC/762OD); retain those official cell values rather than repairing
  // them during extraction.
  const codePattern = new RegExp(`^${config.prefix}/\\d+/?[A-Z]+$`);
  const records = [];

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const cells = row.map(cell => String(cell ?? ''));
    const codeIndex = cells.findIndex(cell => codePattern.test(cell.trim()));
    if (codeIndex === -1) continue;
    const code = requiredText(cells[codeIndex], 'constituency code');
    const stateCode = code.match(/[A-Z]+$/)?.[0];
    const state = STATE_BY_CODE[stateCode];
    if (!state) throw new Error(`Unknown state code in ${code}`);
    const name = requiredText(cells[codeIndex - 1], `constituency name for ${code}`);
    const compositionParts = [String(cells[codeIndex + 1] ?? '')];
    const collationParts = config.collation ? [String(cells[codeIndex + 2] ?? '')] : [];
    // Some State Assembly composition cells continue on following blank rows.
    // Concatenate their cell text verbatim; these are formatting continuations,
    // not a basis for deriving wards or polling units.
    while (rowIndex + 1 < rows.length) {
      const next = rows[rowIndex + 1].map(cell => String(cell ?? ''));
      if (next[codeIndex - 1]?.trim() || next[codeIndex]?.trim()) break;
      const continuation = String(next[codeIndex + 1] ?? '');
      const continuationCollation = String(next[codeIndex + 2] ?? '');
      if (!continuation.trim() && !continuationCollation.trim()) break;
      compositionParts.push(continuation);
      if (config.collation) collationParts.push(continuationCollation);
      rowIndex += 1;
    }
    // SC/729/OG's composition cell is blank in the official workbook. Preserve
    // that absence as an empty string rather than inventing constituency members.
    const composition = compositionParts.join('').trim();
    const collationCentre = config.collation
      ? collationParts.join('').trim() || undefined
      : undefined;

    records.push({
      id: code,
      code,
      level: config.level,
      state,
      name,
      composition,
      ...(collationCentre ? { collationCentre } : {}),
      source: SOURCE_ID,
    });
  }
  return records;
}

const bytes = await loadWorkbookBytes();
const sha256 = createHash('sha256').update(bytes).digest('hex');
if (sha256 !== EXPECTED_SHA256) {
  throw new Error(`Unexpected workbook SHA-256: ${sha256} (expected ${EXPECTED_SHA256})`);
}

const workbook = XLSX.read(bytes, { type: 'buffer' });
const records = SHEETS.flatMap(config => parseSheet(workbook, config));
const ids = new Set();
for (const record of records) {
  if (ids.has(record.id)) {
    // The source has SC/252/DT twice (serial rows 251 and 252). Retain its
    // printed code and derive a deterministic distinct catalogue ID instead
    // of silently "correcting" either constituency.
    const duplicate = record;
    duplicate.id = `${duplicate.code}#${duplicate.name}`;
  }
  ids.add(record.id);
}
const counts = Object.fromEntries(
  SHEETS.map(({ level }) => [level, records.filter(record => record.level === level).length]),
);
if (counts.senatorial !== 109 || counts.federal !== 360 || counts.state_assembly !== 990) {
  throw new Error(`Unexpected constituency counts: ${JSON.stringify(counts)}`);
}
if (ids.size !== records.length) {
  throw new Error('Workbook produced duplicate constituency IDs');
}

const catalogue = {
  version: 1,
  source: {
    id: SOURCE_ID,
    publisher: 'Independent National Electoral Commission (INEC)',
    document: 'Name of Senatorial Districts, Federal and State Constituencies Nationwide',
    pageUrl: OFFICIAL_PAGE_URL,
    canonicalUrl: OFFICIAL_URL,
    waybackUrl: WAYBACK_URL,
    retrievedAt: '2026-08-30',
    publicationDate: null,
    sha256: EXPECTED_SHA256,
  },
  counts,
  records,
};
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(catalogue)}\n`);
console.log(`Wrote ${outputPath} (${records.length} INEC constituency records)`);