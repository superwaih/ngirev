import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { ERAD_VERIFIED_URL, ERAD_DOWNLOADS_URL, type EradRecord, type EradDownloadRecord } from '@/data/ekitiLive';
import { EKITI_PU_REGISTRY } from '@/data/ekitiPuRegistry';
import { fetchOsunRecords } from '@/data/osunResultsServer';
import { fetchJsonArray } from '@/data/osunLedgerServer';
import blankSheets from '@/data/osunBlankSheets.json';
import type { GeographyQuery } from '../irev-geography-types';
import type { ElectionMapResponse, MapElection } from '../election-map-types';
import { getIrevGeography, GeographyInputError } from './irev-geography';
import { aggregateElectionArea, electionInfo, indexElectionRecords, type ElectionMapPu } from './election-map-aggregate';

const unitCache = new Map<MapElection, Promise<ElectionMapPu[]>>();
const registered = new Map(EKITI_PU_REGISTRY.map(pu => [pu.delimiter, pu.registered]));
async function unitsFor(election: MapElection): Promise<ElectionMapPu[]> {
  let pending = unitCache.get(election);
  if (!pending) {
    pending = (async () => {
      const root = path.join(process.cwd(), 'public/irev-geography/polling');
      const prefix = electionInfo[election].prefix;
      const files = (await readdir(root)).filter(file => new RegExp(`^${prefix}-\\d{2}\\.json$`).test(file));
      const groups = await Promise.all(files.map(async file => JSON.parse(await readFile(path.join(root, file), 'utf8')) as ElectionMapPu[]));
      return [...new Map(groups.flat().map(pu => [pu.id, pu])).values()];
    })();
    unitCache.set(election, pending);
    pending.catch(() => unitCache.delete(election));
  }
  return pending;
}
const httpsUrl = (url: unknown): url is string => {
  try { return typeof url === 'string' && new URL(url).protocol === 'https:'; } catch { return false; }
};
export async function getElectionMap(election: MapElection, query: GeographyQuery): Promise<ElectionMapResponse> {
  const info = electionInfo[election];
  const national = await getIrevGeography({});
  const state = national.items.find(item => item.name.toLowerCase() === info.state.toLowerCase());
  if (!state || (query.state && query.state !== state.id) || (!query.state && (query.lga || query.ward))) {
    throw new GeographyInputError('The selected area does not belong to this election.');
  }
  const focused = await getIrevGeography(query.state ? query : { state: state.id });
  const geography = query.state ? focused : {
    ...national, items: [state], selection: { state: info.state }, bbox: focused.bbox,
    totalExpected: state.expected,
    boundaries: { ...national.boundaries, features: national.boundaries.features.filter(feature => feature.properties?.navId === state.id) },
  };
  const [units, recordSource, ledgerSource] = await Promise.all([
    unitsFor(election),
    (election === 'osun-2026' ? fetchOsunRecords() : fetchJsonArray(ERAD_VERIFIED_URL)).catch(() => null),
    fetchJsonArray(ERAD_DOWNLOADS_URL).catch(() => null),
  ]);
  const records = indexElectionRecords(election, Array.isArray(recordSource) ? recordSource as EradRecord[] : []);
  const knownIds = new Set(units.map(pu => pu.id));
  const unmatched = [...records.keys()].filter(code => !knownIds.has(code)).length;
  const mappingNote = ` Only exact matches in the election's polling-unit registry are included.${unmatched ? ` ${unmatched} source PU codes could not be matched and are excluded from map totals.` : ''}`;
  const sheets: Record<string, string> = {};
  if (election === 'osun-2026') {
    for (const [code, sheet] of Object.entries(blankSheets.sheets)) if (httpsUrl(sheet.url)) sheets[code] = sheet.url;
  }
  for (const [code, row] of records) if (httpsUrl(row.result_sheet_url)) sheets[code] = row.result_sheet_url;
  if (Array.isArray(ledgerSource)) {
    for (const row of ledgerSource as EradDownloadRecord[]) {
      if (!row || typeof row !== 'object') continue;
      if (!row.pu_code?.startsWith(`${info.prefix}-`) || !httpsUrl(row.url)) continue;
      if (election === 'osun-2026' ? String(row.download_status).toLowerCase() !== 'completed' : row.download_status && row.download_status !== 'completed') continue;
      sheets[row.pu_code] = row.url;
    }
  }
  for (const [code, row] of records) {
    if (!row.status?.startsWith('Collated from EC8A') && httpsUrl(row.result_sheet_url)) sheets[code] = row.result_sheet_url;
  }
  const compute = (id: string, name: string) => aggregateElectionArea({
    election, id, name, units, records, sheets, registry: election === 'ekiti-2026' ? registered : undefined,
  });
  const scopeId = query.ward ?? query.lga ?? state.id;
  const scopeName = geography.selection.ward ?? geography.selection.lga ?? info.state;
  return {
    election, label: info.label, geography, query,
    scope: compute(scopeId, scopeName),
    areas: Object.fromEntries(geography.items.map(item => [item.id, compute(item.id, item.name)])),
    sources: {
      resultsAvailable: Array.isArray(recordSource),
      results: (election === 'osun-2026'
        ? 'Unofficial AI-collated EC8A figures with available ERAD verified records taking precedence. Sums include only readable reported fields; mapped leading parties are not official declarations.'
        : 'ERAD verified results feed, matched by exact INEC PU code. Sums include only readable reported fields; mapped leading parties are not official declarations.') + mappingNote,
      sheetsAvailable: Array.isArray(ledgerSource) || Object.keys(sheets).length > 0,
      sheets: 'Known HTTPS IReV sheet links from the ERAD download ledger and available EC8A collation. A missing link does not prove the sheet is missing on INEC IReV; blank forms may have links.',
      demographics: `Published ${info.state} demographic snapshot ${info.asOf}; exact LGA codes and unambiguous ward names only. No gender or age distribution is invented for polling units.`,
      incidents: election === 'ekiti-2026'
        ? 'SIMULATED per-PU distribution from the existing Ekiti incident demonstration, not verified local incidents.'
        : 'No geographically linked incident feed is available for Osun; unknown is not zero.',
      turnout: 'Accreditation-based turnout proxy: accredited voters ÷ registered voters, using only PUs with both readable values on the same result record. Shows matched-PU coverage, not official electionwide turnout. Source inconsistencies above 100% are preserved.',
    },
    fetchedAt: new Date().toISOString(),
  };
}
