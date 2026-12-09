// ──────────────────────────────────────────────────────────────────────────
// Ekiti State 2026 Gubernatorial — LIVE results dataset
//
// Source: ERAD 2.0 "Election Result Analysis" (https://erad.ng/ekiti26).
// The LGA-level figures below are aggregated from ERAD's verified
// polling-unit dataset (api_get_verified_data), filtered to results
// "Stamped and Signed" and deduped by pu_delimiter (canonical INEC PU code):
//   registered = Σ voters_on_register, accredited = Σ accredited_voters,
//   votes = Σ total_valid_votes, leader/runner/margin from Σ party columns,
//   turnout = accredited ÷ registered, completion = collated PUs ÷ total PUs.
// Because the dashboard is live, these track collation and may differ by a
// percent or two from any single earlier snapshot. Per-party splits and
// ward-level breakdowns are projected deterministically from these LGA figures
// so the page can drill State → LGA → Ward while every level rolls up exactly
// to the LGA totals. All numbers are integers and fully deterministic, so
// server and client render identically (no hydration drift).
// ──────────────────────────────────────────────────────────────────────────

export interface EkPartyResult { code: string; votes: number; }

// Result-sheet quality issues a polling unit can be flagged for. Derived from
// the verified feed; shared by the Upload-Monitoring flags and the per-PU badges
// on the drill-down so both surfaces stay in lockstep.
export type QualityFlagKey = 'unreadable' | 'incorrect' | 'overVoting' | 'reconciliation';

export interface QualityFlagMeta {
  key: QualityFlagKey;
  label: string;   // section heading ("Over-voting Flags")
  badge: string;   // singular badge text ("Over-Voting Flag")
  color: string;
  description: string;
}

export const QUALITY_FLAG_META: Record<QualityFlagKey, QualityFlagMeta> = {
  unreadable: { key: 'unreadable', label: 'Unreadable Sheets', badge: 'Unreadable Sheet', color: '#f59e0b', description: 'Result sheet not clear enough to read' },
  incorrect: { key: 'incorrect', label: 'Incorrect Uploads', badge: 'Incorrect Upload', color: '#ef4444', description: 'Result sheet missing stamp or signature' },
  overVoting: { key: 'overVoting', label: 'Over-voting Flags', badge: 'Over-Voting Flag', color: '#ec4899', description: 'Ballots used exceed accredited voters' },
  reconciliation: { key: 'reconciliation', label: 'Reconciliation Errors', badge: 'Reconciliation Error', color: '#8b5cf6', description: 'Ballot accounting does not reconcile' },
};

export const QUALITY_FLAG_ORDER: QualityFlagKey[] = ['unreadable', 'incorrect', 'overVoting', 'reconciliation'];

// One flagged polling unit, as listed in the Quality-Flags modal.
export interface EkFlaggedPU {
  code: string; name: string; ward: string; lga: string;
  puId: string; wardId: string; lgaId: string;
}

// One polling unit that has NOT yet uploaded a result sheet, as listed in the
// Pending-Download modal. Same identity fields as EkFlaggedPU (so it can reuse
// the drill-in navigation) plus the registered-voter figure from the registry.
export interface EkPendingPU {
  code: string; name: string; ward: string; lga: string;
  puId: string; wardId: string; lgaId: string;
  registered: number;
}

export interface EkPU {
  id: string; name: string; code: string;
  results: EkPartyResult[];
  registeredVoters: number; accreditedVoters: number;
  reported: boolean; status?: string; presidingOfficer?: string;
  flags?: QualityFlagKey[];
  /** EC8A sheet image URL carried on collated records (provenance fallback). */
  sheetUrl?: string;
  /** True when the accredited-voters box on the sheet was blank/unreadable. */
  accreditedUnknown?: boolean;
  /** Why this PU has NO result (from the incident-report analysis), e.g.
      "Violence", "Issue of Over-Voting", "Snatching of Election Material",
      or "Fully Blank" — rendered as a badge on the PU page. */
  incidentRemark?: string;
  baseViews: number; baseLikes: number;
}
export interface EkWard {
  id: string; name: string; subLabel: string;
  results: EkPartyResult[];
  registeredVoters: number; accreditedVoters: number;
  reported: boolean; pus: EkPU[]; baseViews: number; baseLikes: number;
}
export interface EkLGA {
  id: string; name: string;
  results: EkPartyResult[]; wards: EkWard[];
  registeredVoters: number; accreditedVoters: number;
  turnoutPct: number; margin: number; completion: number;
  reported: boolean; baseViews: number; baseLikes: number;
}
export interface EkState {
  id: string; name: string;
  results: EkPartyResult[]; lgas: EkLGA[];
  registeredVoters: number; accreditedVoters: number;
  completion: number;
  baseViews: number; baseLikes: number;
}

