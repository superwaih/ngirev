/**
 * Osun 2026 — live results aggregation.
 *
 * Consumes ERAD's verified polling-unit feed (filtered to OSUN by the
 * /api/osun-results proxy) and groups records per ward so the drill-down can
 * merge REAL uploaded results over the zeroed geography tree. Until Osun
 * sheets start arriving on the feed, every aggregate is empty — all PUs stay
 * "Pending" and "PUs Reported" is genuinely 0%.
 *
 * pu_delimiter format: "29-LL-WW-NNN" (Osun state code 29).
 */
import type { EradRecord } from './ekitiLive';
import type { EkPartyResult, QualityFlagKey } from './ekitiResults';
import { osunPuFlags } from './osunUploads';

const num = (v: string | undefined): number => parseInt(v ?? '0', 10) || 0;

// ERAD party columns (lowercase) → app party codes (uppercase, match PARTIES).
export const PARTY_KEYS: Record<string, string> = {
  a: 'A', aa: 'AA', aac: 'AAC', adc: 'ADC', adp: 'ADP', apc: 'APC',
  apm: 'APM', app: 'APP', bp: 'BP', lp: 'LP', nnpp: 'NNPP', pdp: 'PDP',
  prp: 'PRP', sdp: 'SDP', ypp: 'YPP', zlp: 'ZLP', apga: 'APGA', nrm: 'NRM',
};

export interface OsunLivePu {
  results: EkPartyResult[];
  accredited: number;
  registered: number;
  status?: string;
  presidingOfficer?: string;
  /** EC8A sheet image URL carried on collated records (provenance fallback). */
  sheetUrl?: string;
  /** True when the accredited-voters box on the sheet was blank/unreadable. */
  accreditedUnknown?: boolean;
  /** Result-sheet quality flags (same checks as the upload-monitor modals). */
  flags: QualityFlagKey[];
}

export interface OsunWardAgg {
  reported: number;                    // PUs with an uploaded result
  accredited: number;
  results: Record<string, number>;     // party code → votes
  pus: Map<string, OsunLivePu>;        // 3-digit PU code → live PU record
}

/** key: "<lgaNum>:<wardNum>" (numeric, no leading zeros — matches geo ids) */
export type OsunLiveAgg = Map<string, OsunWardAgg>;

export function wardAggKey(lgaId: string | number, wardId: string | number): string {
  return `${Number(lgaId)}:${Number(wardId)}`;
}

/** Canonical Osun delimiter: state 29, 2-digit LGA (01–30), 2-digit ward, 3-digit PU. */
const OSUN_DELIMITER = /^29-(\d{2})-(\d{2})-(\d{3})$/;

export function aggregateOsunLive(records: EradRecord[]): OsunLiveAgg {
  const agg: OsunLiveAgg = new Map();
  // strict-validate + dedupe by canonical pu_delimiter — last write wins
  const byPu = new Map<string, EradRecord>();
  for (const r of records) {
    const d = r.pu_delimiter?.trim() ?? '';
    if (!OSUN_DELIMITER.test(d)) continue; // reject malformed/misclassified records
    const lgaNum = Number(d.slice(3, 5));
    if (lgaNum < 1 || lgaNum > 30) continue; // Osun has exactly 30 LGAs
    byPu.set(d, r);
  }

  for (const [delim, r] of byPu) {
    const parts = delim.split('-'); // 29-LL-WW-NNN
    const key = wardAggKey(parts[1], parts[2]);
    let w = agg.get(key);
    if (!w) { w = { reported: 0, accredited: 0, results: {}, pus: new Map() }; agg.set(key, w); }

    const puResults: EkPartyResult[] = [];
    for (const [col, code] of Object.entries(PARTY_KEYS)) {
      const v = num(r[col]);
      if (v > 0) { puResults.push({ code, votes: v }); w.results[code] = (w.results[code] ?? 0) + v; }
    }
    // A missing accredited_voters field means the box was blank/unreadable on
    // the sheet: it contributes 0 to rollups (sums cover readable sheets only)
    // but is flagged so the UI can say "not readable" instead of showing 0.
    const accreditedUnknown = r.accredited_voters == null;
    const accredited = num(r.accredited_voters);
    w.reported += 1;
    w.accredited += accredited;
    w.pus.set(parts[3].padStart(3, '0'), {
      results: puResults.sort((a, b) => b.votes - a.votes),
      accredited,
      registered: num(r.voters_on_register),
      status: r.status,
      presidingOfficer: r.presiding_officer,
      sheetUrl: r.result_sheet_url,
      accreditedUnknown,
      flags: osunPuFlags(r),
    });
  }
  return agg;
}
