// ──────────────────────────────────────────────────────────────────────────
// Ekiti 2026 Gubernatorial — LIVE aggregation
//
// Pure (no React, server- & client-safe) functions that turn ERAD's raw
// polling-unit feed (https://erad.ng/api/api_get_verified_data) into the exact
// `EkState` shape the UI already consumes, so the page can drill
// State → LGA → Ward against real, live data.
//
// Recipe (validated against erad.ng's own published headline):
//   • State headline  = Σ over ALL verified records (deduped by pu_delimiter).
//     This reproduces the platform's figures exactly: valid 365,304,
//     accredited 375,378, APC−PDP margin 269,341.
//   • LGA / Ward      = grouped by the structural codes inside pu_delimiter
//     ("state-lga-ward-pu", e.g. "13-01-08-013"), which is far cleaner than
//     the free-text `lga`/`registration_area` strings (24 spelling variants
//     for 16 LGAs in the raw feed).
//   • Completion      = reported PUs ÷ official total PUs per LGA (Σ = 2,445).
//   • Registered (state) is the full Ekiti register (a fixed constant) so the
//     headline turnout matches the platform; LGA/ward registers are the live
//     Σ voters_on_register from the reported PUs.
// ──────────────────────────────────────────────────────────────────────────

import type { EkState, EkLGA, EkWard, EkPU, EkPartyResult, QualityFlagKey, EkFlaggedPU, EkPendingPU } from './ekitiResults';
import { QUALITY_FLAG_ORDER } from './ekitiResults';
// Type-only import — the registry data itself is passed in by the server routes,
// so the 2,445-row table is never bundled into the client.
import type { EkitiRegistryPU } from './ekitiPuRegistry';

export const ERAD_VERIFIED_URL = 'https://erad.ng/api/api_get_verified_data';

// ERAD's result-sheet download feed — one record per polling unit whose IReV
// sheet has been pulled into ERAD. Powers the Upload Monitoring tab.
export const ERAD_DOWNLOADS_URL = 'https://erad.ng/api/api_get_downloads_ekiti26';

// Full Ekiti State register (INEC) — used for the state-level turnout headline.
const STATE_REGISTERED = 1_059_360;

// ERAD party columns (lowercase) → app party codes (uppercase, match PARTIES).
const PARTY_KEYS: Record<string, string> = {
  a: 'A', aa: 'AA', aac: 'AAC', adc: 'ADC', adp: 'ADP', apc: 'APC',
  apm: 'APM', app: 'APP', lp: 'LP', nnpp: 'NNPP', pdp: 'PDP', prp: 'PRP',
  sdp: 'SDP', ypp: 'YPP', zlp: 'ZLP', apga: 'APGA', nrm: 'NRM',
};

// LGA code (2nd segment of pu_delimiter) → canonical id + display name.
const LGA_BY_CODE: Record<string, { id: string; name: string }> = {
  '01': { id: 'ado-ekiti', name: 'Ado Ekiti' },
  '02': { id: 'efon', name: 'Efon' },
  '03': { id: 'ekiti-east', name: 'Ekiti East' },
  '04': { id: 'ekiti-west', name: 'Ekiti West' },
  '05': { id: 'ekiti-south-west', name: 'Ekiti South West' },
  '06': { id: 'emure', name: 'Emure' },
  '07': { id: 'gbonyin', name: 'Gbonyin' }, // AIYEKIRE in the raw feed
  '08': { id: 'ido-osi', name: 'Ido / Osi' },
  '09': { id: 'ijero', name: 'Ijero' },
  '10': { id: 'ikere', name: 'Ikere' },
  '11': { id: 'ikole', name: 'Ikole' },
  '12': { id: 'ilejemeje', name: 'Ilejemeje' },
  '13': { id: 'irepodun-ifelodun', name: 'Irepodun / Ifelodun' },
  '14': { id: 'ise-orun', name: 'Ise / Orun' },
  '15': { id: 'moba', name: 'Moba' },
  '16': { id: 'oye', name: 'Oye' },
};

// Official total polling units per LGA (Σ = 2,445). Stable INEC constant; used
// as the denominator for "% of PUs reported".
const TOTAL_PUS: Record<string, number> = {
  'ado-ekiti': 344, efon: 119, 'ekiti-east': 112, 'ekiti-west': 184,
  'ekiti-south-west': 188, emure: 94, gbonyin: 115, 'ido-osi': 144,
  ijero: 145, ikere: 125, ikole: 189, ilejemeje: 91,
  'irepodun-ifelodun': 174, 'ise-orun': 114, moba: 116, oye: 191,
};