export const EKITI_META = {
  year: '2026',
  title: 'GUBERNATORIAL',
  subtitle: 'Ekiti State Governorship Election',
  accentColor: '#16a34a',
  dateLabel: 'Saturday, 21 June 2026',
};

// ── Raw LGA figures straight from the analysis ────────────────────────────
// leader: party leading that LGA · runner: closest challenger
interface RawLGA {
  id: string; name: string; votes: number; registered: number;
  turnout: number; margin: number; completion: number;
  wards: number; leader: string; runner: string;
}

// Real INEC ward (registration area) names per LGA, sourced from the ERAD
// Ekiti 2026 dataset (erad.ng/api). Order matches the official ward codes;
// any LGA not listed falls back to "Ward N".
const WARD_NAMES: Record<string, string[]> = {
  'ekiti-west': ['Aramoko I', 'Aramoko II', 'Aramoko III / Erio', 'Erijiyan I', 'Erijiyan II', 'Ikogosi', 'Ipole Iloro', 'Okemesi I', 'Okemesi II', 'Okemesi III', 'Ido Ajinare'],
  'ado-ekiti': ["Ado 'A' Idofin", "Ado 'B' Inisa", "Ado 'C' Idolofin", "Ado 'D' Ijigbo", "Ado 'E' Ijoka", "Ado 'F' Okeyinmi", "Ado 'G' Oke Ila", "Ado 'H' Ereguru", "Ado 'I' Dallimore", "Ado 'J' Okesa", "Ado 'K' Irona", "Ado 'L' Igbehin", "Ado 'M' Farm Settlement"],
  'ijero': ["Ijero Ward 'A'", "Ijero Ward 'B'", "Ijero Ward 'C'", "Ijero Ward 'D'", "Ipoti Ward 'A'", "Ipoti Ward 'B'", 'Odo Owa', "Iloro Ward 'A'", "Iloro / Ijunrin Ward 'B'", "Ikoro Ward 'A'", "Ekamarun Ward 'A'", 'Ekameta'],
  'ikole': ['Ikole West I', 'Ikole West II', 'Ikole East', 'Ikole North', 'Ikole South', 'Araromi / Bolorunduro', 'Ijesa Isu', 'Odo Ayedun I', 'Odo Ayedun / Ayebode', 'Oke Ayedun', 'Ipao / Oke Ako / Irele', 'Itapaji / Iyemero'],
  'oye': ['Itapa / Osin', 'Oye I', 'Oye II', 'Ayegbaju', 'Ilupeju I', 'Ilupeju II', 'Ire I', 'Ire II', 'Ayede North', 'Ayede South Itaji', 'Isan / Ilafon / Ilemeso', 'Omu Oke / Omu Odo / Ijelu'],
  'ikere': ['Atiba / Aafin', 'Okeruku', 'Ugele / Aroku', 'Agbado / Oyo', 'Ogbonjana', 'Oke - Osun', 'Idemo', 'Ilapetu / Ijao', 'Are Araromi', 'Afao / Kajola', 'Odose', 'Oke Ayedun'],
  'ido-osi': ['Ido I', 'Ido II', 'Ifaki I', 'Ifaki II', 'Ilogbo', 'Usi', 'Osi', 'Orin / Ora', 'Igbole / Ifisin / Aaye', 'Ayetoro I', 'Ayetoro II'],
  'gbonyin': ['Egbe / Iro', 'Ode I', 'Ode II', 'Ode III', 'Imesi', 'Agbado', 'Aisegba I', 'Aisegba II', 'Iluomoba', 'Ijan'],
  'moba': ['Otun I', 'Otun II', 'Otun III', 'Igogo I', 'Igogo II', 'Erinmope I', 'Erinmope II', 'Ikun I', 'Ikun II', 'Osun', 'Osan'],
  'irepodun-ifelodun': ['Afao', 'Are', 'Awo', 'Igbemo', 'Igede I', 'Igede II', 'Igede III', 'Iropora / Esure / Eyio', 'Iworoko', 'Iyin I', 'Iyin II'],
  'ekiti-south-west': ['Ilawe I', 'Ilawe II', 'Ilawe III', 'Ilawe IV', 'Ilawe V', 'Ilawe VI', 'Ilawe VII', 'Igbara Odo I', 'Igbara Odo II', 'Ogotun I', 'Ogotun II'],
  'emure': ['Odo-Emure I', 'Odo-Emure II', 'Odo-Emure III', 'Odo-Emure IV', 'Oke Emure I', 'Oke Emure II', 'Idamudu I', 'Idamudu II', 'Ogbontioro I', 'Ogbontioro II'],
  'efon': ['Efon I', 'Efon II', 'Efon III', 'Efon IV', 'Efon V', 'Efon VI', 'Efon VII', 'Efon VIII', 'Efon IX', 'Efon X'],
  'ekiti-east': ['Omuo-Oke I', 'Omuo Oke II', 'Araromi Omuo', 'Kota I', 'Kota II', 'Obadore I', 'Obadore II', 'Obadore III', 'Obadore IV', 'Ilasa I', 'Ilasa II / Ikun / Araromi'],
  'ilejemeje': ['Ewu', 'Eda Oniyo', 'Obada', 'Iye I', 'Iye II', 'Iye III', 'Ijesamodu', 'Iludun I', 'Iludun II', 'Ipere'],
  'ise-orun': ['Odo Ise I', 'Odo Ise II', 'Odo Ise III', 'Erinwa I', 'Erinwa II', 'Oraye I', 'Oraye II', 'Oraye III', 'Orun I', 'Orun II'],
};

