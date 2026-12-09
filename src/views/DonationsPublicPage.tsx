'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Heart, HandCoins, Users, ShieldCheck, Cpu, Megaphone, MapPin,
  TrendingUp, Target, ChevronRight,
  ChevronLeft, CheckCircle2, AlertTriangle, Sparkles, Activity,
  Globe2, ArrowRight, Search, Trophy, Clock, Loader2, BarChart3, X,
  ChevronDown, Network, RefreshCw, Info,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import LiveDonationTicker from '../components/donations/LiveDonationTicker';
import DonationsCoverageMap from '../components/donations/DonationsCoverageMap';
import Footer from '../components/Footer';
import { getCommunityContributions, onCommunityChange, type CommunityContributions } from '@/data/communityLedger';
import { allocateFunding } from '@/lib/donations-funding';
import {
  KpiCard, ChartCard, Donut, Legend, fmtN,
} from '../components/ekiti/charts';

/* ── types mirroring the API ───────────────────────────────────────────────── */
interface PUUnit {
  code: string; delimiter: string; name: string; registered: number;
  reporters: number; status: 'covered' | 'partial' | 'none';
}
interface ChildNode {
  id: string; name: string; kind: 'state' | 'lga' | 'ward';
  pus: number; wards?: number; lgas?: number;
  reportersNeeded: number; reportersRegistered: number; coverage: number;
}
interface ScopeNode {
  id: string; name: string; kind: string;
  pus: number; wards?: number; lgas?: number; states?: number; voters?: number;
  reportersNeeded: number; reportersRegistered: number; coverage: number;
  covered?: number; partial?: number; none?: number;
  fieldRaised?: number; fieldNeeded?: number;
}
interface Totals {
  totalRaised: number; totalTarget: number; totalFull: number; donorCount: number;
  localRaised: number; diasporaRaised: number;
  reportersNeeded: number; reportersRegistered: number; reportersTarget: number;
  stipendFull: number; stipendTarget: number; stipendRaised: number;
  platformFull: number; platformTarget: number; platformRaised: number;
  verificationFull: number; verificationTarget: number; verificationRaised: number;
  totalPUs: number; totalStates: number; totalLGAs: number; totalWards: number; totalVoters: number;
  pusFullyCovered: number; pusPartial: number; pusUnfunded: number; statesAtTarget: number;
}
interface CoverageData {
  level: 'national';
  generatedAt: string; daysToElection: number;
  constants: { REPORTERS_PER_PU: number; STIPEND_PER_REPORTER: number; COVERAGE_TARGET: number; RAISED_RATIO: number };
  scope: ScopeNode;
  totals: Totals;
  live: { raisedLastHour: number; reportersToday: number; donorsToday: number };
  children: ChildNode[];
}
interface LevelPayload {
  level: 'national' | 'state' | 'lga' | 'ward';
  scope: ScopeNode;
  children?: ChildNode[];
  units?: PUUnit[];
}

/* ── helpers ───────────────────────────────────────────────────────────────── */
const NGN_PER_USD = 1_530; // estimated ₦/$ rate used for diaspora USD equivalent
const naira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');
const nairaShort = (n: number) => {
  if (n >= 1_000_000_000) return '₦' + (n / 1_000_000_000).toFixed(2) + 'B';
  if (n >= 1_000_000) return '₦' + (n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2) + 'M';
  if (n >= 1_000) return '₦' + (n / 1_000).toFixed(0) + 'K';
  return '₦' + n;
};
const pct = (a: number, b: number) => (b > 0 ? Math.min(100, (a / b) * 100) : 0);
/* USD equivalents of naira amounts at the same estimated rate */
const usd = (n: number) => '$' + Math.round(n / NGN_PER_USD).toLocaleString('en-US');
const usdShort = (n: number) => {
  const d = n / NGN_PER_USD;
  if (d >= 1_000_000_000) return '$' + (d / 1_000_000_000).toFixed(2) + 'B';
  if (d >= 1_000_000) return '$' + (d / 1_000_000).toFixed(d >= 10_000_000 ? 1 : 2) + 'M';
  if (d >= 1_000) return '$' + (d / 1_000).toFixed(1) + 'K';
  return '$' + Math.round(d);
};

/* ── Election countdown ─────────────────────────────────────────────────────
   The 2027 General Election is on 16 January 2027. Donations close the day
   before — the countdown runs to the end of 15 January 2027. */
const ELECTION_DAY_LABEL = '16 January 2027';
const DONATION_DEADLINE = new Date('2027-01-15T23:59:59+01:00').getTime(); // WAT (UTC+1)