// Electoral wards per LGA (Σ = 177). Stable INEC constant, used by the upload
// ledger's per-LGA rows.
const WARDS_BY_ID: Record<string, number> = {
  'ado-ekiti': 13, efon: 10, 'ekiti-east': 12, 'ekiti-west': 11,
  'ekiti-south-west': 11, emure: 10, gbonyin: 10, 'ido-osi': 11,
  ijero: 12, ikere: 11, ikole: 12, ilejemeje: 10,
  'irepodun-ifelodun': 11, 'ise-orun': 10, moba: 11, oye: 12,
};

export const EKITI_STRUCTURE = {
  totalLGAs: Object.keys(LGA_BY_CODE).length,
  totalWards: Object.values(WARDS_BY_ID).reduce((sum, value) => sum + value, 0),
  totalPUs: Object.values(TOTAL_PUS).reduce((sum, value) => sum + value, 0),
} as const;

export interface EradRecord {
  pu_delimiter?: string;
  lga?: string;
  registration_area?: string;
  polling_unit?: string;
  polling_unit_code?: string;
  presiding_officer?: string;
  voters_on_register?: string;
  accredited_voters?: string;
  total_valid_votes?: string;
  ballot_issued?: string;
  unused_ballot?: string;
  spoilt_ballot?: string;
  rejected_ballot?: string;
  used_ballot?: string;
  status?: string;
  [party: string]: string | undefined;
}

const num = (v: string | undefined): number => parseInt(v ?? '0', 10) || 0;

// Deterministic small hash → stable, plausible engagement seeds (no Math.random).
function hash(str: string): number {
  let x = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; }
  return x >>> 0;
}

const ROMAN = /^[ivxl]+$/i;
function titleCase(s: string): string {
  return s.toLowerCase().split(/\s+/).filter(Boolean).map(w =>
    ROMAN.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)
  ).join(' ').replace(/\s*\/\s*/g, ' / ');
}

function partyResults(sum: Record<string, number>): EkPartyResult[] {
  return Object.entries(sum)
    .filter(([, v]) => v > 0)
    .map(([code, votes]) => ({ code, votes }))
    .sort((a, b) => b.votes - a.votes);
}

function emptyPartySum(): Record<string, number> {
  const o: Record<string, number> = {};
  for (const code of Object.values(PARTY_KEYS)) o[code] = 0;
  return o;
}

function addParties(into: Record<string, number>, rec: EradRecord): void {
  for (const [key, code] of Object.entries(PARTY_KEYS)) into[code] += num(rec[key]);
}

/**
 * Diff the full INEC polling-unit registry against the set of PUs already
 * present in a live feed (by pu_delimiter) to derive the polling units that have
 * NOT yet uploaded a result — each carrying its real name, ward, LGA and the
 * registered-voter figure from the registry. Sorted LGA → ward → PU code.
 */
export function computePendingPUs(
  registry: EkitiRegistryPU[],
  present: Set<string>,
): EkPendingPU[] {
  const out: EkPendingPU[] = [];
  for (const e of registry) {
    if (present.has(e.delimiter)) continue;
    const parts = e.delimiter.split('-');
    const meta = LGA_BY_CODE[parts[1]];
    out.push({
      code: parts[3] || e.delimiter,
      name: titleCase(e.name),
      ward: titleCase(e.ward),
      lga: meta?.name ?? titleCase(`LGA ${parts[1] ?? ''}`),
      puId: e.delimiter,
      wardId: meta ? `${meta.id}-${parts[2]}` : '',
      lgaId: meta?.id ?? '',
      registered: e.registered,
    });
  }
  out.sort((a, b) => a.lga.localeCompare(b.lga) || a.ward.localeCompare(b.ward) || a.code.localeCompare(b.code, undefined, { numeric: true }));
  return out;
}

/**
 * Aggregate ERAD's raw verified PU feed into the live EkState the UI consumes.
 * Records are deduped by pu_delimiter (last write wins) before aggregation.
 *
 * When the optional `registry` is supplied (server routes only), the polling
 * units present in the registry but absent from the verified feed are injected
 * into the drill tree as UNREPORTED leaves (zeroed results, registered voters
 * from the registry, accredited 0) so they are navigable and render a
 * "no result yet" page. Parent ward/LGA/state aggregates are left untouched —
 * pending PUs have not reported, so they must not move any tallies.
 */