const RAW_LGAS: RawLGA[] = [
  { id: 'ekiti-west',          name: 'Ekiti West',          votes: 27141, registered: 51964,  turnout: 50.7, margin: 19734, completion: 81.0, wards: 11, leader: 'APC', runner: 'PDP' },
  { id: 'ado-ekiti',           name: 'Ado Ekiti',           votes: 39692, registered: 169773, turnout: 24.2, margin: 30976, completion: 53.2, wards: 13, leader: 'APC', runner: 'PDP' },
  { id: 'ijero',               name: 'Ijero',               votes: 23272, registered: 51806,  turnout: 47.2, margin: 18390, completion: 52.6, wards: 12, leader: 'APC', runner: 'PDP' },
  { id: 'ikole',               name: 'Ikole',               votes: 20249, registered: 56556,  turnout: 37.1, margin: 18423, completion: 57.3, wards: 12, leader: 'APC', runner: 'ADC' },
  { id: 'oye',                 name: 'Oye',                 votes: 20240, registered: 63274,  turnout: 32.9, margin: 14109, completion: 82.2, wards: 12, leader: 'APC', runner: 'PDP' },
  { id: 'ikere',               name: 'Ikere',               votes: 18661, registered: 59884,  turnout: 33.5, margin: 892,   completion: 55.3, wards: 12, leader: 'APC', runner: 'PDP' },
  { id: 'ido-osi',             name: 'Ido / Osi',           votes: 17978, registered: 55125,  turnout: 33.5, margin: 14819, completion: 59.6, wards: 11, leader: 'APC', runner: 'PDP' },
  { id: 'gbonyin',             name: 'Gbonyin',             votes: 16323, registered: 47893,  turnout: 34.0, margin: 13094, completion: 57.9, wards: 10, leader: 'APC', runner: 'PDP' },
  { id: 'moba',                name: 'Moba',                votes: 17228, registered: 43530,  turnout: 39.5, margin: 14056, completion: 50.8, wards: 11, leader: 'APC', runner: 'PDP' },
  { id: 'irepodun-ifelodun',   name: 'Irepodun / Ifelodun', votes: 17540, registered: 36320,  turnout: 49.2, margin: 14318, completion: 47.3, wards: 11, leader: 'APC', runner: 'PDP' },
  { id: 'ekiti-south-west',    name: 'Ekiti South West',    votes: 16435, registered: 51606,  turnout: 33.6, margin: 11843, completion: 91.1, wards: 11, leader: 'APC', runner: 'PDP' },
  { id: 'emure',               name: 'Emure',               votes: 11982, registered: 29347,  turnout: 42.2, margin: 9959,  completion: 62.7, wards: 10, leader: 'APC', runner: 'PDP' },
  { id: 'efon',                name: 'Efon',                votes: 10174, registered: 29343,  turnout: 35.1, margin: 5989,  completion: 92.4, wards: 10, leader: 'APC', runner: 'PDP' },
  { id: 'ekiti-east',          name: 'Ekiti East',          votes: 18216, registered: 38167,  turnout: 48.6, margin: 13817, completion: 28.6, wards: 11, leader: 'APC', runner: 'PDP' },
  { id: 'ilejemeje',           name: 'Ilejemeje',           votes: 7716,  registered: 14859,  turnout: 52.2, margin: 5611,  completion: 82.5, wards: 10, leader: 'APC', runner: 'PDP' },
  { id: 'ise-orun',            name: 'Ise / Orun',          votes: 6866,  registered: 22827,  turnout: 30.5, margin: 4930,  completion: 47.9, wards: 10, leader: 'APC', runner: 'PDP' },
];