function ElectionCountdown() {
  /* now stays null on the server + first client render to avoid a hydration
     mismatch; it is populated only after mount, then ticks every second. */
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = now === null ? null : Math.max(0, DONATION_DEADLINE - now);
  const closed = now !== null && DONATION_DEADLINE - now <= 0;

  const days = diff === null ? null : Math.floor(diff / 86_400_000);
  const hours = diff === null ? null : Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = diff === null ? null : Math.floor((diff % 3_600_000) / 60_000);
  const secs = diff === null ? null : Math.floor((diff % 60_000) / 1_000);

  const pad2 = (n: number | null) => (n === null ? '--' : String(n).padStart(2, '0'));
  const units: { label: string; value: string }[] = [
    { label: 'Days', value: days === null ? '--' : String(days) },
    { label: 'Hours', value: pad2(hours) },
    { label: 'Minutes', value: pad2(mins) },
    { label: 'Seconds', value: pad2(secs) },
  ];

  return (
    <section aria-label="Countdown to the 2027 General Election"
      className="relative overflow-hidden rounded-3xl border border-default card px-6 py-7 sm:px-9 sm:py-8">
      {/* ambient accents */}
      <span aria-hidden className="absolute -left-16 -top-16 w-56 h-56 rounded-full blur-3xl bg-accent/15 pointer-events-none" />
      <span aria-hidden className="absolute -right-20 -bottom-24 w-64 h-64 rounded-full blur-3xl bg-accent/10 pointer-events-none" />
      <div aria-hidden className="absolute inset-0 bg-grid opacity-[0.05]" />

      <div className="relative grid lg:grid-cols-[1fr_auto] gap-5 lg:gap-7 items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] lg:text-[11px] font-bold uppercase tracking-widest text-accent bg-glow px-3 py-1.5 lg:py-1 rounded-full">
            <Clock size={12} /> Election Countdown
          </span>
          <h2 className="font-display text-xl sm:text-2xl lg:text-3xl font-black text-primary tracking-tight mt-3 leading-tight">
            {closed ? 'Donations are now closed' : 'Time left to power the watch'}
          </h2>
          <p className="text-xs lg:text-sm text-secondary mt-2 max-w-md leading-relaxed">
            {closed ? (
              <>Thank you to every donor. The 2027 General Election is here — follow the results live.</>
            ) : (
              <>Donations close on <span className="font-bold text-primary">15 January 2027</span>, the day before Nigeria&apos;s
                General Election on <span className="font-bold text-primary">{ELECTION_DAY_LABEL}</span>. Every naira before then
                puts more trained eyewitnesses at the polls.</>
            )}
          </p>
        </div>

        {!closed && (
          <div className="grid grid-cols-4 gap-2 sm:gap-3.5 w-full lg:w-auto" role="timer" aria-live="off">
            {units.map((u) => (
              <div key={u.label}
                className="flex flex-col items-center justify-center rounded-2xl bg-accent/10 border border-accent/20 px-1 py-2 sm:px-2 sm:py-4 lg:min-w-[78px]">
                <span className="font-data font-black text-primary leading-none tabular-nums text-xl sm:text-2xl lg:text-4xl">{u.value}</span>
                <span className="text-[8px] sm:text-[9px] lg:text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5 lg:mt-2">{u.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

const PATH_META = {
  stipend: { label: 'Reporter Stipends & Field Costs', short: 'Field Stipends', icon: HandCoins, color: '#16a34a' },
  platform: { label: 'Platform & Technology', short: 'Platform & Tech', icon: Cpu, color: '#3b82f6' },
  verification: { label: 'Verification & Data Integrity', short: 'Verification', icon: ShieldCheck, color: '#8b5cf6' },
} as const;

const SUPPORTERS = [
  { name: 'Adebayo Ogundimu', note: 'Sponsored 10 reporters', amount: 50_000, tag: 'Field Stipends' },
  { name: 'Chiamaka Eze', note: 'For Imo State coverage', amount: 125_000, tag: 'Field Stipends' },
  { name: 'TechBridge NG Ltd', note: 'Backing the platform', amount: 1_500_000, tag: 'Platform & Tech' },
  { name: 'Ngozi Okonkwo', note: 'Keep it transparent', amount: 25_000, tag: 'Verification' },
  { name: 'Ibrahim Sani', note: 'Sponsored a polling unit', amount: 25_000, tag: 'Field Stipends' },
  { name: 'Civic Trust Foundation', note: 'Data integrity matters', amount: 2_000_000, tag: 'Verification' },
  { name: 'Funmilayo Adeyemi', note: 'For my home ward', amount: 100_000, tag: 'Field Stipends' },
  { name: 'Emeka Nwosu', note: 'Anonymous no more 💚', amount: 15_000, tag: 'Field Stipends' },
];

const LEADERBOARD = [
  { name: 'Civic Trust Foundation', total: 18_500_000, kind: 'Organisation' },
  { name: 'TechBridge NG Ltd', total: 12_800_000, kind: 'Organisation' },
  { name: 'Diaspora for Democracy', total: 7_650_000, kind: 'Group' },
  { name: 'Adebayo Ogundimu', total: 4_200_000, kind: 'Individual' },
  { name: 'Chiamaka Eze', total: 2_100_000, kind: 'Individual' },
];

const AGO = ['just now', '2 min ago', '7 min ago', '14 min ago', '23 min ago', '38 min ago', '51 min ago', '1 hr ago'];

const covColor = (c: number) => (c >= 99.5 ? '#16a34a' : c < 60 ? '#f43f5e' : '#f59e0b');

/* ── status pill ───────────────────────────────────────────────────────────── */
function StatusChip({ coverage }: { coverage: number }) {
  const covered = coverage >= 99.5;
  const needs = coverage < 60;
  const color = covColor(coverage);
  const label = covered ? 'Fully covered' : needs ? 'Needs support' : 'Partial';
  const Icon = covered ? CheckCircle2 : needs ? AlertTriangle : Activity;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: `${color}1a`, color }}>
      <Icon size={11} /> {label}
    </span>
  );
}

/* ── target vs actual comparison bar ───────────────────────────────────────── */
function VersusBar({ actual, target, color, unit, targetLabel }: {
  actual: number; target: number; color: string; unit: '₦' | 'reporters'; targetLabel?: string;
}) {
  const p = pct(actual, target);
  const fmt = unit === '₦' ? naira : (n: number) => fmtN(n) + ' reporters';
  const gap = Math.max(0, target - actual);
  return (
    <div>
      <div className="flex items-end justify-between gap-2 mb-2">
        <div>
          <p className="font-display text-2xl font-black text-primary leading-none font-data">{fmt(actual)}</p>
          {unit === '₦' && <p className="text-[10px] text-muted font-data mt-1">≈ {usd(actual)} raised of {usdShort(target)}</p>}
          <p className="text-[11px] text-muted mt-1">raised of <span className="font-semibold text-secondary">{fmt(target)}</span> {targetLabel ?? 'target'}</p>
        </div>
        <span className="font-data text-lg font-black" style={{ color }}>{p.toFixed(1)}%</span>
      </div>
      <div className="h-3 rounded-full overflow-hidden bg-dim relative">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p}%`, background: color }} />
      </div>
      <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted font-data">
        <span>{unit === '₦' ? `${naira(gap)} (≈ ${usdShort(gap)})` : fmtN(gap)} {unit === '₦' ? 'still needed' : 'reporters still needed'}</span>
        <span className="flex items-center gap-1" style={{ color }}><Activity size={10} /> live</span>
      </div>
    </div>
  );
}


/* ── coverage explorer (async drill-down) ──────────────────────────────────── */
function CoverageExplorer({ national, startState, embedded }: { national: CoverageData; startState?: ChildNode; embedded?: boolean }) {
  // breadcrumb beyond Nigeria: [state] -> [state, lga] -> [state, lga, ward]
  const [crumbs, setCrumbs] = useState<{ id: string; name: string; kind: string }[]>(
    startState ? [{ id: startState.id, name: startState.name, kind: startState.kind }] : []
  );
  const [payload, setPayload] = useState<LevelPayload>(
    startState
      ? { level: 'state', scope: { ...startState }, children: undefined }
      : { level: 'national', scope: national.scope, children: national.children }
  );
  const [loading, setLoading] = useState(!!startState);
  const [needsOnly, setNeedsOnly] = useState(false);
  const [q, setQ] = useState('');

  const stipend = national.constants.STIPEND_PER_REPORTER;

  useEffect(() => {
    if (crumbs.length === 0) {
      setPayload({ level: 'national', scope: national.scope, children: national.children });
      return;
    }
    const params = new URLSearchParams();
    params.set('state', crumbs[0].id);
    if (crumbs[1]) params.set('lga', crumbs[1].id);
    if (crumbs[2]) params.set('ward', crumbs[2].id);
    let cancelled = false;
    setLoading(true);
    fetch('/api/donations-coverage?' + params.toString(), { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('failed'); return r.json(); })
      .then((d: LevelPayload) => { if (!cancelled) setPayload(d); })
      .catch(() => { /* keep previous */ })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [crumbs, national]);

  const drill = useCallback((node: ChildNode) => {
    setQ(''); setNeedsOnly(false);
    setCrumbs(c => [...c, { id: node.id, name: node.name, kind: node.kind }]);
  }, []);
  const goTo = useCallback((idx: number) => {
    setQ(''); setNeedsOnly(false);
    setCrumbs(c => c.slice(0, idx + 1));
  }, []);

  const rows = useMemo(() => {
    let r = [...(payload.children ?? [])];
    if (q) r = r.filter(n => n.name.toLowerCase().includes(q.toLowerCase()));
    if (needsOnly) r = r.filter(n => n.coverage < 60);
    return r.sort((a, b) => a.coverage - b.coverage);
  }, [payload.children, q, needsOnly]);

  const childKindLabel = payload.level === 'national' ? 'State' : payload.level === 'state' ? 'LGA' : 'Ward';
  const isWard = payload.level === 'ward';

  return (
    <div className={embedded ? '' : 'card p-5'}>
      {/* header + breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 min-w-0">
          {!embedded && <Globe2 size={15} className="text-accent shrink-0" />}
          <div className="min-w-0">
            {!embedded && <h3 className="font-display text-base font-bold text-primary leading-tight">Funding & Coverage Explorer</h3>}
            <div className="flex items-center gap-1 text-[11px] text-muted mt-0.5 flex-wrap">
              <button onClick={() => goTo(-1)} className="hover:text-accent font-medium">Nigeria</button>
              {crumbs.map((c, i) => (
                <span key={c.id + i} className="inline-flex items-center gap-1">
                  <ChevronRight size={11} />
                  {i === crumbs.length - 1
                    ? <span className="text-secondary font-semibold">{c.name}</span>
                    : <button onClick={() => goTo(i)} className="hover:text-accent font-medium">{c.name}</button>}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isWard && (
            <>
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder={`Find ${childKindLabel}`}
                  className="pl-7 pr-2 py-1.5 rounded-lg bg-surface border border-default text-xs text-primary w-32 focus:border-accent outline-none" />
              </div>
              <button onClick={() => setNeedsOnly(v => !v)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border transition-all ${needsOnly ? 'border-rose-500 text-rose-500 bg-rose-500/5' : 'border-default text-muted hover:text-primary'}`}>
                Needs support
              </button>
            </>
          )}
          {crumbs.length > 0 && (
            <button onClick={() => goTo(crumbs.length - 2)}
              className="text-xs font-semibold text-accent inline-flex items-center gap-1 hover:gap-1.5 transition-all">
              <ChevronLeft size={14} /> Back
            </button>
          )}
        </div>
      </div>

      {/* scope summary banner (when drilled in) */}
      {crumbs.length > 0 && (
        <div className="rounded-2xl bg-dim p-3.5 mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-muted font-bold">{payload.scope.kind}</p>
            <p className="font-display text-base font-bold text-primary truncate">{payload.scope.name}</p>
          </div>
          <div className="flex-1 min-w-[160px]">
            <div className="flex items-center justify-between text-[10px] text-muted font-data mb-1">
              <span>{fmtN(payload.scope.reportersRegistered)}/{fmtN(payload.scope.reportersNeeded)} reporters</span>
              <span className="font-bold" style={{ color: covColor(payload.scope.coverage) }}>{payload.scope.coverage.toFixed(0)}%</span>
            </div>
            <div className="h-2 rounded-full overflow-hidden bg-surface">
              <div className="h-full rounded-full transition-all duration-700"
                style={{ width: `${payload.scope.coverage}%`, background: covColor(payload.scope.coverage) }} />
            </div>
          </div>
          <div className="text-right">
            <p className="font-data text-sm font-black text-accent">{nairaShort((payload.scope.reportersNeeded - payload.scope.reportersRegistered) * stipend)} <span className="text-[10px] text-muted font-bold">≈ {usdShort((payload.scope.reportersNeeded - payload.scope.reportersRegistered) * stipend)}</span></p>
            <p className="text-[9px] text-muted">stipends to full coverage</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="py-12 flex items-center justify-center text-muted"><Loader2 size={22} className="animate-spin" /></div>
      )}

      {/* child grid (states / LGAs / wards) */}
      {!loading && !isWard && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map(n => (
            <button key={n.id} onClick={() => drill(n)}
              className="text-left rounded-2xl border border-default p-4 hover:border-accent/40 hover:bg-glow/40 transition-all group">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-display text-sm font-bold text-primary truncate group-hover:text-accent transition-colors">{n.name}</span>
                <StatusChip coverage={n.coverage} />
              </div>
              <div className="h-2 rounded-full overflow-hidden bg-dim mb-2">
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${n.coverage}%`, background: covColor(n.coverage) }} />
              </div>
              <div className="flex items-center justify-between text-[10px] text-muted font-data">
                <span>{fmtN(n.reportersRegistered)}/{fmtN(n.reportersNeeded)} reporters</span>
                <span className="font-bold text-secondary">{n.coverage.toFixed(0)}%</span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-muted mt-1.5 pt-1.5 border-t border-default">
                <span>
                  {n.kind === 'state' && `${fmtN(n.lgas ?? 0)} LGAs · ${fmtN(n.pus)} PUs`}
                  {n.kind === 'lga' && `${fmtN(n.wards ?? 0)} wards · ${fmtN(n.pus)} PUs`}
                  {n.kind === 'ward' && `${fmtN(n.pus)} polling units`}
                </span>
                <span className="font-semibold text-accent inline-flex items-center gap-0.5">
                  {n.kind === 'ward' ? 'PUs' : 'Open'} <ChevronRight size={10} />
                </span>
              </div>
              {n.reportersNeeded - n.reportersRegistered > 0 && (
                <p className="text-[10px] text-muted font-data mt-1">
                  Needs <span className="font-bold text-secondary">{nairaShort((n.reportersNeeded - n.reportersRegistered) * stipend)}</span> ≈ {usdShort((n.reportersNeeded - n.reportersRegistered) * stipend)} in stipends
                </p>
              )}
            </button>
          ))}
          {rows.length === 0 && <p className="text-sm text-muted py-6 text-center col-span-full">No areas match your filter.</p>}
        </div>
      )}

      {/* PU level */}
      {!loading && isWard && payload.units && (
        <div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { label: 'Fully covered', val: payload.units.filter(u => u.status === 'covered').length, color: '#16a34a' },
              { label: 'Partial', val: payload.units.filter(u => u.status === 'partial').length, color: '#f59e0b' },
              { label: 'Needs reporters', val: payload.units.filter(u => u.status === 'none').length, color: '#f43f5e' },
            ].map(s => (
              <div key={s.label} className="rounded-xl bg-dim p-2.5 text-center">
                <p className="font-data text-lg font-black" style={{ color: s.color }}>{s.val}</p>
                <p className="text-[9px] text-muted font-semibold uppercase tracking-wide">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {payload.units.map(u => {
              const color = u.status === 'covered' ? '#16a34a' : u.status === 'partial' ? '#f59e0b' : '#f43f5e';
              return (
                <div key={u.delimiter} className="flex items-center gap-3 rounded-xl border border-default p-2.5">
                  <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 font-data text-[11px] font-bold"
                    style={{ background: `${color}1a`, color }}>{u.code}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-primary truncate leading-tight">{u.name}</p>
                    <p className="text-[10px] text-muted font-data">PU {u.delimiter} · {fmtN(u.registered)} voters</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-0.5 justify-end mb-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className="w-1.5 h-3.5 rounded-sm" style={{ background: i < u.reporters ? color : 'var(--border-dim)' }} />
                      ))}
                    </div>
                    <p className="text-[9px] font-bold font-data" style={{ color }}>{u.reporters}/5 reporters</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 rounded-xl bg-glow p-3 flex items-center gap-2">
            <HandCoins size={15} className="text-accent shrink-0" />
            <p className="text-[11px] text-secondary">
              This ward needs <span className="font-bold text-primary">{fmtN(payload.scope.reportersNeeded - payload.scope.reportersRegistered)}</span> more reporters —
              about <span className="font-bold text-accent">{naira((payload.scope.reportersNeeded - payload.scope.reportersRegistered) * stipend)}</span> (≈ {usdShort((payload.scope.reportersNeeded - payload.scope.reportersRegistered) * stipend)}) in stipends.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── live activity feed ────────────────────────────────────────────────────── */
function ActivityFeed() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <ChartCard icon={Activity} title="Live Supporter Feed" subtitle="Real-time gifts from across Nigeria">
      <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
        {SUPPORTERS.map((s, i) => {
          const meta = s.tag === 'Platform & Tech' ? PATH_META.platform : s.tag === 'Verification' ? PATH_META.verification : PATH_META.stipend;
          return (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-default p-2.5 hover:bg-glow/40 transition-colors">
              <span className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white"
                style={{ background: meta.color }}><Heart size={15} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold text-primary truncate">Anonymous donor</p>
                <p className="text-[10px] text-muted truncate">{s.tag}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-data text-[12px] font-bold text-accent">{naira(s.amount)} <span className="text-[9px] text-muted font-bold">≈ {usdShort(s.amount)}</span></p>
                <p className="text-[9px] text-muted">{mounted ? AGO[i % AGO.length] : '—'}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}

/* ── state funding & coverage modal (drill-down explorer) ──────────────────── */
function StateExplorerModal({ national, state, onClose }: { national: CoverageData; state: ChildNode; onClose: () => void }) {
  // close on Escape + lock background scroll while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      {/* panel */}
      <div role="dialog" aria-modal="true" aria-label={`Funding and coverage for ${state.name}`}
        className="relative w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">
        {/* header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-surface">
              <Globe2 size={17} className="text-accent" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight flex items-center gap-2 flex-wrap">
                {state.name}
                <StatusChip coverage={state.coverage} />
              </h3>
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">Drill into LGAs, wards &amp; polling units — coverage and stipend funding</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition-colors shrink-0">
            <X size={18} />
          </button>
        </div>
        {/* body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <CoverageExplorer national={national} startState={state} embedded />
        </div>
      </div>
    </div>
  );
}

/* ── state-by-state comparison (compact panel: dropdown → stats → modal) ───── */
function StateComparisonChart({ national }: { national: CoverageData }) {
  const stipend = national.constants.STIPEND_PER_REPORTER;
  const funding = useMemo(() => allocateFunding(national.children, Math.floor(national.totals.stipendRaised / stipend)),
    [national.children, national.totals.stipendRaised, stipend]);
  const COV = '#0d9488';
  const FUND = '#16a34a';

  const [open, setOpen] = useState(true);
  const states = useMemo(
    () => [...national.children].sort((a, b) => a.name.localeCompare(b.name)),
    [national.children],
  );
  const [stateId, setStateId] = useState<string>(states[0]?.id ?? '');
  const [detail, setDetail] = useState<LevelPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [explore, setExplore] = useState(false);

  const selState = useMemo(() => states.find(s => s.id === stateId) ?? null, [states, stateId]);

  /* Per-state LGA detail whenever the dropdown changes. */
  useEffect(() => {
    if (!stateId) return;
    const ctrl = new AbortController();
    setLoading(true); setError(false); setDetail(null);
    fetch(`/api/donations-coverage?state=${encodeURIComponent(stateId)}`, { cache: 'no-store', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error('failed'); return r.json(); })
      .then((d: LevelPayload) => { setDetail(d); setLoading(false); })
      .catch(err => { if ((err as Error).name !== 'AbortError') { setError(true); setLoading(false); } });
    return () => ctrl.abort();
  }, [stateId, reloadKey]);

  const stats = useMemo(() => {
    if (!selState) return null;
    const raised = (funding.get(selState.id) ?? 0) * stipend;
    const target = selState.reportersNeeded * stipend;
    return {
      raised,
      pays: Math.floor(raised / stipend),
      raisedPct: (raised / Math.max(1, target)) * 100,
      gap: Math.max(0, selState.reportersNeeded - selState.reportersRegistered),
    };
  }, [selState, stipend, funding]);

  /* LGAs with the weakest reporter coverage in the selected state. Only trust
     detail that actually belongs to the current selection — selState updates
     synchronously on dropdown change while detail arrives async, so a payload
     for the previous state must never be rendered under the new heading. */
  const detailIsCurrent = detail?.scope?.id === stateId;
  const weakestLgas = useMemo(() => {
    if (!detailIsCurrent || !detail?.children) return [];
    return [...detail.children].sort((a, b) => a.coverage - b.coverage).slice(0, 4);
  }, [detail, detailIsCurrent]);

  return (
    <>
      <div className="card p-4 sm:p-5">
        {/* Header — title + state dropdown */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-glow grid place-items-center shrink-0"><BarChart3 size={18} className="text-accent" /></span>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-bold text-primary leading-tight">State-by-State: Coverage vs Reporters Funded</h3>
              <p className="text-xs text-muted mt-0.5 leading-snug">
                Pick a state to see modelled coverage and estimated funding, then drill into its LGAs, wards &amp; polling units — all 36 states + FCT.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <select value={stateId} onChange={e => setStateId(e.target.value)} aria-label="Select a state to view"
                className="text-xs py-2 pr-8 pl-3 rounded-lg bg-surface border border-default text-primary appearance-none cursor-pointer font-semibold focus:border-accent outline-none">
                {states.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            </div>
            <button onClick={() => setOpen(o => !o)} aria-expanded={open}
              className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline">
              {open ? 'Hide' : 'Show'} <ChevronRight size={13} className={`transition-transform ${open ? 'rotate-90' : ''}`} />
            </button>
          </div>
        </div>

        {open && selState && stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {/* identity + stats */}
              <div className="rounded-xl border border-dim p-4 bg-glow">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted">State</p>
                  <StatusChip coverage={selState.coverage} />
                </div>
                <p className="font-display text-lg font-black text-primary mb-3">{selState.name}</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'LGAs', value: fmtN(selState.lgas ?? 0) },
                    { label: 'Polling Units', value: fmtN(selState.pus) },
                    { label: 'Reporters Needed', value: fmtN(selState.reportersNeeded) },
                    { label: 'Reporters On Field', value: fmtN(selState.reportersRegistered) },
                  ].map(s => (
                    <div key={s.label}>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
                      <p className="text-sm font-black text-primary font-data mt-0.5">{s.value}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* coverage vs stipends raised */}
              <div className="rounded-xl border border-dim p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Coverage vs Funding</p>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-data mb-1">
                      <span className="text-muted">Reporter coverage</span>
                      <span className="font-bold" style={{ color: COV }}>{selState.coverage.toFixed(0)}%</span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden bg-dim">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, selState.coverage)}%`, background: COV }} />
                    </div>
                    <p className="text-[10px] text-muted font-data mt-1">{fmtN(selState.reportersRegistered)}/{fmtN(selState.reportersNeeded)} reporters on the ground</p>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-data mb-1">
                      <span className="text-muted">Estimated stipends allocated (of state target)</span>
                      <span className="font-bold" style={{ color: FUND }}>{stats.raisedPct.toFixed(2)}%</span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden bg-dim">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, stats.raisedPct)}%`, background: FUND }} />
                    </div>
                    <p className="text-[10px] text-muted font-data mt-1">
                      {nairaShort(stats.raised)} ≈ {usdShort(stats.raised)} · pays <span className="font-bold" style={{ color: FUND }}>{fmtN(stats.pays)}</span> of {fmtN(selState.reportersRegistered)} reporters
                    </p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-dim">
                  <p className="font-data text-sm font-black text-accent">{nairaShort(stats.gap * stipend)} <span className="text-[10px] text-muted font-bold">≈ {usdShort(stats.gap * stipend)}</span></p>
                  <p className="text-[10px] text-muted">in stipends to reach full coverage ({fmtN(stats.gap)} reporters)</p>
                </div>
              </div>

              {/* weakest-coverage LGAs */}
              <div className="rounded-xl border border-dim p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">LGAs Needing Support Most</p>
                {(loading || (!error && !detailIsCurrent)) && (
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-2.5 w-2/3 rounded bg-dim mb-1.5" />
                        <div className="h-2 w-full rounded-full bg-dim" />
                      </div>
                    ))}
                  </div>
                )}
                {!loading && error && (
                  <div className="text-center py-4">
                    <p className="text-xs text-muted mb-3">Couldn&apos;t load LGA figures.</p>
                    <button onClick={() => setReloadKey(k => k + 1)} className="text-xs font-bold text-accent inline-flex items-center gap-1.5 hover:underline">
                      <RefreshCw size={12} /> Try again
                    </button>
                  </div>
                )}
                {!loading && !error && detailIsCurrent && (
                  <div className="space-y-3">
                    {weakestLgas.map(l => (
                      <div key={l.id} className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: `${covColor(l.coverage)}1a` }}>
                          <MapPin size={16} style={{ color: covColor(l.coverage) }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-semibold text-secondary truncate">{l.name}</span>
                            <span className="font-display text-sm font-black font-data shrink-0" style={{ color: covColor(l.coverage) }}>{l.coverage.toFixed(0)}%</span>
                          </div>
                          <div className="h-2 rounded-full overflow-hidden bg-dim">
                            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, l.coverage)}%`, background: covColor(l.coverage) }} />
                          </div>
                        </div>
                      </div>
                    ))}
                    {weakestLgas.length === 0 && <p className="text-xs text-muted">No LGA data available.</p>}
                  </div>
                )}
              </div>
            </div>

            {/* drill-down trigger */}
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-dim bg-glow p-4">
              <div className="flex items-start gap-2.5">
                <Network size={16} className="text-accent shrink-0 mt-0.5" />
                <p className="text-xs text-muted leading-relaxed">
                  Go deeper into <span className="font-bold text-primary">{selState.name}</span> — explore modelled coverage and funding for each of its{' '}
                  <span className="font-bold text-primary">{fmtN(selState.lgas ?? 0)}</span> LGAs, drill down to wards and individual polling units.
                </p>
              </div>
              <button type="button" onClick={() => setExplore(true)}
                className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                <Network size={14} /> Explore LGAs &amp; Wards
              </button>
            </div>
            <p className="flex items-center gap-1.5 text-[10px] text-muted mt-2.5">
              <Info size={11} className="shrink-0" /> Coverage is modelled. Estimated stipend allocations share the national budget proportionally across registered reporters, using the same whole-stipend totals as the map below; they are not confirmed payments to a location.
            </p>
          </>
        )}
      </div>

      {explore && selState && <StateExplorerModal national={national} state={selState} onClose={() => setExplore(false)} />}
    </>
  );
}

/* ── main page ─────────────────────────────────────────────────────────────── */
export default function DonationsPublicPage() {
  const [data, setData] = useState<CoverageData | null>(null);
  const [error, setError] = useState(false);

  // Real subscriber/eyewitness activity from this browser, layered on top of the
  // baseline projection so donations + onboardings reflect live on this page.
  const [community, setCommunity] = useState<CommunityContributions>({ donatedTotal: 0, contributions: 0, reportersOnboarded: 0 });

  const load = useCallback(() => {
    fetch('/api/donations-coverage', { cache: 'no-store' })
      .then(r => { if (!r.ok) throw new Error('failed'); return r.json(); })
      .then((d: CoverageData) => setData(d))
      .catch(() => setError(true));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const sync = () => setCommunity(getCommunityContributions());
    sync();
    return onCommunityChange(sync);
  }, []);

  const t = useMemo(() => {
    const base = data?.totals;
    if (!base) return undefined;
    return {
      ...base,
      totalRaised: base.totalRaised + community.donatedTotal,
      localRaised: base.localRaised + community.donatedTotal,
      reportersRegistered: base.reportersRegistered + community.reportersOnboarded,
      donorCount: base.donorCount + community.contributions,
    };
  }, [data, community]);

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-default">
        <div className="absolute inset-0 bg-grid opacity-[0.07]" />
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl bg-accent/15 pointer-events-none" />
        <div className="section-wrapper relative py-12 sm:py-16">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-accent bg-glow px-3 py-1 rounded-full mb-4">
                <Heart size={12} /> Fund the 2027 General Election
              </span>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-primary leading-[1.05] tracking-tight">
                Power the people <br /> watching the vote.
              </h1>
              <p className="text-sm sm:text-base text-secondary mt-4 max-w-md leading-relaxed">
                Every ₦5,000 puts one trained eyewitness reporter at a polling unit. We need 5 at each of Nigeria&apos;s{' '}
                <span className="font-bold text-primary">{t ? fmtN(t.totalPUs) : '176,846'}</span> polling units across 36 states + FCT — track exactly where your money goes, down to the PU.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href="/donate" className="btn-primary text-sm gap-2"><Heart size={15} /> Donate now</a>
                <a href="#explore" className="btn-secondary text-sm gap-2"><MapPin size={15} /> See coverage</a>
              </div>

              {/* live ticker */}
              {data && (
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-secondary bg-surface border border-default rounded-full px-3 py-1.5">
                    <TrendingUp size={12} className="text-accent" /> {naira(data.live.raisedLastHour)} (≈ {usdShort(data.live.raisedLastHour)}) in the last hour
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-secondary bg-surface border border-default rounded-full px-3 py-1.5">
                    <Users size={12} className="text-accent" /> {data.live.reportersToday} reporters joined today
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-secondary bg-surface border border-default rounded-full px-3 py-1.5">
                    <Clock size={12} className="text-accent" /> {data.daysToElection} days to election
                  </span>
                </div>
              )}
            </div>

            {/* total raised card */}
            <div className="card p-6 sm:p-7 relative overflow-hidden">
              <span aria-hidden className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-[0.08] bg-accent" />
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted">Total raised so far</p>
              {t ? (
                <>
                  <p className="font-display text-4xl sm:text-5xl font-black text-primary mt-2 leading-none font-data">{naira(t.totalRaised)}</p>
                  <p className="text-xs font-bold text-muted font-data mt-1.5">≈ {usd(t.totalRaised)}</p>
                  <div className="mt-3 h-2.5 rounded-full overflow-hidden bg-dim">
                    <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${pct(t.totalRaised, t.totalTarget)}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] mt-1.5">
                    <span className="text-muted">{pct(t.totalRaised, t.totalTarget).toFixed(1)}% of {nairaShort(t.totalTarget)} (≈ {usdShort(t.totalTarget)}) goal (85% coverage)</span>
                    <span className="font-bold text-accent">{fmtN(t.donorCount)} donors</span>
                  </div>
                  <p className="text-[10px] text-muted mt-1">Full 100% coverage requires <span className="font-semibold text-secondary">{nairaShort(t.totalFull)} (≈ {usdShort(t.totalFull)})</span></p>
                  <div className="grid grid-cols-3 gap-2 mt-5">
                    {[
                      { label: 'Reporter Stipends', val: nairaShort(t.stipendRaised), sub: `≈ ${usdShort(t.stipendRaised)} raised` },
                      { label: 'Platform', val: nairaShort(t.platformRaised), sub: `≈ ${usdShort(t.platformRaised)} raised` },
                      { label: 'Verification', val: nairaShort(t.verificationRaised), sub: `≈ ${usdShort(t.verificationRaised)} raised` },
                    ].map(s => (
                      <div key={s.label} className="rounded-xl bg-dim p-2.5 text-center">
                        <p className="font-data text-base font-black text-primary leading-none">{s.val}</p>
                        <p className="text-[9px] text-muted mt-1 leading-tight">{s.sub}</p>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-muted mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="py-10 flex items-center justify-center text-muted">
                  {error ? <span className="text-sm">Unable to load figures.</span> : <Loader2 size={22} className="animate-spin" />}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* live donations ticker — pinned to the bottom of the hero */}
        <LiveDonationTicker />
      </section>

      <main className="section-wrapper py-10 sm:py-14 space-y-12 flex-1 w-full">
        {/* ── ELECTION COUNTDOWN ────────────────────────────────────────── */}
        <ElectionCountdown />

        {/* ── NATIONAL SNAPSHOT STRIP ───────────────────────────────────── */}
        {t && (
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Polling units', val: fmtN(t.totalPUs), sub: '36 states + FCT' },
              { label: 'Registered voters', val: fmtN(t.totalVoters), sub: `${fmtN(t.totalWards)} wards` },
              { label: 'Reporters needed', val: fmtN(t.reportersNeeded), sub: '5 per polling unit' },
              { label: 'Total budget', val: nairaShort(t.totalFull), sub: `≈ ${usdShort(t.totalFull)} · 100% coverage` },
            ].map(s => (
              <div key={s.label} className="card p-4">
                <p className="font-data text-xl font-black text-primary leading-none">{s.val}</p>
                <p className="text-[11px] text-secondary mt-1 font-semibold">{s.label}</p>
                <p className="text-[10px] text-muted">{s.sub}</p>
              </div>
            ))}
          </section>
        )}

        {/* ── TARGET vs ACTUAL CHARTS ───────────────────────────────────── */}
        {t && (
          <section className="grid lg:grid-cols-3 gap-4">
            <ChartCard icon={HandCoins} title="Field Stipend Budget" subtitle="Reporter stipends — raised vs 85% target">
              <VersusBar actual={t.stipendRaised} target={t.stipendTarget} color={PATH_META.stipend.color} unit="₦" />
            </ChartCard>
            <ChartCard icon={Users} title="Eyewitness Reporters" subtitle="Registered vs 85% coverage target">
              <VersusBar actual={t.reportersRegistered} target={t.reportersTarget} color="#0d9488" unit="reporters" targetLabel="target (85%)" />
            </ChartCard>
            <ChartCard icon={ShieldCheck} title="Platform + Verification" subtitle="Technology & data-integrity budget vs 85% target">
              <VersusBar
                actual={t.platformRaised + t.verificationRaised}
                target={t.platformTarget + t.verificationTarget}
                color={PATH_META.verification.color} unit="₦" />
            </ChartCard>
          </section>
        )}

        {/* ── ALLOCATION DONUT + KPIs ───────────────────────────────────── */}
        {t && (
          <section className="grid lg:grid-cols-3 gap-4">
            <ChartCard icon={Target} title="Donation Allocation" subtitle="How the total raised is split" className="lg:col-span-1">
              <div className="flex flex-col items-center gap-4">
                <Donut
                  size={172} thickness={24}
                  centerLabel={nairaShort(t.totalRaised)} centerSub="Total raised"
                  segments={[
                    { value: t.stipendRaised, color: PATH_META.stipend.color },
                    { value: t.platformRaised, color: PATH_META.platform.color },
                    { value: t.verificationRaised, color: PATH_META.verification.color },
                  ]}
                />
                <Legend items={[
                  { label: 'Field Stipends', color: PATH_META.stipend.color },
                  { label: 'Platform & Tech', color: PATH_META.platform.color },
                  { label: 'Verification', color: PATH_META.verification.color },
                ]} />
              </div>
            </ChartCard>

            <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
              <KpiCard icon={HandCoins} label="Stipends raised" value={<>{nairaShort(t.stipendRaised)} <span className="text-[13px] font-bold text-muted">≈ {usdShort(t.stipendRaised)}</span></>} tint={PATH_META.stipend.color} progress={pct(t.stipendRaised, t.stipendTarget)} sub={`${pct(t.stipendRaised, t.stipendTarget).toFixed(0)}% of 85% stipend target`} />
              <KpiCard icon={Users} label="Reporters on field" value={fmtN(t.reportersRegistered)} tint="#0d9488" progress={pct(t.reportersRegistered, t.reportersTarget)} sub={`${pct(t.reportersRegistered, t.reportersNeeded).toFixed(0)}% of all ${fmtN(t.totalPUs)} PUs`} />
              <KpiCard icon={CheckCircle2} label="Funds can pay" value={fmtN(Math.floor(t.stipendRaised / (data?.constants.STIPEND_PER_REPORTER ?? 5000)))} tint="#16a34a" progress={pct(Math.floor(t.stipendRaised / (data?.constants.STIPEND_PER_REPORTER ?? 5000)), t.reportersRegistered)} sub={`of ${fmtN(t.reportersRegistered)} registered reporters`} />
              <KpiCard icon={AlertTriangle} label="To reach 85% target" value={fmtN(Math.max(0, t.reportersTarget - t.reportersRegistered))} tint="#f43f5e" progress={pct(t.reportersRegistered, t.reportersTarget)} sub={`${naira(Math.max(0, t.reportersTarget - t.reportersRegistered) * 5000)} (≈ ${usdShort(Math.max(0, t.reportersTarget - t.reportersRegistered) * 5000)}) in stipends`} />
              <KpiCard icon={MapPin} label="Local donations" value={<>{nairaShort(t.localRaised)} <span className="text-[13px] font-bold text-muted">≈ {usdShort(t.localRaised)}</span></>} tint="#0d9488" progress={pct(t.localRaised, t.totalRaised)} sub={`${pct(t.localRaised, t.totalRaised).toFixed(0)}% of ${nairaShort(t.totalRaised)} raised — donors within Nigeria`} />
              <KpiCard icon={Globe2} label="Diaspora donations" value={<>{nairaShort(t.diasporaRaised)} <span className="text-[13px] font-bold text-muted">≈ {usd(t.diasporaRaised)}</span></>} tint="#8b5cf6" progress={pct(t.diasporaRaised, t.totalRaised)} sub={`${pct(t.diasporaRaised, t.totalRaised).toFixed(0)}% of ${nairaShort(t.totalRaised)} raised — Nigerians abroad`} />
            </div>
          </section>
        )}

        {/* ── STATE-BY-STATE COMPARISON + DRILL-DOWN EXPLORER ───────────── */}
        <section id="explore" className="scroll-mt-20">
          {data && data.children.length > 0 ? (
            <>
              <StateComparisonChart national={data} />
              <DonationsCoverageMap />
            </>
          ) : (
            <div className="card p-10 flex items-center justify-center text-muted">
              {error ? 'Unable to load coverage map.' : <Loader2 size={22} className="animate-spin" />}
            </div>
          )}
        </section>

        {/* ── DONATE CTA + FEED + LEADERBOARD ───────────────────────────── */}
        <section className="grid lg:grid-cols-3 gap-4">
          <div id="donate" className="scroll-mt-20 relative overflow-hidden rounded-3xl border border-default card p-8 flex flex-col items-center justify-center text-center">
            <div className="absolute inset-0 bg-grid opacity-[0.06]" />
            <div className="absolute -bottom-16 -left-10 w-56 h-56 rounded-full blur-3xl bg-accent/15 pointer-events-none" />
            <div className="relative">
              <Megaphone size={28} className="text-accent mx-auto mb-3" />
              <h2 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight">Be the reason a vote is counted.</h2>
              <p className="text-sm text-secondary mt-2 max-w-lg mx-auto">Sponsor a reporter, a polling unit, or a whole ward. 100% transparent, tracked in real time, every step audited.</p>
              <a href="/donate" className="btn-primary text-sm gap-2 mt-6 inline-flex"><Heart size={15} /> Donate now <ArrowRight size={15} /></a>
            </div>
          </div>
          <ActivityFeed />
          <ChartCard icon={Trophy} title="Top Supporters" subtitle="Our most generous citizens & partners">
            <div className="space-y-2.5">
              {LEADERBOARD.map((l, i) => (
                <div key={l.name} className="flex items-center gap-3 rounded-xl border border-default p-3">
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-data text-xs font-black"
                    style={{ background: i === 0 ? '#f59e0b22' : 'var(--border-dim)', color: i === 0 ? '#f59e0b' : 'var(--text-3)' }}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-primary truncate">Anonymous donor</p>
                    <p className="text-[10px] text-muted">{l.kind}</p>
                  </div>
                  <p className="font-data text-[13px] font-bold text-accent shrink-0">{nairaShort(l.total)} <span className="text-[10px] text-muted">≈ {usdShort(l.total)}</span></p>
                </div>
              ))}
            </div>
          </ChartCard>
        </section>

      </main>

      <Footer />
    </div>
  );
}