export function aggregateEkitiState(records: EradRecord[], registry?: EkitiRegistryPU[]): EkState {
  // Dedupe by canonical PU code.
  const byPU = new Map<string, EradRecord>();
  for (const r of records) {
    const d = r.pu_delimiter;
    if (!d || d.split('-').length !== 4) continue;
    byPU.set(d, r);
  }

  // Group: lgaCode → wardCode → records.
  const lgaGroups = new Map<string, Map<string, EradRecord[]>>();
  for (const r of byPU.values()) {
    const [, lgaCode, wardCode] = r.pu_delimiter!.split('-');
    if (!LGA_BY_CODE[lgaCode]) continue;
    let wards = lgaGroups.get(lgaCode);
    if (!wards) { wards = new Map(); lgaGroups.set(lgaCode, wards); }
    let list = wards.get(wardCode);
    if (!list) { list = []; wards.set(wardCode, list); }
    list.push(r);
  }

  const stateParty = emptyPartySum();
  let stateAccredited = 0;
  let stateReportedPUs = 0;

  const lgas: EkLGA[] = [];

  for (const [lgaCode, wardMap] of lgaGroups) {
    const meta = LGA_BY_CODE[lgaCode];
    const lgaParty = emptyPartySum();
    let lgaRegistered = 0;
    let lgaAccredited = 0;
    let lgaReportedPUs = 0;

    const wards: EkWard[] = [];

    for (const [wardCode, recs] of wardMap) {
      const wardParty = emptyPartySum();
      let wReg = 0, wAcc = 0;
      const wardName = titleCase(
        recs.map(r => r.registration_area).find(Boolean) ?? `Ward ${wardCode}`
      );
      const id = `${meta.id}-${wardCode}`;
      const pus: EkPU[] = [];
      for (const r of recs) {
        wReg += num(r.voters_on_register);
        wAcc += num(r.accredited_voters);
        addParties(wardParty, r);
        addParties(lgaParty, r);
        addParties(stateParty, r);

        // Each verified record IS one polling unit — surface it as the
        // deepest drill level with its real INEC name/code & sheet status.
        const puCode = r.pu_delimiter!.split('-')[3] ?? '';
        const puParty = emptyPartySum();
        addParties(puParty, r);
        const puSeed = hash(r.pu_delimiter!);
        pus.push({
          id: r.pu_delimiter!,
          name: titleCase(r.polling_unit ?? `Polling Unit ${puCode}`),
          code: r.polling_unit_code || puCode,
          results: partyResults(puParty),
          registeredVoters: num(r.voters_on_register),
          accreditedVoters: num(r.accredited_voters),
          reported: true,
          status: r.status,
          presidingOfficer: r.presiding_officer,
          flags: computePuFlags(r),
          baseViews: 20 + (puSeed % 200),
          baseLikes: 1 + ((puSeed >>> 7) % 30),
        });
      }
      pus.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
      lgaRegistered += wReg;
      lgaAccredited += wAcc;
      lgaReportedPUs += recs.length;

      const seed = hash(id);
      wards.push({
        id,
        name: wardName,
        subLabel: `${recs.length} polling unit${recs.length === 1 ? '' : 's'} reported`,
        results: partyResults(wardParty),
        registeredVoters: wReg,
        accreditedVoters: wAcc,
        reported: recs.length > 0,
        pus,
        baseViews: 60 + (seed % 540),
        baseLikes: 4 + ((seed >>> 9) % 70),
      });
    }

    wards.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    const results = partyResults(lgaParty);
    const margin = (results[0]?.votes ?? 0) - (results[1]?.votes ?? 0);
    const totalPUs = TOTAL_PUS[meta.id] ?? lgaReportedPUs;
    const completion = Math.min(100, Math.round((lgaReportedPUs / totalPUs) * 100));
    const turnoutPct = lgaRegistered > 0 ? (lgaAccredited / lgaRegistered) * 100 : 0;
    const seed = hash(meta.id);

    lgas.push({
      id: meta.id,
      name: meta.name,
      results,
      wards,
      registeredVoters: lgaRegistered,
      accreditedVoters: lgaAccredited,
      turnoutPct,
      margin,
      completion,
      reported: lgaReportedPUs > 0,
      baseViews: 1400 + (seed % 5200),
      baseLikes: 80 + ((seed >>> 11) % 640),
    });

    stateAccredited += lgaAccredited;
    stateReportedPUs += lgaReportedPUs;
  }

  // Inject the registry's pending (unreported) polling units as drill leaves so
  // they are navigable and render a "no result yet" page. Aggregates above are
  // intentionally left untouched — these PUs have not reported.
  if (registry) {
    const lgaById = new Map(lgas.map(l => [l.id, l]));
    for (const pend of computePendingPUs(registry, new Set(byPU.keys()))) {
      let lga = lgaById.get(pend.lgaId);
      if (!lga) {
        // No verified PU in this LGA yet — create an unreported shell so its
        // pending PUs stay navigable (aggregates remain zero/untouched).
        const lSeed = hash(pend.lgaId);
        lga = {
          id: pend.lgaId,
          name: pend.lga,
          results: [],
          wards: [],
          registeredVoters: 0,
          accreditedVoters: 0,
          turnoutPct: 0,
          margin: 0,
          completion: 0,
          reported: false,
          baseViews: 1400 + (lSeed % 5200),
          baseLikes: 20 + ((lSeed >>> 9) % 200),
        };
        lgas.push(lga);
        lgaById.set(pend.lgaId, lga);
      }
      let ward = lga.wards.find(w => w.id === pend.wardId);
      if (!ward) {
        const wSeed = hash(pend.wardId);
        ward = {
          id: pend.wardId,
          name: pend.ward,
          subLabel: '0 polling units reported',
          results: [],
          registeredVoters: 0,
          accreditedVoters: 0,
          reported: false,
          pus: [],
          baseViews: 60 + (wSeed % 540),
          baseLikes: 4 + ((wSeed >>> 9) % 70),
        };
        lga.wards.push(ward);
      }
      const pSeed = hash(pend.puId);
      ward.pus.push({
        id: pend.puId,
        name: pend.name,
        code: pend.code,
        results: [],
        registeredVoters: pend.registered,
        accreditedVoters: 0,
        reported: false,
        flags: [],
        baseViews: 20 + (pSeed % 200),
        baseLikes: 1 + ((pSeed >>> 7) % 30),
      });
    }
    // Re-sort touched collections so newly injected nodes slot into place.
    for (const lga of lgas) {
      lga.wards.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      for (const w of lga.wards) w.pus.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    }
  }

  lgas.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  const totalPUsAll = Object.values(TOTAL_PUS).reduce((s, v) => s + v, 0);
  const stateCompletion = Math.min(100, Math.round((stateReportedPUs / totalPUsAll) * 100));

  return {
    id: 'ekiti',
    name: 'Ekiti State',
    results: partyResults(stateParty),
    lgas,
    registeredVoters: STATE_REGISTERED,
    accreditedVoters: stateAccredited,
    completion: stateCompletion,
    baseViews: 10,
    baseLikes: 5,
  };
}