const MINOR_PARTIES = ['SDP', 'LP', 'NNPP', 'APGA'] as const;
const MINOR_WEIGHTS = [0.45, 0.30, 0.18, 0.07];

// Deterministic, well-mixed per-unit weight in [75, 124]. Pure integer hash
// (no Math.random / Date) so SSR and client render identically. The mixing
// matters: nearby/offset seeds must NOT stay correlated, otherwise two splits
// derived from offset seeds (e.g. votes vs registered) would track each other
// and every ward would show the same turnout.
function weightFor(seed: number): number {
  let x = (seed * 2654435761) >>> 0;     // Knuth multiplicative hash
  x ^= x >>> 13; x = (x * 1597334677) >>> 0; x ^= x >>> 16;
  return 75 + (x % 50);                   // 75..124
}

// Split a total into `parts` deterministic integer buckets that sum exactly to total.
function splitExact(total: number, parts: number, seedBase: number): number[] {
  const weights = Array.from({ length: parts }, (_, k) => weightFor(seedBase + k));
  return distributeByWeights(total, weights);
}

// Largest-remainder apportionment: distribute `total` across the given weights
// into integers that sum EXACTLY to total (order-stable, deterministic).
function distributeByWeights(total: number, weights: number[]): number[] {
  const sumW = weights.reduce((s, w) => s + w, 0) || 1;
  const raw = weights.map(w => (total * w) / sumW);
  const out = raw.map(Math.floor);
  let remainder = total - out.reduce((s, v) => s + v, 0);
  const order = raw
    .map((r, i) => ({ frac: r - Math.floor(r), i }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let n = 0; n < remainder; n++) out[order[n].i]++;
  return out;
}

function lgaPartyResults(raw: RawLGA): EkPartyResult[] {
  // Reserve a minor-party pool that is small enough to keep the runner-up
  // (a) a clear #2 above every minor party and (b) exactly `margin` behind
  // the leader. headroom = votes - margin is what the bottom-two + runner share.
  const headroom = raw.votes - raw.margin;
  let minorTotal = Math.min(Math.round(raw.votes * 0.06), Math.floor(headroom * 0.4));
  // Pick parity so (votes - minorTotal - margin) is even → integer, exact margin.
  if ((raw.votes - minorTotal - raw.margin) % 2 !== 0) minorTotal -= 1;
  if (minorTotal < 0) minorTotal = 0;

  const runnerVotes = (raw.votes - minorTotal - raw.margin) / 2;
  const leaderVotes = runnerVotes + raw.margin; // leader - runner === margin exactly

  const minors = MINOR_WEIGHTS.map(w => Math.round(minorTotal * w));
  const diff = minorTotal - minors.reduce((s, v) => s + v, 0);
  minors[0] += diff; // exact: minors sum to minorTotal

  const results: EkPartyResult[] = [
    { code: raw.leader, votes: leaderVotes },
    { code: raw.runner, votes: runnerVotes },
    ...MINOR_PARTIES.map((code, i) => ({ code, votes: minors[i] })),
  ];
  return results;
}

function accreditedFor(votes: number, registered: number, turnout: number): number {
  const fromTurnout = Math.round((registered * turnout) / 100);
  return fromTurnout > votes ? fromTurnout : Math.round(votes * 1.02);
}

// Project a ward's tally down to `puCount` polling units that roll up EXACTLY
// to the ward totals (same largest-remainder apportionment used for wards).
// Only the SSR/first-paint fallback uses this; live data carries real PUs.
function buildPUs(
  wardId: string, wardResults: EkPartyResult[], registered: number, accredited: number,
  reported: boolean, puCount: number, seedBase: number,
): EkPU[] {
  const wVotes = sumVotes(wardResults);
  const perParty = wardResults.map(p => splitExact(p.votes, puCount, seedBase));
  const extra = splitExact(Math.max(0, accredited - wVotes), puCount, seedBase + 31);
  const accSplit = Array.from({ length: puCount }, (_, k) =>
    perParty.reduce((s, p) => s + p[k], 0) + extra[k]);
  const regWeights = accSplit.map((a, k) => a * (0.85 + ((weightFor(seedBase + 53 + k) - 75) / 49) * 0.30));
  const regSplit = distributeByWeights(registered, regWeights);

  return Array.from({ length: puCount }, (_, k) => {
    const code = String(k + 1).padStart(3, '0');
    const seed = (seedBase + k * 13) >>> 0;
    return {
      id: `${wardId}-pu${code}`,
      name: `Polling Unit ${code}`,
      code,
      results: wardResults.map((p, pi) => ({ code: p.code, votes: perParty[pi][k] })),
      registeredVoters: regSplit[k],
      accreditedVoters: accSplit[k],
      reported,
      baseViews: 20 + (seed % 200),
      baseLikes: 1 + ((seed >>> 7) % 30),
    };
  });
}

function buildWards(raw: RawLGA, lgaResults: EkPartyResult[], lgaAccredited: number): EkWard[] {
  const W = raw.wards;
  const seed = raw.id.length * 7 + raw.votes;
  const lgaVotes = sumVotes(lgaResults);

  // Per-party votes across wards (sums to each party total → ward votes roll up exactly).
  const perParty = lgaResults.map(p => splitExact(p.votes, W, seed));
  // Accredited = ward valid votes + a share of the LGA's (accredited − votes)
  // headroom. Guarantees accredited ≥ valid votes per ward AND that ward
  // accredited sums back to the LGA accredited total exactly.
  const extraSplit = splitExact(Math.max(0, lgaAccredited - lgaVotes), W, seed + 47);
  const accredited = Array.from({ length: W }, (_, k) =>
    perParty.reduce((s, p) => s + p[k], 0) + extraSplit[k]);

  // Registered is apportioned proportional to each ward's accredited count times
  // a BOUNDED ±15% variation factor. This makes ward turnout (accredited ÷
  // registered) vary realistically around the LGA rate while (a) summing exactly
  // to the LGA register and (b) keeping registered ≥ accredited everywhere
  // (the LGA register is ≥ ~1.7× the accredited pool, so no ward can invert).
  const regWeights = accredited.map((a, k) => a * (0.85 + ((weightFor(seed + 71 + k) - 75) / 49) * 0.30));
  const regSplit = distributeByWeights(raw.registered, regWeights);
  const reportedCount = Math.max(1, Math.round((W * raw.completion) / 100));

  return Array.from({ length: W }, (_, k) => {
    const results = lgaResults.map((p, pi) => ({ code: p.code, votes: perParty[pi][k] }));
    const registered = regSplit[k];
    const reported = k < reportedCount;
    const puCount = 4 + ((seed + k * 11) % 11); // 4..14 polling units (projected)
    const wardId = `${raw.id}-w${k + 1}`;
    return {
      id: wardId,
      name: WARD_NAMES[raw.id]?.[k] ?? `Ward ${k + 1}`,
      subLabel: `${puCount} polling units`,
      results,
      registeredVoters: registered,
      accreditedVoters: accredited[k],
      reported,
      pus: buildPUs(wardId, results, registered, accredited[k], reported, puCount, seed + k * 97),
      baseViews: 60 + ((seed + k * 53) % 540),
      baseLikes: 4 + ((seed + k * 17) % 70),
    };
  });
}

function buildLGA(raw: RawLGA, idx: number): EkLGA {
  const results = lgaPartyResults(raw);
  const accredited = accreditedFor(raw.votes, raw.registered, raw.turnout);
  const wards = buildWards(raw, results, accredited)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return {
    id: raw.id, name: raw.name, results, wards,
    registeredVoters: raw.registered, accreditedVoters: accredited,
    turnoutPct: raw.turnout, margin: raw.margin, completion: raw.completion,
    reported: raw.completion >= 20,
    baseViews: 1400 + ((raw.votes + idx * 311) % 5200),
    baseLikes: 80 + ((raw.votes + idx * 53) % 640),
  };
}

const LGAS = RAW_LGAS.map(buildLGA)
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

// ── State-level official totals ──────────────────────────────────────────
// Taken directly from ERAD's State Election Results page
// (https://erad.ng/ekiti26/election-results/state). These are intentionally
// DECOUPLED from the per-LGA roll-up: the state page reports the FULL state
// register and a broader collation snapshot, so registered/accredited/valid
// here are LARGER than Σ LGA. ERAD's own state vs lga-analytics pages are
// inconsistent the same way — honouring both means the state cannot equal Σ LGA.
// Party votes sum EXACTLY to the published valid-vote total (365,304). The live
// page now publishes per-party PERCENTAGES + the exact lead margin (269,341)
// rather than absolute votes, so APC/PDP are reconstructed to hit that margin
// and total while the minor-party tail keeps ERAD's earlier verified figures
// (their published shares are unchanged at this collation step).
const STATE_REGISTERED = 1_059_360;
const STATE_ACCREDITED = 375_378;
const STATE_RESULTS: EkPartyResult[] = [
  { code: 'APC', votes: 308_418 }, { code: 'PDP', votes: 39_077 },
  { code: 'ADC', votes: 12_025 }, { code: 'ADP', votes: 1_910 },
  { code: 'APGA', votes: 745 },   { code: 'APM', votes: 722 },
  { code: 'A', votes: 435 },      { code: 'NNPP', votes: 345 },
  { code: 'AAC', votes: 258 },    { code: 'LP', votes: 212 },
  { code: 'PRP', votes: 311 },    { code: 'SDP', votes: 187 },
  { code: 'ZLP', votes: 175 },    { code: 'YPP', votes: 169 },
  { code: 'NRM', votes: 144 },    { code: 'AA', votes: 104 },
  { code: 'APP', votes: 67 },
];

// Overall completion = votes-weighted average of LGA completion (PUs reported)
export const EKITI_COMPLETION = Math.round(
  LGAS.reduce((s, l) => s + l.completion * sumVotes(l.results), 0) /
  LGAS.reduce((s, l) => s + sumVotes(l.results), 0)
);

export const EKITI_STATE: EkState = {
  id: 'ekiti', name: 'Ekiti State',
  lgas: LGAS,
  results: STATE_RESULTS,
  registeredVoters: STATE_REGISTERED,
  accreditedVoters: STATE_ACCREDITED,
  completion: EKITI_COMPLETION,
  baseViews: 10,
  baseLikes: 5,
};

export function sumVotes(results: EkPartyResult[]): number {
  return results.reduce((s, r) => s + r.votes, 0);
}
export function leadingParty(results: EkPartyResult[]): EkPartyResult {
  if (results.length === 0) return { code: '', votes: 0 };
  return results.reduce((a, b) => (a.votes > b.votes ? a : b));
}
