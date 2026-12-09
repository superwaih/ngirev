/**
 * Osun 2026 — LIVE results engine.
 *
 * Builds an Ekiti-shaped results tree (EkState → EkLGA → EkWard → EkPU) over
 * the real INEC Osun geography, then merges in whatever verified polling-unit
 * results ERAD has published (via /api/osun-results → aggregateOsunLive).
 *
 * With no live records yet, every figure is genuinely zero: all polling units
 * are Pending, "PUs Reported" is 0% and no party has any votes. As sheets
 * arrive on the verified feed the ward, LGA and state roll-ups fill in from
 * the real per-PU records — roll-ups are exact by construction because they
 * are simple sums of the live PU figures.
 */

import type { OsunStateTree } from './osunRace';
import type { EkPartyResult, EkState, EkLGA, EkWard, EkPU } from './ekitiResults';
import { wardAggKey, type OsunLiveAgg, type OsunLivePu } from './osunLive';
import blankSheetsJson from './osunBlankSheets.json';

/** PU code → sheet URL + reason there is no result (uploaded to IReV without
    a completed EC8A — an incident report was filed instead, or fully blank). */
const BLANK_SHEETS: Record<string, { url: string; remark?: string }> = blankSheetsJson.sheets;

/** Status caption for the 18 polling units with no election result. */
export function blankSheetStatus(remark?: string): string {
  return remark && remark !== 'Fully Blank'
    ? `No Result — Incident Report: ${remark}`
    : 'No Result — Sheet Fully Blank (no reason attached)';
}

export const OSUN_FINAL_META = {
  year: '2026',
  title: 'GUBERNATORIAL',
  subtitle: 'Osun State Governorship Election',
  accentColor: '#16a34a',
  dateLabel: 'Saturday, 15 August 2026',
};

/* 31-multiplier string hash — stable engagement seeds only (no vote data) */
function h(s: string): number {
  let x = 0;
  for (let i = 0; i < s.length; i++) x = (Math.imul(x, 31) + s.charCodeAt(i)) >>> 0;
  return x;
}

const toResults = (m: Record<string, number>): EkPartyResult[] =>
  Object.entries(m).filter(([, v]) => v > 0).map(([code, votes]) => ({ code, votes }));

function sumInto(acc: Record<string, number>, results: EkPartyResult[]) {
  for (const r of results) acc[r.code] = (acc[r.code] ?? 0) + r.votes;
}

export interface OsunFinal {
  state: EkState;
  /** "<lgaId>:<wardId>" → live PU records for that ward (drives PU pages) */
  livePusByWard: Map<string, Map<string, OsunLivePu>>;
}

export function buildOsunFinal(tree: OsunStateTree, live?: OsunLiveAgg | null): OsunFinal {
  const livePusByWard = new Map<string, Map<string, OsunLivePu>>();
  const stateAcc: Record<string, number> = {};
  let stReg = 0, stAcc = 0, stPus = 0, stRep = 0;

  const lgas: EkLGA[] = tree.lgas.map(l => {
    const lgaAcc: Record<string, number> = {};
    let reg = 0, acc = 0, rep = 0;

    const wards: EkWard[] = l.wards.map(w => {
      const key = wardAggKey(l.id, w.id);
      const wAgg = live?.get(key) ?? null;
      const reportedPus = Math.min(wAgg?.reported ?? 0, w.pus);
      if (wAgg) livePusByWard.set(`${l.id}:${w.id}`, wAgg.pus);
      const results = wAgg ? toResults(wAgg.results) : [];
      const accredited = wAgg?.accredited ?? 0;
      sumInto(lgaAcc, results);
      reg += w.voters; acc += accredited; rep += reportedPus;
      const hv = h(`${w.id}|eng`);
      return {
        id: w.id, name: w.name,
        subLabel: `${w.pus} polling units · ${Math.round((reportedPus / w.pus) * 100)}% reported`,
        results,
        registeredVoters: w.voters, accreditedVoters: accredited,
        reported: reportedPus > 0, pus: [],
        baseViews: 140 + (hv % 900), baseLikes: 3 + (hv % 38),
      };
    });

    sumInto(stateAcc, toResults(lgaAcc));
    stReg += reg; stAcc += acc; stPus += l.pus; stRep += rep;

    const sorted = toResults(lgaAcc).sort((a, b) => b.votes - a.votes);
    const hv = h(`${l.id}|eng`);
    return {
      id: l.id, name: l.name,
      results: sorted, wards,
      registeredVoters: reg, accreditedVoters: acc,
      turnoutPct: reg ? (acc / reg) * 100 : 0,
      margin: (sorted[0]?.votes ?? 0) - (sorted[1]?.votes ?? 0),
      completion: l.pus ? (rep / l.pus) * 100 : 0,
      reported: rep > 0,
      baseViews: 800 + (hv % 4200), baseLikes: 20 + (hv % 160),
    };
  });

  const state: EkState = {
    id: 'osun', name: 'Osun State',
    results: toResults(stateAcc).sort((a, b) => b.votes - a.votes),
    lgas,
    registeredVoters: stReg, accreditedVoters: stAcc,
    completion: stPus ? Math.round((stRep / stPus) * 100) : 0,
    baseViews: 23400, baseLikes: 812,
  };
  return { state, livePusByWard };
}

/* ── PU-level rows: real registry + live records only ─────────────────────── */

export interface OsunPuRow { id: string; code: string; name: string; voters: number }

/**
 * Build one ward's polling-unit list from the real INEC registry rows,
 * attaching REAL results only where the live feed has a record for that PU
 * (matched by the 3-digit PU code at the end of the delimiter). Everything
 * else renders as Pending with zero figures.
 */
export function buildWardPus(rows: OsunPuRow[], livePus?: Map<string, OsunLivePu> | null): EkPU[] {
  return rows.map(r => {
    const puCode3 = r.code.split('-')[3] ?? r.code; // registry codes are 29-LL-WW-NNN
    const liveRec = livePus?.get(puCode3) ?? null;
    const blank = !liveRec ? BLANK_SHEETS[r.code] : undefined;
    const hv = h(`${r.code}|eng`);
    return {
      id: r.id, name: r.name, code: r.code,
      results: liveRec?.results ?? [],
      // PU level shows the register as recorded on its own EC8A sheet when a
      // real record carries one; ward/LGA/state statistics keep the official
      // apportioned register. Sheet register makes the PU turnout truthful.
      registeredVoters: liveRec && liveRec.registered > 0 ? liveRec.registered : r.voters,
      accreditedVoters: liveRec?.accredited ?? 0,
      reported: !!liveRec,
      status: liveRec?.status ?? (blank ? blankSheetStatus(blank.remark) : undefined),
      presidingOfficer: liveRec?.presidingOfficer,
      sheetUrl: liveRec?.sheetUrl ?? blank?.url,
      incidentRemark: liveRec ? undefined : blank?.remark,
      accreditedUnknown: liveRec?.accreditedUnknown,
      flags: liveRec?.flags,
      baseViews: 30 + (hv % 240), baseLikes: hv % 14,
    };
  });
}