// ── Upload Monitoring ───────────────────────────────────────────────────────

export interface EradDownloadRecord {
  pu_code?: string;
  downloaded?: string;
  download_status?: string;
  created_at?: string;
  updated_at?: string;
  [field: string]: string | null | undefined;
}

export interface EkUploadLga {
  id: string;
  name: string;
  wards: number;
  expected: number;
  downloaded: number;
  pending: number;
  pct: number;
}

// Result-sheet quality flags, derived from the verified result feed. `sampled`
// is the number of result sheets the flags were computed over (the denominator
// for the displayed percentages).
export interface EkUploadQuality {
  sampled: number;
  unreadable: number;      // status "Result sheet not clear"
  incorrect: number;       // sheet not properly stamped &/or signed
  overVoting: number;      // ballots used > accredited voters
  reconciliation: number;  // ballots issued ≠ unused + used + spoilt
  // Per-flag list of the polling units affected (for the drill-in modal).
  flagged: Record<QualityFlagKey, EkFlaggedPU[]>;
}

export interface EkUploadStats {
  expected: number;
  downloaded: number;
  pending: number;
  progressPct: number;
  avgRate: number;
  peakRate: number;
  byHour: { hour: string; count: number }[];
  lgas: EkUploadLga[];
  quality: EkUploadQuality;
  // The individual polling units still awaiting a result sheet (registry minus
  // the verified feed). Empty on the static fallback / when verified is absent.
  pendingPUs: EkPendingPU[];
}

// Last validated quality snapshot (from the verified feed) — SSR/first-paint
// fallback, swapped for live figures after mount.
export const EKITI_QUALITY_FALLBACK: EkUploadQuality = {
  sampled: 2390, unreadable: 10, incorrect: 127, overVoting: 616, reconciliation: 913,
  flagged: { unreadable: [], incorrect: [], overVoting: [], reconciliation: [] },
};

