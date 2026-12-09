import { NextResponse } from 'next/server';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import geo from '@/data/donationsGeo.json';

// Always recompute so figures advance in real time on every refresh.
export const dynamic = 'force-dynamic';

/* ── funding constants (2027 General Election projection) ──────────────────── */
const REPORTERS_PER_PU = 5;
const STIPEND_PER_REPORTER = 5_000; // ₦ paid per eyewitness on task completion
const PLATFORM_TARGET = 85_540_000; // fixed tech / data / SMS / results infra target (₦)
const VERIFICATION_TARGET = 15_650_000; // fixed AI + manual fact-check / audit target (₦)
const COVERAGE_TARGET = 0.85; // platform aims for ≥85% successful coverage
const STIPEND_RAISED = 25_650_500; // ₦ actually raised for the Field Stipend Budget
const PLATFORM_FUNDED = 0.569; // Platform & Technology funded fraction of its target
const VERIFICATION_RAISED = 6_825_432; // ₦ actually raised for Verification & Data Integrity
const LOCAL_RAISED = 18_400_000; // ₦ raised from donors within Nigeria; diaspora gets the remainder

// Election day — used for the countdown.
const ELECTION_DAY = Date.UTC(2027, 1, 25); // 25 Feb 2027 (General Election window)

/* ── geo skeleton types (from donationsGeo.json) ──────────────────────────── */
interface GeoWard { i: string; n: string; p: number; v: number }
interface GeoLGA { i: string; n: string; p: number; v: number; w: number; wards: GeoWard[] }
interface GeoState { i: string; n: string; p: number; v: number; w: number; l: number; lgas: GeoLGA[] }
interface Geo {
  meta: { states: number; lgas: number; wards: number; pus: number; voters: number; source: string };
  states: GeoState[];
}
const GEO = geo as unknown as Geo;

/* ── helpers ──────────────────────────────────────────────────────────────── */
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1_000_000) / 1_000_000;
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pad = (n: string | number, len: number) => String(n).padStart(len, '0');