/**
 * Result-sheet quality flags raised against a SINGLE polling-unit record, using
 * the INEC reconciliation/certification semantics published on the result sheet.
 * The acc>0 / issued>0 guards are DELIBERATE — they stop blank/unreported sheets
 * (all-zero fields) being falsely flagged. Shared by the upload-monitoring tally
 * and the per-PU drill-down badges so both stay in lockstep.
 */
export function computePuFlags(r: EradRecord): QualityFlagKey[] {
  const flags: QualityFlagKey[] = [];
  const status = (r.status ?? '').toLowerCase();
  if (status.includes('not clear')) flags.push('unreadable');
  // Improperly certified: missing stamp and/or signature.
  if (status.includes('not stamped') || status.includes('not signed')) flags.push('incorrect');

  const acc = num(r.accredited_voters);
  const used = num(r.used_ballot);
  const issued = num(r.ballot_issued);
  const unused = num(r.unused_ballot);
  const spoilt = num(r.spoilt_ballot);

  // Over-voting: more ballots in the box than accredited voters.
  if (acc > 0 && used > acc) flags.push('overVoting');
  // Reconciliation: issued ballots must equal accounted ballots.
  if (issued > 0 && unused + used + spoilt !== issued) flags.push('reconciliation');
  return flags;
}

/**
 * Derive result-sheet quality flags from ERAD's verified feed, collecting both
 * the per-flag counts and the list of affected polling units (so the UI can pop
 * a modal of exactly which PUs were flagged for each anomaly).
 */
export function aggregateUploadQuality(records: EradRecord[]): EkUploadQuality {
  const seen = new Map<string, EradRecord>();
  for (const r of records) {
    const d = r.pu_delimiter;
    if (!d || d.split('-').length !== 4) continue;
    seen.set(d, r); // dedupe by canonical PU code (last write wins)
  }

  const flagged: Record<QualityFlagKey, EkFlaggedPU[]> = {
    unreadable: [], incorrect: [], overVoting: [], reconciliation: [],
  };
  for (const r of seen.values()) {
    const fl = computePuFlags(r);
    if (fl.length === 0) continue;
    const parts = r.pu_delimiter!.split('-');
    const meta = LGA_BY_CODE[parts[1]];
    const entry: EkFlaggedPU = {
      code: r.polling_unit_code || parts[3] || r.pu_delimiter!,
      name: titleCase(r.polling_unit ?? `Polling Unit ${parts[3] ?? ''}`),
      ward: titleCase(r.registration_area ?? `Ward ${parts[2] ?? ''}`),
      lga: meta?.name ?? titleCase(r.lga ?? 'Unknown LGA'),
      puId: r.pu_delimiter!,
      wardId: meta ? `${meta.id}-${parts[2]}` : '',
      lgaId: meta?.id ?? '',
    };
    for (const k of fl) flagged[k].push(entry);
  }
  for (const k of QUALITY_FLAG_ORDER) {
    flagged[k].sort((a, b) => a.lga.localeCompare(b.lga) || a.ward.localeCompare(b.ward) || a.code.localeCompare(b.code, undefined, { numeric: true }));
  }

  return {
    sampled: seen.size,
    unreadable: flagged.unreadable.length,
    incorrect: flagged.incorrect.length,
    overVoting: flagged.overVoting.length,
    reconciliation: flagged.reconciliation.length,
    flagged,
  };
}

// Assemble the upload ledger from a per-LGA-code download tally + an hourly
// series. Expected/wards come from the stable INEC constants; everything else
// is driven by the live download feed. Pure & deterministic (hydration-safe).
function buildUploadStats(
  downloadedByCode: Record<string, number>,
  byHour: { hour: string; count: number }[],
  quality: EkUploadQuality,
  pendingPUs: EkPendingPU[] = [],
): EkUploadStats {
  const lgas: EkUploadLga[] = [];
  let totalDownloaded = 0;
  let totalExpected = 0;

  for (const [code, meta] of Object.entries(LGA_BY_CODE)) {
    const expected = TOTAL_PUS[meta.id] ?? 0;
    const downloaded = Math.min(downloadedByCode[code] ?? 0, expected);
    const pending = Math.max(0, expected - downloaded);
    const pct = expected > 0 ? Math.round((downloaded / expected) * 100) : 0;
    lgas.push({ id: meta.id, name: meta.name, wards: WARDS_BY_ID[meta.id] ?? 0, expected, downloaded, pending, pct });
    totalDownloaded += downloaded;
    totalExpected += expected;
  }

  // Highest completion first, then by raw volume.
  lgas.sort((a, b) => b.pct - a.pct || b.downloaded - a.downloaded);

  const peakRate = byHour.reduce((m, h) => Math.max(m, h.count), 0);
  const avgRate = byHour.length ? Math.round(totalDownloaded / byHour.length) : 0;
  const pending = Math.max(0, totalExpected - totalDownloaded);
  const progressPct = totalExpected > 0 ? Math.round((totalDownloaded / totalExpected) * 1000) / 10 : 0;

  return { expected: totalExpected, downloaded: totalDownloaded, pending, progressPct, avgRate, peakRate, byHour, lgas, quality, pendingPUs };
}