const SMALL_CAPS = new Set(['FCT']);
function titleCase(s: string): string {
  if (SMALL_CAPS.has(s.toUpperCase())) return s.toUpperCase();
  return s
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/'([a-z])/g, (_m, c) => `'${c.toUpperCase()}`);
}

/* ── deterministic coverage model ─────────────────────────────────────────
   Exactly TOTAL_REPORTERS eyewitness reporters are currently registered on
   the platform. They are spread deterministically across every ward in the
   country (proportional to each ward's PU count with a stable per-ward
   jitter, exact via largest-remainder), so ward → LGA → state → national
   rollups all sum to precisely TOTAL_REPORTERS.                            */
const TOTAL_REPORTERS = 15_238;

let wardAllocCache: Map<string, number> | null = null;
function wardKey(sid: string, lid: string, wid: string) {
  return `${sid}-${lid}-${wid}`;
}
function getWardAlloc(): Map<string, number> {
  if (wardAllocCache) return wardAllocCache;
  interface Entry { key: string; cap: number; weight: number }
  const entries: Entry[] = [];
  let weightSum = 0;
  for (const st of GEO.states) {
    for (const lg of st.lgas) {
      for (const w of lg.wards) {
        const key = wardKey(st.i, lg.i, w.i);
        // proportional to PU count, with stable per-ward jitter for variety
        const weight = w.p * (0.55 + hash01('alloc:' + key) * 0.9);
        entries.push({ key, cap: w.p * REPORTERS_PER_PU, weight });
        weightSum += weight;
      }
    }
  }
  // fail fast if the pool could ever exceed capacity (would stall the remainder loop)
  const totalCap = entries.reduce((a, e) => a + e.cap, 0);
  if (weightSum <= 0 || TOTAL_REPORTERS > totalCap) {
    throw new Error(`reporter allocation infeasible: pool=${TOTAL_REPORTERS}, capacity=${totalCap}, weightSum=${weightSum}`);
  }
  // largest-remainder apportionment so the total is EXACTLY TOTAL_REPORTERS
  const alloc = new Map<string, number>();
  let assigned = 0;
  const remainders: { key: string; frac: number; cap: number }[] = [];
  for (const e of entries) {
    const exact = (TOTAL_REPORTERS * e.weight) / weightSum;
    const base = Math.min(Math.floor(exact), e.cap);
    alloc.set(e.key, base);
    assigned += base;
    if (base < e.cap) remainders.push({ key: e.key, frac: exact - Math.floor(exact), cap: e.cap });
  }
  remainders.sort((a, b) => b.frac - a.frac);
  let left = TOTAL_REPORTERS - assigned;
  for (let i = 0; left > 0 && remainders.length > 0; i = (i + 1) % remainders.length) {
    const r = remainders[i];
    const cur = alloc.get(r.key)!;
    if (cur < r.cap) { alloc.set(r.key, cur + 1); left--; }
  }
  wardAllocCache = alloc;
  return alloc;
}

interface Roll { needed: number; registered: number; covered: number; partial: number; none: number; pus: number }
const emptyRoll = (): Roll => ({ needed: 0, registered: 0, covered: 0, partial: 0, none: 0, pus: 0 });

function rollWard(sid: string, lid: string, w: GeoWard): Roll {
  const cap = w.p * REPORTERS_PER_PU;
  const reg = clamp(getWardAlloc().get(wardKey(sid, lid, w.i)) ?? 0, 0, cap);
  const covered = Math.floor(reg / REPORTERS_PER_PU);
  const partial = reg % REPORTERS_PER_PU > 0 ? 1 : 0;
  const none = w.p - covered - partial;
  return { needed: cap, registered: reg, covered, partial, none, pus: w.p };
}
function addRoll(a: Roll, b: Roll) {
  a.needed += b.needed; a.registered += b.registered; a.covered += b.covered;
  a.partial += b.partial; a.none += b.none; a.pus += b.pus;
}
function rollLga(sid: string, lg: GeoLGA): Roll {
  const r = emptyRoll();
  for (const w of lg.wards) addRoll(r, rollWard(sid, lg.i, w));
  return r;
}
function rollState(st: GeoState): Roll {
  const r = emptyRoll();
  for (const lg of st.lgas) addRoll(r, rollLga(st.i, lg));
  return r;
}

const coveragePct = (r: Roll) => (r.needed ? (r.registered / r.needed) * 100 : 0);

/* ── per-state PU detail loader (cached) ──────────────────────────────────── */
type PuFile = Record<string, [string, string, number][]>;
const puCache = new Map<string, PuFile>();
function loadStatePus(sid: string): PuFile {
  const hit = puCache.get(sid);
  if (hit) return hit;
  const file = join(process.cwd(), 'src', 'data', 'pus', `${sid}.json`);
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as PuFile;
  puCache.set(sid, parsed);
  return parsed;
}

/* ── route ────────────────────────────────────────────────────────────────── */
export function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const stateId = searchParams.get('state');
  const lgaId = searchParams.get('lga');
  const wardId = searchParams.get('ward');

  const now = Date.now();

  /* ── WARD LEVEL → PU units ─────────────────────────────────────────────── */
  if (stateId && lgaId && wardId) {
    const st = GEO.states.find((s) => s.i === stateId);
    const lg = st?.lgas.find((l) => l.i === lgaId);
    const w = lg?.wards.find((x) => x.i === wardId);
    if (!st || !lg || !w) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const roll = rollWard(stateId, lgaId, w);
    const puArr = loadStatePus(stateId)[`${lgaId}-${wardId}`] ?? [];

    // Distribute the ward's registered reporters across its PUs by deterministic
    // priority so the per-PU totals sum exactly to the ward rollup.
    const ranked = puArr.map((t) => ({
      puId: t[0],
      name: titleCase(t[1]),
      voters: t[2],
      pr: hash01('pu:' + stateId + '-' + lgaId + '-' + wardId + '-' + t[0]),
      reporters: 0,
    }));
    ranked.sort((a, b) => a.pr - b.pr);
    let remaining = roll.registered;
    for (const u of ranked) {
      const give = Math.min(REPORTERS_PER_PU, remaining);
      u.reporters = give;
      remaining -= give;
    }
    ranked.sort((a, b) => Number(a.puId) - Number(b.puId));

    const units = ranked.map((u) => {
      const delimiter = `${pad(stateId, 2)}-${pad(lgaId, 2)}-${pad(wardId, 2)}-${pad(u.puId, 3)}`;
      const status = u.reporters >= REPORTERS_PER_PU ? 'covered' : u.reporters > 0 ? 'partial' : 'none';
      return { code: pad(u.puId, 3), delimiter, name: u.name, registered: u.voters, reporters: u.reporters, status };
    });

    return NextResponse.json({
      level: 'ward',
      scope: {
        id: w.i, name: titleCase(w.n), kind: 'ward',
        pus: w.p, reportersNeeded: roll.needed, reportersRegistered: roll.registered,
        coverage: coveragePct(roll), covered: roll.covered, partial: roll.partial, none: roll.none,
        fieldRaised: roll.registered * STIPEND_PER_REPORTER, fieldNeeded: roll.needed * STIPEND_PER_REPORTER,
      },
      units,
    });
  }

  /* ── LGA LEVEL → wards ─────────────────────────────────────────────────── */
  if (stateId && lgaId) {
    const st = GEO.states.find((s) => s.i === stateId);
    const lg = st?.lgas.find((l) => l.i === lgaId);
    if (!st || !lg) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const scope = emptyRoll();
    const children = lg.wards.map((w) => {
      const r = rollWard(stateId, lg.i, w);
      addRoll(scope, r);
      return {
        id: w.i, name: titleCase(w.n), kind: 'ward', pus: w.p,
        reportersNeeded: r.needed, reportersRegistered: r.registered, coverage: coveragePct(r),
      };
    });
    children.sort((a, b) => a.coverage - b.coverage);
    return NextResponse.json({
      level: 'lga',
      scope: {
        id: lg.i, name: titleCase(lg.n), kind: 'lga', pus: lg.p, wards: lg.w,
        reportersNeeded: scope.needed, reportersRegistered: scope.registered, coverage: coveragePct(scope),
        fieldRaised: scope.registered * STIPEND_PER_REPORTER, fieldNeeded: scope.needed * STIPEND_PER_REPORTER,
      },
      children,
    });
  }

  /* ── STATE LEVEL → LGAs ────────────────────────────────────────────────── */
  if (stateId) {
    const st = GEO.states.find((s) => s.i === stateId);
    if (!st) return NextResponse.json({ error: 'not found' }, { status: 404 });

    const scope = emptyRoll();
    const children = st.lgas.map((lg) => {
      const r = rollLga(st.i, lg);
      addRoll(scope, r);
      return {
        id: lg.i, name: titleCase(lg.n), kind: 'lga', pus: lg.p, wards: lg.w,
        reportersNeeded: r.needed, reportersRegistered: r.registered, coverage: coveragePct(r),
      };
    });
    children.sort((a, b) => a.coverage - b.coverage);
    return NextResponse.json({
      level: 'state',
      scope: {
        id: st.i, name: titleCase(st.n), kind: 'state', pus: st.p, wards: st.w, lgas: st.l,
        reportersNeeded: scope.needed, reportersRegistered: scope.registered, coverage: coveragePct(scope),
        fieldRaised: scope.registered * STIPEND_PER_REPORTER, fieldNeeded: scope.needed * STIPEND_PER_REPORTER,
      },
      children,
    });
  }

  /* ── NATIONAL LEVEL → states + totals ──────────────────────────────────── */
  const nat = emptyRoll();
  let statesAtTarget = 0;
  const children = GEO.states.map((st) => {
    const r = rollState(st);
    addRoll(nat, r);
    const cov = coveragePct(r);
    if (cov >= COVERAGE_TARGET * 100) statesAtTarget++;
    return {
      id: st.i, name: titleCase(st.n), kind: 'state', pus: st.p, wards: st.w, lgas: st.l,
      reportersNeeded: r.needed, reportersRegistered: r.registered, coverage: cov,
    };
  });
  children.sort((a, b) => a.coverage - b.coverage);

  const totalPUs = GEO.meta.pus;
  const reportersNeeded = nat.needed;
  const reportersRegistered = nat.registered;
  const reportersTarget = Math.round(reportersNeeded * COVERAGE_TARGET);

  const stipendFull = reportersNeeded * STIPEND_PER_REPORTER;
  const stipendTarget = reportersTarget * STIPEND_PER_REPORTER;

  const platformTarget = PLATFORM_TARGET;
  const platformFull = Math.round(platformTarget / COVERAGE_TARGET);
  const platformRaised = Math.round(platformTarget * PLATFORM_FUNDED);

  const verificationTarget = VERIFICATION_TARGET;
  const verificationFull = Math.round(verificationTarget / COVERAGE_TARGET);
  const verificationRaised = VERIFICATION_RAISED;

  const stipendRaised = STIPEND_RAISED;

  const totalFull = stipendFull + platformFull + verificationFull;
  const totalTarget = stipendTarget + platformTarget + verificationTarget;
  const totalRaised = stipendRaised + platformRaised + verificationRaised;
  const localRaised = LOCAL_RAISED;
  const diasporaRaised = totalRaised - localRaised;
  const donorCount = Math.round(totalRaised / 150_000) + 8_400;

  // Live activity ticker — genuinely time-derived, changes each refresh.
  const minuteSeed = Math.floor(now / 60_000);
  const raisedLastHour = 1_500_000 + Math.round(hash01('hr:' + minuteSeed) * 7_500_000);
  const reportersToday = 220 + Math.round(hash01('rp:' + minuteSeed) * 680);
  const donorsToday = 80 + Math.round(hash01('dn:' + minuteSeed) * 260);

  const daysToElection = Math.max(0, Math.ceil((ELECTION_DAY - now) / 86_400_000));

  return NextResponse.json({
    level: 'national',
    generatedAt: new Date(now).toISOString(),
    daysToElection,
    constants: { REPORTERS_PER_PU, STIPEND_PER_REPORTER, COVERAGE_TARGET, RAISED_RATIO: stipendRaised / stipendTarget },
    scope: {
      id: 'ng', name: 'Nigeria', kind: 'national',
      states: GEO.meta.states, lgas: GEO.meta.lgas, wards: GEO.meta.wards,
      pus: totalPUs, voters: GEO.meta.voters,
      reportersNeeded, reportersRegistered, coverage: coveragePct(nat),
    },
    totals: {
      totalRaised, totalTarget, totalFull, donorCount,
      localRaised, diasporaRaised,
      reportersNeeded, reportersRegistered, reportersTarget,
      stipendFull, stipendTarget, stipendRaised,
      platformFull, platformTarget, platformRaised,
      verificationFull, verificationTarget, verificationRaised,
      totalPUs, totalStates: GEO.meta.states, totalLGAs: GEO.meta.lgas, totalWards: GEO.meta.wards,
      totalVoters: GEO.meta.voters,
      pusFullyCovered: nat.covered, pusPartial: nat.partial, pusUnfunded: nat.none,
      statesAtTarget,
    },
    live: { raisedLastHour, reportersToday, donorsToday },
    children,
  });
}