/**
 * Aggregate ERAD's raw download feed into the EkUploadStats the Upload
 * Monitoring tab consumes. Per-LGA tally from the 2nd segment of `pu_code`
 * ("13-LL-WW-PPP"); hourly series bucketed by `created_at` (UTC). Quality flags
 * are derived from the verified feed (`verified`); when absent, the static
 * fallback snapshot is used.
 */
export function aggregateEkitiUploads(
  records: EradDownloadRecord[],
  verified?: EradRecord[],
  registry?: EkitiRegistryPU[],
): EkUploadStats {
  const downloadedByCode: Record<string, number> = {};
  const hourBuckets = new Map<number, number>(); // hour-epoch → count

  for (const r of records) {
    const status = (r.download_status ?? '').toLowerCase();
    const isDownloaded = r.downloaded === '1' || status === 'completed';
    if (!isDownloaded) continue;

    const code = (r.pu_code ?? '').split('-')[1];
    if (code && LGA_BY_CODE[code]) downloadedByCode[code] = (downloadedByCode[code] ?? 0) + 1;

    const raw = r.created_at;
    if (raw) {
      const iso = raw.includes('T') ? raw : raw.replace(' ', 'T');
      const hasTz = iso.endsWith('Z') || /[+-]\d\d:?\d\d$/.test(iso);
      const dt = new Date(hasTz ? iso : iso + 'Z');
      if (!Number.isNaN(dt.getTime())) {
        const hourEpoch = Math.floor(dt.getTime() / 3_600_000);
        hourBuckets.set(hourEpoch, (hourBuckets.get(hourEpoch) ?? 0) + 1);
      }
    }
  }

  const byHour = [...hourBuckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([epoch, count]) => ({
      hour: `${String(new Date(epoch * 3_600_000).getUTCHours()).padStart(2, '0')}:00`,
      count,
    }));

  const quality = verified ? aggregateUploadQuality(verified) : EKITI_QUALITY_FALLBACK;

  // Pending-download list: registry minus the verified (resulted) set. Uses the
  // same diff as the drill-tree injection so every listed PU is navigable.
  let pendingPUs: EkPendingPU[] = [];
  if (registry && verified) {
    const present = new Set<string>();
    for (const r of verified) {
      if (r.pu_delimiter && r.pu_delimiter.split('-').length === 4) present.add(r.pu_delimiter);
    }
    pendingPUs = computePendingPUs(registry, present);
  }

  return buildUploadStats(downloadedByCode, byHour, quality, pendingPUs);
}

// Static SSR / first-paint fallback — last validated snapshot of the live feed
// (2,390 of 2,445 sheets downloaded, 97.8%). Swapped for live data after mount.
export const EKITI_UPLOADS_FALLBACK: EkUploadStats = buildUploadStats(
  {
    '01': 339, '02': 119, '03': 95, '04': 182, '05': 185, '06': 93, '07': 114, '08': 144,
    '09': 138, '10': 123, '11': 183, '12': 91, '13': 169, '14': 113, '15': 111, '16': 191,
  },
  [
    { hour: '15:00', count: 407 }, { hour: '16:00', count: 264 }, { hour: '17:00', count: 1010 },
    { hour: '18:00', count: 417 }, { hour: '19:00', count: 30 }, { hour: '20:00', count: 84 },
    { hour: '21:00', count: 146 }, { hour: '22:00', count: 15 }, { hour: '00:00', count: 6 },
    { hour: '09:00', count: 7 }, { hour: '10:00', count: 4 },
  ],
  EKITI_QUALITY_FALLBACK,
);
