'use client';

import { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter, redirect } from 'next/navigation';
import {
  Search, ChevronDown, ChevronLeft, ChevronRight, X, Trophy, Users, Building2,
  MapPin, CheckCircle2, AlertCircle,
  Calendar, Clock, Activity, Landmark, ArrowRight,
  Crown, Gavel, Vote, RefreshCw, FileText, BarChart3, ShieldCheck,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useOsunStandings } from './OsunResultsPage';
import { OSUN_CANDIDATES, OSUN_META } from '@/data/osunRace';
import OsunLgaProjections from '@/components/results/OsunLgaProjections';
import LegislativeConstituencyBrowser from '@/components/results/LegislativeConstituencyBrowser';
import {
  PARTIES, PRESIDENTIAL_CANDIDATES, PRESIDENTIAL_TOTAL_VOTES,
  SENATE_2023, HOUSE_2023, STATE_ASSEMBLY_2023,
  STATE_ASSEMBLY_BY_STATE, STATE_ASSEMBLY_STATES, assemblySlug, stateFromAssemblySlug,
  STATE_PRESIDENTIAL_RESULTS, STATE_GUBERNATORIAL_RESULTS,
  GEOPOLITICAL_ZONES, GUBERNATORIAL_STATES_WON,
  ONGOING_ELECTIONS, UPCOMING_ELECTIONS,
  type StateResult, type LegislativeResult,
  type OngoingElection, type UpcomingElection,
  type ElectionType, type ElectionTimelineStep,
} from '../data/electionData';
import { EKITI_META, sumVotes, type EkState } from '../data/ekitiResults';
import { useEkitiLive } from '../components/ekiti/EkitiLiveProvider';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fmt = (n: number) => n.toLocaleString('en-NG');
const fmtM = (n: number) => (n / 1_000_000).toFixed(2) + 'M';
const pct = (v: number, t: number) => ((v / t) * 100).toFixed(1) + '%';

// ─── Ekiti 2026 head-to-head (top 2 candidates) ──────────────────────────────
// Candidate identities are fixed; the vote figures are derived from the live
// EkState (static dataset on first paint, then erad.ng live data after mount).
const EKITI_CANDIDATES = [
  { code: 'APC', name: 'Biodun Oyebanji', photo: '/candidates/oyebanji-apc.jpg' },
  { code: 'PDP', name: 'Oluwole Oluyede', photo: '/candidates/oluyede-pdp.jpg' },
];

function deriveEkitiSummary(state: EkState) {
  const totalValid = sumVotes(state.results);
  const ekVotes = (code: string) => state.results.find(r => r.code === code)?.votes ?? 0;
  const leaders = EKITI_CANDIDATES.map(c => ({
    ...c,
    votes: ekVotes(c.code),
    color: PARTIES[c.code]?.color ?? '#64748b',
    party: PARTIES[c.code]?.name ?? c.code,
    share: totalValid > 0 ? (ekVotes(c.code) / totalValid) * 100 : 0,
  })).sort((a, b) => b.votes - a.votes);
  const diff = Math.abs((leaders[0]?.votes ?? 0) - (leaders[1]?.votes ?? 0));
  const turnout = state.registeredVoters > 0
    ? (state.accreditedVoters / state.registeredVoters) * 100 : 0;
  return { leaders, totalValid, diff, turnout, completion: state.completion };
}

function partyColor(id: string) {
  return PARTIES[id]?.color ?? '#94a3b8';
}

function ClientDate({ format }: { format: (d: Date) => string }) {
  const [d, setD] = useState<Date | null>(null);
  useEffect(() => { setD(new Date()); }, []);
  return <>{d ? format(d) : ''}</>;
}

function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function formatDateLong(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-NG', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// Size → Tailwind class map (avoids dynamic inline width/height)
const LOGO_SIZE: Record<number, string> = {
  28: 'w-7 h-7 text-[8px]',
  32: 'w-8 h-8 text-[9px]',
  36: 'w-9 h-9 text-[10px]',
  40: 'w-10 h-10 text-[11px]',
  48: 'w-12 h-12 text-[13px]',
};
const logoSizeClass = (n: number) => LOGO_SIZE[n] ?? LOGO_SIZE[32];

// Party logo — shows the INEC-registered logo image, falls back to coloured acronym badge.
// Uses CSS custom property --pc so no CSS property names appear in JSX style={}.
function PartyLogo({ id, size = 32, className = '' }: { id: string; size?: number; className?: string }) {
  const party = PARTIES[id];
  const [failed, setFailed] = useState(false);

  if (!party?.logo || failed) {
    return (
      <div className={`p-${id} party-logo-badge shrink-0 ${logoSizeClass(size)} ${className}`}>
        {id}
      </div>
    );
  }
  return (
    <img
      src={party.logo}
      alt={`${id} logo`}
      onError={() => setFailed(true)}
      className={`p-${id} party-logo-img shrink-0 ${logoSizeClass(size)} ${className}`}
    />
  );
}

// ─── Parliament Arc ────────────────────────────────────────────────────────────

interface ArcDot { x: number; y: number; color: string; }

function buildArcDots(dist: { party: string; seats: number }[], dotR: number, cx: number, cy: number): ArcDot[] {
  const spacing = dotR * 2 + 2;
  const rows: { r: number; count: number }[] = [];
  let rVal = 55;
  let remaining = dist.reduce((s, d) => s + d.seats, 0);
  while (remaining > 0) {
    const cap = Math.floor((Math.PI * rVal) / spacing) + 1;
    const count = Math.min(cap, remaining);
    rows.push({ r: rVal, count });
    remaining -= count;
    rVal += 12;
  }
  const allColors = dist.flatMap(d => Array(d.seats).fill(partyColor(d.party)));
  let idx = 0;
  const dots: ArcDot[] = [];
  rows.forEach(({ r, count }) => {
    for (let i = 0; i < count; i++) {
      const angle = count === 1 ? Math.PI / 2 : (i / (count - 1)) * Math.PI;
      dots.push({
        x: Math.round((cx - r * Math.cos(angle)) * 100) / 100,
        y: Math.round((cy - r * Math.sin(angle)) * 100) / 100,
        color: allColors[idx++] ?? '#ccc',
      });
    }
  });
  return dots;
}

function ParliamentArc({ data }: { data: LegislativeResult }) {
  const cx = 220;
  const cy = 185;
  const dotR = data.totalSeats > 200 ? 3 : 4;
  const dots = useMemo(() => buildArcDots(data.seatsDistribution, dotR, cx, cy), [data]);
  const maxR = 55 + (Math.max(...data.seatsDistribution.map((_, i) => i)) + 1) * 12 + 20;
  const svgH = Math.min(cy, maxR + 10);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 440 ${svgH}`}
        className="w-full max-w-lg"
        aria-label="Parliament seat distribution"
        role="img"
      >
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={dotR} fill={d.color} opacity={0.92} />
        ))}
        <text x={cx} y={cy + 6} textAnchor="middle"
              fontFamily="DM Mono, monospace" fontSize={28} fontWeight={700} fill="var(--text)">
          {data.totalSeats}
        </text>
        <text x={cx} y={cy + 24} textAnchor="middle"
              fontFamily="Poppins, sans-serif" fontSize={11} fill="var(--text-3)">
          Seats
        </text>
        <line x1={cx - 10} y1={cy - 2} x2={cx + 10} y2={cy - 2} stroke="var(--border)" strokeWidth={1} />
      </svg>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2 px-4">
        {data.seatsDistribution.map((d, i) => (
          <div key={d.party} className="flex items-center gap-1.5 text-xs">
            <div className={`p-${d.party} pc-bg w-3 h-3 rounded-full flex-shrink-0`} />
            <span className={`p-${d.party} pc-text font-semibold`}>{d.seats}</span>
            <span className="text-muted">{i === 0 && d.seats >= data.majority ? 'Majority - ' : ''}{d.seats} {PARTIES[d.party]?.name ?? d.party}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── State Detail Panel ────────────────────────────────────────────────────────

function StatePanel({ state, onClose }: { state: StateResult; onClose: () => void }) {
  const entries = Object.entries(state.results).sort((a, b) => b[1] - a[1]);
  const total = Object.values(state.results).reduce((s, v) => s + v, 0);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <aside className="fixed right-0 top-0 h-full w-full max-w-sm z-50 bg-surface border-l border-default
                        flex flex-col shadow-2xl animate-slide-in-right overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-default sticky top-0 bg-surface z-10">
          <div>
            <div className="text-xs text-muted font-medium uppercase tracking-widest mb-0.5">
              {state.zone === 'NW' ? 'North West' : state.zone === 'NE' ? 'North East' :
               state.zone === 'NC' ? 'North Central' : state.zone === 'SW' ? 'South West' :
               state.zone === 'SE' ? 'South East' : 'South South'}
            </div>
            <h2 className="font-display text-xl font-bold text-primary">{state.state} State</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close panel"
                  className="w-8 h-8 rounded-full flex items-center justify-center nav-icon-btn">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* Winner badge */}
          <div className={`p-${state.winner} party-winner-box rounded-2xl p-4 flex items-center gap-3`}>
            <PartyLogo id={state.winner} size={40} />
            <div>
              <div className="text-xs text-muted mb-0.5">Winning Party</div>
              <div className="font-bold text-sm text-primary">{PARTIES[state.winner]?.name ?? state.winner}</div>
              <div className="text-xs text-muted">
                {fmt(state.results[state.winner] ?? 0)} votes
                · {pct(state.results[state.winner] ?? 0, total)}
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Total Votes', value: fmt(total) },
              { label: 'LGAs Reported', value: `${state.lgas.reported}/${state.lgas.total}` },
            ].map(s => (
              <div key={s.label} className="card p-3 rounded-xl">
                <div className="text-[10px] text-muted uppercase tracking-widest mb-1">{s.label}</div>
                <div className="font-data text-lg font-semibold text-primary">{s.value}</div>
              </div>
            ))}
          </div>

          {/* Party results */}
          <div>
            <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-3">Party Results</div>
            <div className="flex flex-col gap-3">
              {entries.map(([party, votes], i) => (
                <div key={party}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      {i === 0 && <Trophy size={11} className="text-amber-500" />}
                      <span className={`p-${party} pc-text text-xs font-bold`}>{party}</span>
                      <span className="text-xs text-muted">{PARTIES[party]?.name ?? party}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-data text-xs font-semibold text-primary">{fmt(votes)}</span>
                      <span className="text-[10px] text-muted w-10 text-right">{pct(votes, total)}</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-dim overflow-hidden">
                    <div className={`p-${party} pc-bg h-full rounded-full transition-all duration-700`}
                         style={{ width: pct(votes, total) }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

// ─── State Chip ────────────────────────────────────────────────────────────────

function StateChip({ state, onClick }: { state: StateResult; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${state.state}: ${state.winner} wins`}
      className={`p-${state.winner} pc-bg group relative px-2.5 py-1 rounded-lg text-xs font-semibold text-white transition-all duration-200 hover:scale-105 hover:shadow-lg hover:z-10`}
    >
      {state.state === 'Cross River' ? 'Cross R.' :
       state.state === 'Akwa Ibom' ? 'Akwa Ib.' : state.state}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-md text-[10px]
                      font-medium text-white bg-gray-900 opacity-0 group-hover:opacity-100 pointer-events-none
                      whitespace-nowrap z-20 transition-opacity duration-150 shadow-lg">
        {state.state} · {state.winner}
      </div>
    </button>
  );
}

// ─── Zone Grid ────────────────────────────────────────────────────────────────

function ZoneGrid({ results, onStateClick }: {
  results: StateResult[];
  onStateClick: (s: StateResult) => void;
}) {
  const byState = useMemo(() => new Map(results.map(r => [r.state, r])), [results]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {GEOPOLITICAL_ZONES.map(zone => (
        <div key={zone.id} className="card rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-default flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{zone.id}</span>
              <span className="text-xs font-semibold text-secondary ml-2">{zone.name}</span>
            </div>
            <div className="flex gap-1">
              {Array.from(new Set(zone.states.map(s => byState.get(s)?.winner).filter(Boolean))).map(p => (
                <div key={p} className={`p-${p} pc-bg w-2.5 h-2.5 rounded-full`} />
              ))}
            </div>
          </div>
          <div className="p-3 flex flex-wrap gap-1.5">
            {zone.states.map(s => {
              const r = byState.get(s);
              return r ? <StateChip key={s} state={r} onClick={() => onStateClick(r)} /> :
                <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-semibold text-muted bg-dim">{s}</span>;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Presidential View ─────────────────────────────────────────────────────────

// ─── 2023 Presidential — top-4 final results card ────────────────────────────
const PRES_2023_META = {
  dateLabel: 'Saturday, 25 February 2023',
  registered: 93469008,
  accredited: 25286616,
};

const PRES_TOP4 = PRESIDENTIAL_CANDIDATES.slice(0, 4).map(c => ({
  ...c,
  photo:
    c.party === 'APC'  ? '/candidates/tinubu.png' :
    c.party === 'PDP'  ? '/candidates/atiku.png' :
    c.party === 'LP'   ? '/candidates/obi.png' :
                         '/candidates/kwankwaso.png',
  color:
    c.party === 'APC'  ? '#4169E1' :
    c.party === 'PDP'  ? '#8B0000' :
    c.party === 'LP'   ? '#228B22' :
                         '#DC143C',
}));

function PresidentialTop4() {
  const leaders = [...PRES_TOP4].sort((a, b) => b.votes - a.votes);
  const winner = leaders[0];
  const diff = leaders[0].votes - leaders[1].votes;
  const othersPct = Math.max(0, 100 - leaders.reduce((s, c) => s + c.pct, 0));
  return (
    <div className="rounded-2xl overflow-hidden border border-dim bg-card shadow-sm">

      {/* header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3"
        style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 60%, #022c22 100%)' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-6 rounded overflow-hidden w-8 shadow shrink-0">
            <span className="flex-1" style={{ background: '#008751' }} /><span className="flex-1 bg-white" /><span className="flex-1" style={{ background: '#008751' }} />
          </span>
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-black text-white leading-tight truncate">2023 Presidential Election — Final Results</div>
            <div className="text-[11px] sm:text-xs text-emerald-100/70 truncate">{PRES_2023_META.dateLabel}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-300/40">
            <CheckCircle2 size={12} className="text-emerald-100" />
            <span className="text-[11px] font-bold text-emerald-50">DECLARED</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-emerald-50 whitespace-nowrap">
            Collation complete
          </span>
        </div>
      </div>

      {/* top-4 candidate photos */}
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {leaders.map((c, i) => {
          const leading = i === 0;
          return (
            <div key={c.party} className={`relative ${i < leaders.length - 1 ? 'lg:border-r border-white/10' : ''} ${i % 2 === 0 ? 'border-r lg:border-r' : ''} border-white/10`}>
              <div className="relative h-64 sm:h-72 lg:h-80 overflow-hidden bg-slate-100">
                <img src={c.photo} alt={`${c.name} (${c.party})`} className="w-full h-full object-cover object-top" />
                {/* party-colour gradient wash */}
                <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${c.color} 0%, ${c.color}CC 26%, ${c.color}33 52%, transparent 78%)` }} />
                {/* rank / winner badge */}
                {leading ? (
                  <span className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-1 rounded-md bg-amber-400 text-amber-950 text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                    <Trophy size={11} /> Winner
                  </span>
                ) : (
                  <span className="absolute top-2.5 left-2.5 flex items-center px-2 py-1 rounded-md bg-black/45 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                    {i + 1}{i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} Place
                  </span>
                )}
                {/* bottom info */}
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white">
                  {leading && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 mb-2 rounded-md bg-emerald-500 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                      <CheckCircle2 size={12} /> Declared Winner
                    </span>
                  )}
                  <div className="font-data text-3xl sm:text-4xl font-black leading-none drop-shadow">
                    {c.pct.toFixed(1)}<span className="text-xl sm:text-2xl">%</span>
                  </div>
                  <div className="font-bold text-sm sm:text-base mt-1.5 leading-tight drop-shadow">{c.name}</div>
                  <div className="text-[11px] sm:text-sm font-semibold text-white/90 mt-0.5">{c.party} · {fmt(c.votes)} votes</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* lead / vote-share bar */}
      <div className="px-4 sm:px-5 py-3.5 border-t border-dim">
        <div className="flex items-center justify-between text-[11px] sm:text-xs mb-2">
          <span className="font-bold" style={{ color: leaders[0].color }}>{leaders[0].party} {leaders[0].pct.toFixed(1)}%</span>
          <span className="font-semibold text-muted">Lead: <span className="text-primary font-bold">{fmt(diff)}</span> votes</span>
          <span className="font-bold" style={{ color: leaders[1].color }}>{leaders[1].party} {leaders[1].pct.toFixed(1)}%</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden flex bg-dim">
          {leaders.map(c => (
            <div key={c.party} className="h-full" style={{ width: `${c.pct}%`, background: c.color }} />
          ))}
          {othersPct > 0 && <div className="h-full bg-dim" style={{ width: `${othersPct}%` }} />}
        </div>
      </div>

      {/* stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-dim border-t border-dim">
        {[
          { label: 'Valid Votes', value: fmt(PRESIDENTIAL_TOTAL_VOTES) },
          { label: 'Turnout', value: `${((PRES_2023_META.accredited / PRES_2023_META.registered) * 100).toFixed(1)}%` },
          { label: 'Accredited', value: fmt(PRES_2023_META.accredited) },
          { label: 'Registered', value: fmt(PRES_2023_META.registered) },
        ].map(st => (
          <div key={st.label} className="bg-card px-3 sm:px-4 py-3">
            <div className="text-[10px] uppercase tracking-widest text-muted">{st.label}</div>
            <div className="font-data text-base sm:text-xl font-black text-primary mt-0.5">{st.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PresidentialView({ onStateClick }: { onStateClick: (s: StateResult) => void }) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<'state' | 'votes' | 'party'>('state');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    let list = [...STATE_PRESIDENTIAL_RESULTS];
    if (search) list = list.filter(s => s.state.toLowerCase().includes(search.toLowerCase()));
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'state') cmp = a.state.localeCompare(b.state);
      else if (sortKey === 'votes') cmp = a.totalVotes - b.totalVotes;
      else if (sortKey === 'party') cmp = a.winner.localeCompare(b.winner);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [search, sortKey, sortDir]);

  const toggle = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-3">2023 Presidential — Declared</div>
        <PresidentialTop4 />
      </div>

      {/* Summary bar */}
      <div className="card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-xs text-muted uppercase tracking-widest mb-0.5">2023 Presidential Election</div>
            <div className="text-lg font-bold text-primary">National Vote Share</div>
          </div>
          <div className="text-right">
            <div className="font-data text-sm font-bold text-primary">{fmtM(PRESIDENTIAL_TOTAL_VOTES)}</div>
            <div className="text-[10px] text-muted">Total valid votes</div>
          </div>
        </div>
        {/* Stacked bar */}
        <div className="h-4 rounded-full overflow-hidden flex">
          {PRESIDENTIAL_CANDIDATES.map(c => (
            <div key={c.party} className={`p-${c.party} pc-bg h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full`}
                 style={{ width: `${c.pct}%` }}
                 title={`${c.party}: ${c.pct}%`} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
          {PRESIDENTIAL_CANDIDATES.map(c => (
            <div key={c.party} className="flex items-center gap-1.5">
              <div className={`p-${c.party} pc-bg w-2.5 h-2.5 rounded-full`} />
              <span className="text-xs font-semibold text-primary">{c.party}</span>
              <span className="font-data text-xs text-muted">{c.pct}%</span>
            </div>
          ))}
        </div>
      </div>

      <IrevDrillDownCard kind="pres" />

      {/* Zone grid */}
      <div>
        <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-3">Results by Geopolitical Zone</div>
        <ZoneGrid results={STATE_PRESIDENTIAL_RESULTS} onStateClick={onStateClick} />
      </div>

    </div>
  );
}

// ─── Legislative View (Senate / House) ────────────────────────────────────────

function LegislativeView({ data, title }: { data: LegislativeResult; title: string }) {
  const majority = data.seatsDistribution[0];
  const majorityPct = ((majority.seats / data.totalSeats) * 100).toFixed(1);
  const hasMajority = majority.seats >= data.majority;

  return (
    <div className="flex flex-col gap-8">
      <div className="grid md:grid-cols-2 gap-6 items-start">
        {/* Left: metadata + arc */}
        <div className="card rounded-2xl p-6 flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[
              { label: 'Length of term', value: data.lengthOfTerm },
              { label: 'Voting system', value: data.votingSystem },
              { label: 'Last election', value: data.lastElection },
              { label: 'Next election', value: data.nextElection },
            ].map(m => (
              <div key={m.label}>
                <div className="text-[10px] text-muted uppercase tracking-widest mb-0.5">{m.label}</div>
                <div className="text-xs font-semibold text-primary">{m.value}</div>
              </div>
            ))}
          </div>
          <ParliamentArc data={data} />
        </div>

        {/* Right: seat breakdown */}
        <div className="flex flex-col gap-4">
          <div className="card rounded-2xl p-5">
            <div className="text-xs text-muted uppercase tracking-widest mb-1">{title} — {hasMajority ? 'Majority' : 'Leading'}</div>
            <div className="flex items-end gap-2 mb-3">
              <span className="font-data text-3xl font-bold text-primary">{majority.seats}</span>
              <span className="text-sm text-muted mb-1">of {data.totalSeats} seats ({majorityPct}%)</span>
            </div>
            <div className={`p-${majority.party} pc-text text-xs font-semibold mb-1`}>
              {PARTIES[majority.party]?.name} · {majority.party}
            </div>
            <div className="h-2 rounded-full bg-dim overflow-hidden">
              <div className={`p-${majority.party} pc-bg h-full rounded-full`} style={{ width: `${majorityPct}%` }} />
            </div>
            <div className="text-[10px] text-muted mt-1.5">Majority threshold: {data.majority} seats</div>
          </div>

          <div className="card rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-default text-[10px] font-bold uppercase tracking-widest text-muted">
              Full Seat Distribution
            </div>
            <div className="divide-y divide-[var(--border-dim)]">
              {data.seatsDistribution.map((d, i) => (
                <div key={d.party} className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-glow ${i === 0 ? 'bg-glow/50' : ''}`}>
                  <PartyLogo id={d.party} size={32} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-primary truncate">{PARTIES[d.party]?.name ?? d.party}</span>
                      <span className="font-data text-sm font-bold text-primary ml-2 shrink-0">{d.seats}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-dim overflow-hidden">
                      <div className={`p-${d.party} pc-bg h-full rounded-full transition-all duration-700`}
                           style={{ width: `${(d.seats / data.totalSeats * 100).toFixed(1)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Info panels */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <Building2 size={18} className="text-accent mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-bold text-primary mb-2">The Nigerian {title === '2023 Senate' ? 'Senate' : 'Assembly'}</div>
              <p className="text-xs text-secondary leading-relaxed">
                {title.includes('Senate')
                  ? 'All the senators in Nigeria are 109 in number. Each of the 36 Nigerian states has three senatorial districts, and each one has to elect its own representative into the Senate. There is only one member of the Senate to represent the Federal Capital Territory.'
                  : 'The Constitution of the Federal Republic of Nigeria assumes a National Assembly for the federation which consist of a Senate and a House of Representatives. The senate consist of three senate members from each Nigerian state and one senate member from the Federal Capital Territory, Abuja. There must be three hundred and sixty members in total, representing constituencies for the Federal House of Representatives.'}
              </p>
            </div>
          </div>
        </div>
        <div className="card rounded-2xl p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="text-amber-500 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-bold text-primary mb-2">Notice</div>
              <p className="text-xs text-secondary leading-relaxed">
                Each dot represents a {title.includes('Senate') ? 'district' : 'constituency'}.
                Hover on any of the dots to view more information about the {title.includes('Senate') ? 'district' : 'constituency'},
                i.e the winning party, number and percentage of votes, etc. Please note: each dot does not
                visually represent the location of each {title.includes('Senate') ? 'district' : 'constituency'};
                the dots have been placed randomly and conspicuously on the map of each state for ease of use.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── State Assembly Hub (state picker) ──────────────────────────────────────────

function zoneOfState(state: string): { id: string; name: string } {
  const z = GEOPOLITICAL_ZONES.find(zn => zn.states.includes(state));
  return z ? { id: z.id, name: z.name } : { id: '', name: '' };
}

function StateAssemblyHub() {
  const [search, setSearch] = useState('');
  const [selState, setSelState] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Keep the viewport at the top of the section when drilling in/out
  useEffect(() => {
    if (wrapRef.current) {
      const top = wrapRef.current.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
    }
  }, [selState]);

  const national = STATE_ASSEMBLY_2023;

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return STATE_ASSEMBLY_STATES.filter(s => s.toLowerCase().includes(q));
  }, [search]);

  if (selState) {
    return (
      <div ref={wrapRef}>
        <StateAssemblyDetail
          stateName={selState}
          onSelectState={setSelState}
          onBack={() => setSelState(null)}
        />
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="flex flex-col gap-8">
      {/* National summary */}
      <div className="card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-xs text-muted uppercase tracking-widest mb-0.5">2023 State Houses of Assembly</div>
            <div className="text-lg font-bold text-primary">National Seat Distribution</div>
          </div>
          <div className="text-right">
            <div className="font-data text-sm font-bold text-primary">{national.totalSeats} seats</div>
            <div className="text-[10px] text-muted">36 State Assemblies</div>
          </div>
        </div>
        <div className="h-4 rounded-full overflow-hidden flex">
          {national.seatsDistribution.map(d => (
            <div key={d.party} className={`p-${d.party} pc-bg h-full first:rounded-l-full last:rounded-r-full`}
                 style={{ width: `${(d.seats / national.totalSeats) * 100}%` }}
                 title={`${d.party}: ${d.seats} seats`} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3">
          {national.seatsDistribution.map((d, i) => (
            <div key={d.party} className="flex items-center gap-1.5">
              <div className={`p-${d.party} pc-bg w-2.5 h-2.5 rounded-full`} />
              <span className="text-xs font-semibold text-primary">{d.party}</span>
              <span className="font-data text-xs text-muted">{d.seats}{i === 0 && d.seats >= national.majority ? ' · majority' : ''}</span>
            </div>
          ))}
        </div>
      </div>

      {/* State picker */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <div className="text-xs text-muted uppercase tracking-widest font-semibold">Select a State</div>
            <div className="text-sm text-secondary">Open any state to view its House of Assembly result</div>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search state…"
              className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-surface border border-default
                         text-primary placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
        </div>

        {matches.length === 0 ? (
          <div className="card rounded-2xl p-8 text-center text-sm text-muted">No state matches “{search}”.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {GEOPOLITICAL_ZONES.map(zone => {
              const zoneStates = zone.states.filter(s => matches.includes(s));
              if (zoneStates.length === 0) return null;
              return (
                <div key={zone.id} className="card rounded-2xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-default">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{zone.id}</span>
                    <span className="text-xs font-semibold text-secondary ml-2">{zone.name}</span>
                  </div>
                  <div className="p-3 flex flex-col gap-2">
                    {zoneStates.map(s => {
                      const r = STATE_ASSEMBLY_BY_STATE[s];
                      const top = r.seatsDistribution[0];
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSelState(s)}
                          className="group flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl
                                     bg-dim hover:bg-glow transition-colors text-left w-full"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <PartyLogo id={top.party} size={28} />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-primary truncate">{s}</div>
                              <div className="text-[10px] text-muted">{r.totalSeats} seats · {top.party} lead</div>
                            </div>
                          </div>
                          <ChevronRight size={15} className="text-muted group-hover:text-accent transition-colors shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── INEC IReV drill-down CTA (Presidential + Gubernatorial tabs) ─────────────
function IrevDrillDownCard({ kind }: { kind: 'pres' | 'gov' }) {
  const label = kind === 'pres' ? '2023 Presidential' : '2023 Governorship';
  return (
    <Link href={`/results/inec-2023?tab=${kind}`}
      className="group block rounded-2xl overflow-hidden border border-dim bg-card shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4"
        style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 60%, #022c22 100%)' }}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 border border-white/15 shrink-0">
            <FileText size={18} className="text-emerald-200" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-black text-white leading-tight">
              {label} — Polling Unit Drill-Down
            </div>
            <div className="text-[11px] sm:text-xs text-emerald-100/70 truncate">
              INEC IReV · State → LGA → Ward → Polling Unit · EC8A result sheets
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500/25 border border-emerald-300/40 text-[11px] font-bold text-emerald-50 whitespace-nowrap shrink-0">
          Explore <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </Link>
  );
}

// ─── 2023 Presidential Ekiti full collation card ────────────────────────────
function EkitiPres2023Card({ state = 'Ekiti', slug = 'pres-2023-ekiti' }: { state?: string; slug?: string }) {
  return (
    <Link href={`/results/${slug}`}
      className="group block rounded-2xl overflow-hidden border border-dim bg-card shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4"
        style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 60%, #022c22 100%)' }}>
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 border border-white/15 shrink-0">
            <BarChart3 size={18} className="text-emerald-200" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-black text-white leading-tight">
              2023 Presidential — {state} State Full Collation
            </div>
            <div className="text-[11px] sm:text-xs text-emerald-100/70 truncate">
              Every EC8A sheet read &amp; collated · State → LGA → Ward → Polling Unit
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-500/25 border border-emerald-300/40 text-[11px] font-bold text-emerald-50 whitespace-nowrap shrink-0">
          Explore <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </span>
      </div>
    </Link>
  );
}

// ─── Gubernatorial View ─────────────────────────────────────────────────────────

// ─── Osun 2026 head-to-head card — final results, declared winner ────────────
// Mirrors the Ekiti head-to-head card. INEC declared the candidate with the
// most votes the winner of the 2026 Osun governorship (16 Aug 2026), so the
// top-ranked candidate carries "Winner" / "Declared Winner" badges.
function OsunHeadToHead() {
  const live = useOsunStandings();
  // Keep the declared final-results treatment on the first client render while
  // the collated totals load. The old three-candidate campaign banner must not
  // reappear now that INEC has declared the statewide result.
  if (!live) {
    return (
      <div className="rounded-2xl overflow-hidden border border-dim bg-card shadow-sm">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3"
          style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 60%, #022c22 100%)' }}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-6 rounded overflow-hidden w-8 shadow shrink-0">
              <span className="flex-1" style={{ background: '#008751' }} /><span className="flex-1 bg-white" /><span className="flex-1" style={{ background: '#008751' }} />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm sm:text-base font-black text-white leading-tight truncate">Osun 2026 Governorship — Final Results</div>
              <div className="text-[11px] sm:text-xs text-emerald-100/70 truncate">Winner declared by INEC · Sunday, 16 August 2026</div>
            </div>
          </div>
          <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-300/40 shrink-0">
            <CheckCircle2 size={12} className="text-emerald-100" />
            <span className="text-[11px] font-bold text-emerald-50">DECLARED</span>
          </span>
        </div>
        <div className="px-4 sm:px-5 py-5 text-sm text-muted">
          Loading final collated figures…
        </div>
      </div>
    );
  }

  const ranked = [...OSUN_CANDIDATES]
    .map(c => ({ ...c, votes: live.totals[c.party] ?? 0 }))
    .sort((a, b) => b.votes - a.votes);
  const leaders = ranked.slice(0, 2).map(c => ({
    ...c,
    share: live.totalValid > 0 ? (c.votes / live.totalValid) * 100 : 0,
  }));
  const diff = leaders[0].votes - leaders[1].votes;
  const pctReported = Math.round((live.reported / OSUN_META.totalPUs) * 100);

  return (
    <div className="rounded-2xl overflow-hidden border border-dim bg-card shadow-sm">
      {/* header strip */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3"
        style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 60%, #022c22 100%)' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-6 rounded overflow-hidden w-8 shadow shrink-0">
            <span className="flex-1" style={{ background: '#008751' }} /><span className="flex-1 bg-white" /><span className="flex-1" style={{ background: '#008751' }} />
          </span>
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-black text-white leading-tight truncate">Osun 2026 Governorship — Final Results</div>
            <div className="text-[11px] sm:text-xs text-emerald-100/70 truncate">{OSUN_META.dateLabel} · Winner declared by INEC</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-300/40">
            <CheckCircle2 size={12} className="text-emerald-100" />
            <span className="text-[11px] font-bold text-emerald-50">DECLARED</span>
          </span>
          <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-emerald-50 whitespace-nowrap">
            {pctReported}% PUs reported
          </span>
        </div>
      </div>

      {/* head-to-head candidate photos */}
      <div className="grid grid-cols-2">
        {leaders.map((c, i) => {
          const leading = i === 0;
          return (
            <div key={c.party} className={`relative ${i === 0 ? 'border-r border-white/10' : ''}`}>
              <div className="relative h-60 sm:h-72 lg:h-80 overflow-hidden"
                style={{ background: `linear-gradient(180deg, #04170d 0%, ${c.color}40 100%)` }}>
                {/* transparent-cutout portraits: contain-fit anchored to the bottom so the face is never cropped */}
                <img src={c.photo} alt={`${c.name} (${c.party})`} className="w-full h-full object-contain object-bottom" />
                {/* party-colour gradient wash */}
                <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${c.color} 0%, ${c.color}CC 26%, ${c.color}33 52%, transparent 78%)` }} />
                {/* winner badge */}
                {leading && (
                  <span className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-1 rounded-md bg-amber-400 text-amber-950 text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                    <Trophy size={11} /> Winner
                  </span>
                )}
                {/* bottom info */}
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white">
                  {leading && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 mb-2 rounded-md bg-emerald-500 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                      <CheckCircle2 size={12} /> Declared Winner
                    </span>
                  )}
                  <div className="font-data text-3xl sm:text-5xl font-black leading-none drop-shadow">
                    {c.share.toFixed(1)}<span className="text-xl sm:text-3xl">%</span>
                  </div>
                  <div className="font-bold text-sm sm:text-lg mt-1.5 leading-tight drop-shadow">{c.name}</div>
                  <div className="text-[11px] sm:text-sm font-semibold text-white/90 mt-0.5">{c.party} · {fmt(c.votes)} votes</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* lead / head-to-head bar */}
      <div className="px-4 sm:px-5 py-3.5 border-t border-dim">
        <div className="flex items-center justify-between text-[11px] sm:text-xs mb-2">
          <span className="font-bold" style={{ color: leaders[0].color }}>{leaders[0].party} {leaders[0].share.toFixed(1)}%</span>
          <span className="font-semibold text-muted">Lead: <span className="text-primary font-bold">{fmt(diff)}</span> votes</span>
          <span className="font-bold" style={{ color: leaders[1].color }}>{leaders[1].party} {leaders[1].share.toFixed(1)}%</span>
        </div>
        <div className="h-2.5 rounded-full overflow-hidden flex bg-dim">
          <div className="h-full" style={{ width: `${leaders[0].share}%`, background: leaders[0].color }} />
          <div className="h-full" style={{ width: `${leaders[1].share}%`, background: leaders[1].color }} />
        </div>
      </div>

      {/* stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-dim border-t border-dim">
        {[
          { label: 'Valid Votes', value: fmt(live.totalValid) },
          { label: 'PUs Reported', value: `${fmt(live.reported)} / ${fmt(OSUN_META.totalPUs)}` },
          { label: 'Reported', value: `${pctReported}%` },
          { label: 'Registered', value: fmt(OSUN_META.registeredVoters) },
        ].map(s => (
          <div key={s.label} className="bg-card px-3 sm:px-4 py-3">
            <div className="text-[10px] uppercase tracking-widest text-muted">{s.label}</div>
            <div className="font-data text-base sm:text-xl font-black text-primary mt-0.5">{s.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Ekiti 2026 head-to-head card (shown under Gubernatorial) ────────────────
function EkitiHeadToHead() {
  const { state } = useEkitiLive();
  const ek = deriveEkitiSummary(state);
  return (
    <>
      {/* ── Ekiti 2026 LIVE — top-2 candidate head-to-head ── */}
              <div className="rounded-2xl overflow-hidden border border-dim bg-card shadow-sm">

                {/* header strip */}
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3"
                  style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 60%, #022c22 100%)' }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 rounded overflow-hidden w-8 shadow shrink-0">
                      <span className="flex-1" style={{ background: '#008751' }} /><span className="flex-1 bg-white" /><span className="flex-1" style={{ background: '#008751' }} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display text-sm sm:text-base font-black text-white leading-tight truncate">Ekiti 2026 Governorship — Final Results</div>
                      <div className="text-[11px] sm:text-xs text-emerald-100/70 truncate">{EKITI_META.dateLabel}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/25 border border-emerald-300/40">
                      <CheckCircle2 size={12} className="text-emerald-100" />
                      <span className="text-[11px] font-bold text-emerald-50">DECLARED</span>
                    </span>
                    <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-emerald-50 whitespace-nowrap">
                      Collation complete
                    </span>
                  </div>
                </div>

                {/* head-to-head candidate photos */}
                <div className="grid grid-cols-2">
                  {ek.leaders.map((c, i) => {
                    const leading = i === 0;
                    return (
                      <div key={c.code} className={`relative ${i === 0 ? 'border-r border-white/10' : ''}`}>
                        <div className="relative h-60 sm:h-72 lg:h-80 overflow-hidden bg-slate-100">
                          <img src={c.photo} alt={`${c.name} (${c.code})`} className="w-full h-full object-cover object-top" />
                          {/* party-colour gradient wash */}
                          <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${c.color} 0%, ${c.color}CC 26%, ${c.color}33 52%, transparent 78%)` }} />
                          {/* leading badge */}
                          {leading && (
                            <span className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-1 rounded-md bg-amber-400 text-amber-950 text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                              <Trophy size={11} /> Winner
                            </span>
                          )}
                          {/* bottom info */}
                          <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white">
                            {leading && (
                              <span className="inline-flex items-center gap-1 px-2 py-1 mb-2 rounded-md bg-emerald-500 text-white text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow">
                                <CheckCircle2 size={12} /> Declared Winner
                              </span>
                            )}
                            <div className="font-data text-3xl sm:text-5xl font-black leading-none drop-shadow">
                              {c.share.toFixed(1)}<span className="text-xl sm:text-3xl">%</span>
                            </div>
                            <div className="font-bold text-sm sm:text-lg mt-1.5 leading-tight drop-shadow">{c.name}</div>
                            <div className="text-[11px] sm:text-sm font-semibold text-white/90 mt-0.5">{c.code} · {fmt(c.votes)} votes</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* lead / head-to-head bar */}
                <div className="px-4 sm:px-5 py-3.5 border-t border-dim">
                  <div className="flex items-center justify-between text-[11px] sm:text-xs mb-2">
                    <span className="font-bold" style={{ color: ek.leaders[0].color }}>{ek.leaders[0].code} {ek.leaders[0].share.toFixed(1)}%</span>
                    <span className="font-semibold text-muted">Lead: <span className="text-primary font-bold">{fmt(ek.diff)}</span> votes</span>
                    <span className="font-bold" style={{ color: ek.leaders[1].color }}>{ek.leaders[1].code} {ek.leaders[1].share.toFixed(1)}%</span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden flex bg-dim">
                    <div className="h-full" style={{ width: `${ek.leaders[0].share}%`, background: ek.leaders[0].color }} />
                    <div className="h-full" style={{ width: `${ek.leaders[1].share}%`, background: ek.leaders[1].color }} />
                  </div>
                </div>

                {/* stats grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-dim border-t border-dim">
                  {[
                    { label: 'Valid Votes', value: fmt(ek.totalValid) },
                    { label: 'Turnout', value: `${ek.turnout.toFixed(1)}%` },
                    { label: 'Accredited', value: fmt(state.accreditedVoters) },
                    { label: 'Registered', value: fmt(state.registeredVoters) },
                  ].map(s => (
                    <div key={s.label} className="bg-card px-3 sm:px-4 py-3">
                      <div className="text-[10px] uppercase tracking-widest text-muted">{s.label}</div>
                      <div className="font-data text-base sm:text-xl font-black text-primary mt-0.5">{s.value}</div>
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <Link href="/results/ekiti-2026"
                  className="group flex items-center justify-center gap-1.5 px-4 py-3.5 border-t border-dim text-sm font-bold text-accent hover:bg-glow transition-colors">
                  View full final results — State → LGA → Ward
                  <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
    </>
  );
}

function GubernView({ onStateClick }: { onStateClick: (s: StateResult) => void }) {
  const total = Object.values(GUBERNATORIAL_STATES_WON).reduce((s, v) => s + v, 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-3">Osun 2026 Governorship — Declared · 15 August 2026</div>
        <div className="rounded-2xl overflow-hidden">
          <OsunHeadToHead />
          <Link href="/results/osun-2026"
            className="group flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-b-2xl border border-t-0 border-dim bg-card text-sm font-bold text-accent hover:bg-glow transition-colors">
            View full final results — State → LGA → Ward
            <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
        <div className="mt-4">
          <OsunLgaProjections />
        </div>
      </div>

      <div>
        <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-3">Ekiti 2026 Governorship — Declared</div>
        <EkitiHeadToHead />
      </div>

      <div className="card rounded-2xl p-5">
        <div className="text-xs text-muted uppercase tracking-widest mb-4">2023 Governorship Elections · States Leading</div>
        <div className="h-5 rounded-full overflow-hidden flex mb-3">
          {Object.entries(GUBERNATORIAL_STATES_WON).map(([party, count]) => (
            <div key={party} className={`p-${party} pc-bg h-full transition-all duration-700 first:rounded-l-full last:rounded-r-full`}
                 style={{ width: `${(count / total) * 100}%` }}
                 title={`${party}: ${count} states`} />
          ))}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {Object.entries(GUBERNATORIAL_STATES_WON).map(([party, count]) => (
            <div key={party} className="flex items-center gap-2">
              <div className={`p-${party} pc-bg w-3 h-3 rounded-full`} />
              <span className="text-xs font-bold text-primary">{party}</span>
              <span className="text-xs text-muted">leading in</span>
              <span className={`p-${party} pc-text font-data text-xs font-bold`}>{count} States</span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-muted mt-3 flex items-start gap-1">
          <AlertCircle size={11} className="text-amber-500 mt-0.5 shrink-0" />
          This is a live interactive portal. Results will keep changing until all LGA results have been uploaded.
        </p>
      </div>

      {/* Hidden per request — 2023 Governorship Polling Unit Drill-Down. Restore by uncommenting.
      <IrevDrillDownCard kind="gov" />
      */}

      {/* Hidden per request — Results by Geopolitical Zone. Restore by uncommenting.
      <div>
        <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-3">Results by Geopolitical Zone</div>
        <ZoneGrid results={STATE_GUBERNATORIAL_RESULTS} onStateClick={onStateClick} />
      </div>
      */}

      <p className="text-xs text-muted flex items-start gap-1.5">
        <AlertCircle size={13} className="text-amber-500 shrink-0 mt-0.5" />
        This data relies on announced results by INEC. It's not declarative. It only shows a trend.
      </p>
    </div>
  );
}

// ─── Election Schedule Components ────────────────────────────────────────────

const TYPE_BADGE: Record<ElectionType, string> = {
  Presidential:  'bg-indigo-100 text-indigo-700 border-indigo-200',
  Gubernatorial: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  Senatorial:    'bg-purple-100 text-purple-700 border-purple-200',
  House:         'bg-orange-100 text-orange-700 border-orange-200',
  'By-Election': 'bg-amber-100 text-amber-700 border-amber-200',
  General:       'bg-blue-100 text-blue-700 border-blue-200',
};

function ElectionTypeBadge({ type }: { type: ElectionType }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${TYPE_BADGE[type]}`}>
      {type}
    </span>
  );
}

function CountdownBadge({ dateStr }: { dateStr: string }) {
  const days = daysUntil(dateStr);
  if (days <= 0) return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold bg-red-500 text-white">
      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse inline-block" />
      Today
    </span>
  );
  if (days <= 30) return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
      <Clock size={11} />
      {days} days
    </span>
  );
  if (days <= 120) return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
      <Clock size={11} />
      {days} days
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-dim text-secondary border border-default">
      <Calendar size={11} />
      {days} days
    </span>
  );
}

function PhaseTimeline({ steps }: { steps: ElectionTimelineStep[] }) {
  const firstPendingIdx = steps.findIndex(s => !s.done);
  const activeIdx = firstPendingIdx === -1 ? steps.length - 1 : firstPendingIdx;

  return (
    <div className="overflow-x-auto scrollbar-hide -mx-1 px-1 pb-1">
      <ol className="flex items-start min-w-max gap-0" aria-label="Election timeline">
        {steps.map((step, i) => {
          const done = step.done;
          const active = i === activeIdx && !done;
          const last = i === steps.length - 1;
          return (
            <li key={i} className="flex flex-col items-center">
              <div className="flex items-center">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 z-10
                  ${done   ? 'bg-accent' :
                    active ? 'bg-amber-400 ring-2 ring-offset-1 ring-amber-200' :
                             'bg-dim border-2 border-default'}`}>
                  {done   && <CheckCircle2 size={10} className="text-white" />}
                  {active && <span className="w-2 h-2 rounded-full bg-white animate-pulse block" />}
                </div>
                {!last && (
                  <div className={`h-0.5 w-8 shrink-0 ${i < activeIdx ? 'bg-accent' : 'bg-dim'}`} />
                )}
              </div>
              <span className={`mt-1.5 max-w-[56px] text-center text-[8.5px] leading-tight block
                ${done ? 'text-secondary' : active ? 'text-amber-600 font-semibold' : 'text-muted'}`}>
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const PHASE_BAR: Record<string, string> = {
  'Voting in Progress':        'bg-red-500',
  'Collation of Results':      'bg-amber-500',
  'Awaiting INEC Declaration': 'bg-blue-500',
};

function OngoingCard({ election }: { election: OngoingElection }) {
  const barClass = PHASE_BAR[election.currentPhase] ?? 'bg-red-500';
  return (
    <article className="card rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="h-1 bg-red-500 shrink-0" />
      <div className="p-5 flex flex-col gap-4 flex-1">

        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <ElectionTypeBadge type={election.electionType} />
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold
                             uppercase tracking-widest bg-red-50 border border-red-200 text-red-600">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
              Live
            </span>
          </div>
          <time dateTime={election.date} className="text-[10px] text-muted shrink-0 font-data">
            {new Date(election.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
          </time>
        </div>

        {/* Title */}
        <div>
          <h3 className="font-display text-[15px] font-bold text-primary leading-snug mb-0.5">
            {election.title}
          </h3>
          {election.constituency && (
            <div className="flex items-center gap-1 text-[11px] text-muted">
              <MapPin size={10} className="shrink-0" />
              <span>{election.constituency} · {election.state} State</span>
            </div>
          )}
        </div>

        {/* Description */}
        <p className="text-xs text-secondary leading-relaxed line-clamp-2">{election.description}</p>

        {/* Phase progress */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-primary">{election.currentPhase}</span>
            <span className="font-data text-xs font-bold text-accent">{election.phaseProgress}%</span>
          </div>
          <div className="h-2 rounded-full bg-dim overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-700 ${barClass}`}
                 style={{ width: `${election.phaseProgress}%` }} />
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Reg. Voters',   value: fmtM(election.stats.registeredVoters) },
            { label: 'PUs Reporting', value: `${election.stats.pollingUnitsReported}/${election.stats.pollingUnits}` },
            { label: 'Accredited',    value: election.stats.accreditedVoters > 0 ? fmtM(election.stats.accreditedVoters) : '—' },
          ].map(s => (
            <div key={s.label} className="bg-dim rounded-xl p-2.5 text-center">
              <div className="font-data text-sm font-bold text-primary leading-tight">{s.value}</div>
              <div className="text-[9px] text-muted uppercase tracking-wider mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Timeline */}
        <div>
          <div className="text-[9px] text-muted uppercase tracking-widest font-semibold mb-2">Phase Timeline</div>
          <PhaseTimeline steps={election.timeline} />
        </div>

        {/* Parties */}
        <div className="flex items-center gap-2 flex-wrap pt-1 mt-auto">
          <span className="text-[9px] text-muted uppercase tracking-widest font-semibold shrink-0">Parties:</span>
          {election.parties.map(p => <PartyLogo key={p} id={p} size={28} />)}
        </div>
      </div>
    </article>
  );
}

function UpcomingCard({ election }: { election: UpcomingElection }) {
  const days = daysUntil(election.date);
  return (
    <article className={`card rounded-2xl overflow-hidden flex flex-col
      ${election.isHighlighted ? 'ring-2 ring-accent/50 ring-offset-1' : ''}`}>
      {election.isHighlighted && (
        <div className="bg-accent/10 border-b border-accent/20 px-5 py-2.5 flex items-center gap-2">
          <Activity size={13} className="text-accent shrink-0" />
          <span className="text-xs font-bold text-accent uppercase tracking-widest">
            Major National Election
          </span>
        </div>
      )}

      <div className="p-5 flex flex-col gap-4 flex-1">

        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <ElectionTypeBadge type={election.electionType} />
          <CountdownBadge dateStr={election.date} />
        </div>

        {/* Title + location + date */}
        <div>
          <h3 className="font-display text-base font-bold text-primary leading-snug mb-1.5">
            {election.title}
          </h3>
          <div className="flex flex-col gap-1 text-xs text-muted">
            <div className="flex items-center gap-1.5">
              <MapPin size={10} className="shrink-0 text-accent" />
              <span>{election.states.join(' · ')}</span>
              <span className="text-dim">·</span>
              <span className="font-medium capitalize">{election.scope}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={10} className="shrink-0 text-accent" />
              <span className="font-semibold text-secondary">
                {formatDateLong(election.date)}
              </span>
            </div>
          </div>
        </div>

        {/* Sub-elections list (General election) */}
        {election.subElections && (
          <div className="bg-dim rounded-xl p-3.5 flex flex-col gap-2">
            <div className="text-[9px] text-muted uppercase tracking-widest font-bold">Includes</div>
            {election.subElections.map(s => (
              <div key={s} className="flex items-start gap-2 text-xs text-secondary">
                <CheckCircle2 size={11} className="text-accent shrink-0 mt-0.5" />
                <span>{s}</span>
              </div>
            ))}
          </div>
        )}

        {/* Description (non-general elections) */}
        {!election.subElections && (
          <p className="text-xs text-secondary leading-relaxed">{election.description}</p>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Reg. Voters',   value: election.registeredVoters ? fmtM(election.registeredVoters) : 'TBC' },
            { label: 'Polling Units', value: election.pollingUnits ? election.pollingUnits.toLocaleString('en-NG') : 'TBC' },
            { label: election.estimatedCandidates ? 'Candidates' : 'Parties', value: election.estimatedCandidates ? `~${election.estimatedCandidates}` : `${election.parties.length}+` },
          ].map(s => (
            <div key={s.label} className="bg-dim rounded-xl p-2.5 text-center">
              <div className="font-data text-sm font-bold text-primary leading-tight">{s.value}</div>
              <div className="text-[9px] text-muted uppercase tracking-wider mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Countdown bar */}
        {days > 0 && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-muted font-semibold">Days to Election</span>
              <span className="font-data text-xs font-bold text-primary">{days} days</span>
            </div>
            <div className="h-1.5 rounded-full bg-dim overflow-hidden">
              <div className="h-full rounded-full bg-accent/40 transition-all duration-700"
                   style={{ width: `${Math.min(100, ((365 - days) / 365) * 100)}%` }} />
            </div>
          </div>
        )}

        {/* Timeline stepper */}
        <div>
          <div className="text-[9px] text-muted uppercase tracking-widest font-semibold mb-2">
            Election Timeline
          </div>
          <PhaseTimeline steps={election.timeline} />
        </div>

        {/* Contesting parties */}
        <div className="flex items-center gap-2 flex-wrap mt-auto pt-1">
          <span className="text-[9px] text-muted uppercase tracking-widest font-semibold shrink-0">
            {election.isHighlighted ? 'Key parties:' : 'Parties:'}
          </span>
          {election.parties.slice(0, 6).map(p => <PartyLogo key={p} id={p} size={28} />)}
          {election.parties.length > 6 && (
            <span className="text-[10px] text-muted font-medium">+{election.parties.length - 6} more</span>
          )}
        </div>
      </div>
    </article>
  );
}

function LiveScheduleCard({ election }: { election: UpcomingElection }) {
  return (
    <article className="card rounded-2xl overflow-hidden flex flex-col h-full">
      <div className="h-1 bg-red-500 shrink-0" />
      <div className="p-5 flex flex-col gap-4 flex-1">

        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <ElectionTypeBadge type={election.electionType} />
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold
                             uppercase tracking-widest bg-red-50 border border-red-200 text-red-600">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
              Live
            </span>
          </div>
          <time dateTime={election.date} className="text-[10px] text-muted shrink-0 font-data">
            {new Date(election.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
          </time>
        </div>

        {/* Title + location */}
        <div>
          <h3 className="font-display text-[15px] font-bold text-primary leading-snug mb-1">
            {election.title}
          </h3>
          <div className="flex items-center gap-1.5 text-[11px] text-muted">
            <MapPin size={10} className="shrink-0 text-accent" />
            <span>{election.states.join(' · ')}</span>
            <span className="text-dim">·</span>
            <span className="font-medium capitalize">{election.scope}</span>
          </div>
        </div>

        {/* Live monitoring banner */}
        <div className="flex items-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 px-3 py-2.5">
          <Activity size={14} className="text-red-500 shrink-0 animate-pulse" />
          <span className="text-xs font-bold text-red-600 uppercase tracking-wide">
            Live Election Day Monitoring
          </span>
        </div>

        {/* Description */}
        <p className="text-xs text-secondary leading-relaxed line-clamp-2">{election.description}</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Reg. Voters',   value: election.registeredVoters ? fmtM(election.registeredVoters) : 'TBC' },
            { label: 'Polling Units', value: election.pollingUnits ? election.pollingUnits.toLocaleString('en-NG') : 'TBC' },
            { label: election.estimatedCandidates ? 'Candidates' : 'Parties', value: election.estimatedCandidates ? `~${election.estimatedCandidates}` : `${election.parties.length}+` },
          ].map(s => (
            <div key={s.label} className="bg-dim rounded-xl p-2.5 text-center">
              <div className="font-data text-sm font-bold text-primary leading-tight">{s.value}</div>
              <div className="text-[9px] text-muted uppercase tracking-wider mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Timeline */}
        <div>
          <div className="text-[9px] text-muted uppercase tracking-widest font-semibold mb-2">Phase Timeline</div>
          <PhaseTimeline steps={election.timeline} />
        </div>

        {/* CTA + parties */}
        <div className="flex items-center gap-3 flex-wrap pt-1 mt-auto">
          {election.liveResultsHref && (
            <Link
              href={election.liveResultsHref}
              className="btn-primary text-xs py-2 px-3.5 rounded-lg gap-1.5 shrink-0"
            >
              View Live Results
              <ArrowRight size={13} />
            </Link>
          )}
          <div className="flex items-center gap-1.5 flex-wrap">
            {election.parties.slice(0, 5).map(p => <PartyLogo key={p} id={p} size={26} />)}
          </div>
        </div>
      </div>
    </article>
  );
}

function ScheduleView({ onTabChange }: { onTabChange: (id: TabId) => void }) {
  // Date-driven split: once an election reaches its day (0 days or past), it
  // leaves "Upcoming" and is shown under live monitoring automatically.
  // Computed after mount so `new Date()` never causes an SSR/client mismatch.
  const [nowReady, setNowReady] = useState(false);
  useEffect(() => setNowReady(true), []);

  // Completed elections (results declared) are shown on their results pages
  // (e.g. Ekiti 2026 under Gubernatorial), not on the schedule.
  const COMPLETED_IDS = new Set(['ekiti-gov-2026']);
  const scheduleElections = UPCOMING_ELECTIONS.filter(e => !COMPLETED_IDS.has(e.id));

  const liveFromSchedule = nowReady
    ? scheduleElections.filter(e => daysUntil(e.date) <= 0)
    : [];
  const upcomingList = nowReady
    ? scheduleElections.filter(e => daysUntil(e.date) > 0)
    : scheduleElections;

  const sortedUpcoming = [...upcomingList].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
  const highlighted = sortedUpcoming.find(e => e.isHighlighted);
  const regular = sortedUpcoming.filter(e => !e.isHighlighted);

  const liveCount = ONGOING_ELECTIONS.length + liveFromSchedule.length;

  return (
    <div className="flex flex-col gap-12">

      {/* Ongoing / Live */}
      {liveCount > 0 && (
        <>
          <section aria-labelledby="ongoing-heading">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
                <span className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Live</span>
              </div>
              <h2 id="ongoing-heading" className="font-display text-xl font-bold text-primary">
                Ongoing Elections
              </h2>
              <span className="text-xs text-muted hidden sm:inline">
                {liveCount} active · <ClientDate format={d => d.toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })} />
              </span>
            </div>
            <p className="text-xs text-secondary mb-5 leading-relaxed">
              Elections currently in progress. Results are being collated at INEC state collation
              centres. Refresh periodically for updates.
            </p>
            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {ONGOING_ELECTIONS.map(e => <OngoingCard key={e.id} election={e} />)}
              {liveFromSchedule.map(e => <LiveScheduleCard key={e.id} election={e} />)}
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-default" />
        </>
      )}

      {/* Upcoming */}
      <section aria-labelledby="upcoming-heading">
        <div className="flex items-center gap-3 mb-2">
          <h2 id="upcoming-heading" className="font-display text-xl font-bold text-primary">
            Upcoming Elections
          </h2>
          <span className="badge-green">{sortedUpcoming.length} scheduled</span>
        </div>
        <p className="text-xs text-secondary mb-6 leading-relaxed">
          All elections confirmed on the INEC timetable. Dates are subject to official INEC
          announcements and court orders.
        </p>

        {/* State-level elections — responsive grid */}
        {regular.length > 0 && (
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            {regular.map(e => <UpcomingCard key={e.id} election={e} />)}
          </div>
        )}

        {/* Featured national election — full width */}
        {highlighted && <UpcomingCard election={highlighted} />}
      </section>

      {/* Quick links */}
      <section className="card rounded-2xl p-5 sm:p-6">
        <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-4">
          Explore Past Election Results
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([
            { id: 'presidential'  as TabId, label: 'Presidential 2023',  icon: Trophy    },
            { id: 'gubernatorial' as TabId, label: 'Governorship 2023',  icon: MapPin    },
            { id: 'senate'        as TabId, label: 'Senate 2023',        icon: Building2 },
            { id: 'house'         as TabId, label: 'House of Reps 2023', icon: Users     },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button key={id} type="button"
                    onClick={() => onTabChange(id)}
                    className="card rounded-xl p-3 text-left flex flex-col gap-2 card-hover group">
              <div className="w-7 h-7 rounded-lg bg-glow flex items-center justify-center">
                <Icon size={14} className="text-accent" />
              </div>
              <span className="text-xs font-semibold text-primary leading-tight group-hover:text-accent transition-colors">
                {label}
              </span>
            </button>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted flex items-start gap-1.5">
        <AlertCircle size={13} className="text-amber-500 shrink-0 mt-0.5" />
        Election dates are sourced from official INEC timetables and are subject to change.
        Candidate and voter statistics are INEC-published figures.
      </p>
    </div>
  );
}

// ─── Hub Cards ────────────────────────────────────────────────────────────────

type TabId = 'hub' | 'presidential' | 'gubernatorial' | 'senate' | 'house' | 'state-assembly' | 'schedule';

interface HubType {
  id: Exclude<TabId, 'hub' | 'schedule'>;
  year: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  gradient: string;
  glow: string;
  accentColor: string;
  stats: { label: string; value: string }[];
}

const HUB_TYPES: HubType[] = [
  {
    id: 'presidential', year: '2023', title: 'PRESIDENTIAL', subtitle: 'National Presidential Election',
    icon: Crown,
    gradient: 'linear-gradient(135deg, #061a0c 0%, #0b2e15 50%, #07100a 100%)',
    glow: 'rgba(34,197,94,0.35)', accentColor: '#22c55e',
    stats: [
      { label: 'Total Votes', value: fmtM(PRESIDENTIAL_TOTAL_VOTES) },
      { label: 'Coverage', value: '36 States + FCT' },
    ],
  },
  {
    id: 'gubernatorial', year: '2023 – 2026', title: 'GUBERNATORIAL', subtitle: '2023 Governorship + Ekiti 2026',
    icon: Building2,
    gradient: 'linear-gradient(135deg, #050a1a 0%, #0c1747 50%, #091230 100%)',
    glow: 'rgba(65,105,225,0.35)', accentColor: '#6d8dfa',
    stats: [
      { label: 'Elections', value: '2023 + Ekiti \u201926' },
      { label: 'States', value: '28 + Ekiti' },
    ],
  },
  {
    id: 'senate', year: '2023', title: 'SENATE', subtitle: 'Federal Legislature – Upper House',
    icon: Gavel,
    gradient: 'linear-gradient(135deg, #1a0800 0%, #3d1900 50%, #2a1000 100%)',
    glow: 'rgba(249,115,22,0.35)', accentColor: '#f97316',
    stats: [
      { label: 'Total Seats', value: String(SENATE_2023.totalSeats) },
      { label: 'Leading Party', value: SENATE_2023.seatsDistribution[0].party },
    ],
  },
  {
    id: 'house', year: '2023', title: 'HOUSE OF REPS', subtitle: 'Federal Legislature – Lower House',
    icon: Vote,
    gradient: 'linear-gradient(135deg, #0d0019 0%, #220040 50%, #180030 100%)',
    glow: 'rgba(168,85,247,0.35)', accentColor: '#a855f7',
    stats: [
      { label: 'Total Seats', value: String(HOUSE_2023.totalSeats) },
      { label: 'Leading Party', value: HOUSE_2023.seatsDistribution[0].party },
    ],
  },
  {
    id: 'state-assembly', year: '2023', title: 'STATE HOUSE OF ASSEMBLY', subtitle: 'State Legislature – Constituency Seats',
    icon: Landmark,
    gradient: 'linear-gradient(135deg, #1a0010 0%, #40001f 50%, #2a0014 100%)',
    glow: 'rgba(244,63,94,0.35)', accentColor: '#f43f5e',
    stats: [
      { label: 'Total Seats', value: String(STATE_ASSEMBLY_2023.totalSeats) },
      { label: 'Assemblies', value: '36 States' },
    ],
  },
];

/* Decorative Nigeria outline watermark used inside the hub cards */
function NigeriaOutline({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 520 420" className={className} style={style} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M60,200 L55,180 L50,155 L60,130 L80,112 L105,100 L130,95 L160,92 L195,90
           L225,88 L255,85 L285,82 L315,80 L350,82 L385,88 L415,98 L440,112 L458,130
           L465,152 L462,175 L455,198 L445,218 L430,235 L415,248 L405,262 L398,278
           L392,295 L388,315 L382,332 L370,345 L355,355 L338,362 L318,366 L298,368
           L278,366 L258,360 L240,352 L224,342 L210,332 L198,325 L184,328 L170,330
           L155,325 L142,312 L132,295 L120,275 L105,258 L88,242 L72,225 Z"
        stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
      />
      <path d="M258,85 L255,120 L258,160 L262,200 L265,240 L262,280 L258,320 L256,355"
        stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
      <path d="M120,200 L165,198 L210,196 L255,194 L300,196 L345,198 L390,200 L430,202"
        stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 4" />
    </svg>
  );
}

function HubTypeCard({ et, onClick }: { et: HubType; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative overflow-hidden rounded-2xl text-left group transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2"
      style={{ background: et.gradient, boxShadow: '0 4px 20px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06)' }}
      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = `0 16px 48px rgba(0,0,0,0.5), 0 0 0 1.5px ${et.accentColor}55, 0 0 60px ${et.glow}`; }}
      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06)'; }}
    >
      <NigeriaOutline className="absolute -right-6 -bottom-4 w-48 h-36 opacity-[0.08]" style={{ color: et.accentColor }} />
      <div className="absolute inset-0 opacity-[0.04]"
        style={{ backgroundImage: `linear-gradient(${et.accentColor} 1px, transparent 1px), linear-gradient(90deg, ${et.accentColor} 1px, transparent 1px)`, backgroundSize: '32px 32px' }} />
      <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-20 blur-2xl pointer-events-none" style={{ background: et.accentColor }} />
      <div className="relative z-10 p-5 sm:p-7">
        <div className="flex items-center justify-between mb-4 sm:mb-5 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-5 rounded overflow-hidden shadow-sm shrink-0" style={{ width: 30 }}>
              <div className="flex-1" style={{ background: '#008751' }} />
              <div className="flex-1 bg-white" />
              <div className="flex-1" style={{ background: '#008751' }} />
            </div>
            <span className="text-xs font-bold tracking-widest uppercase truncate" style={{ color: 'rgba(255,255,255,0.55)' }}>Nigeria</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full shrink-0" style={{ background: `${et.accentColor}22`, border: `1px solid ${et.accentColor}44` }}>
            <Calendar size={10} style={{ color: et.accentColor }} />
            <span className="text-[11px] font-bold whitespace-nowrap" style={{ color: et.accentColor }}>{et.year}</span>
          </div>
        </div>
        <div className="flex items-start gap-3.5 sm:gap-4 mb-4 sm:mb-5">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${et.accentColor}18`, border: `1px solid ${et.accentColor}30` }}>
            <et.icon size={22} style={{ color: et.accentColor }} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-2xl font-black text-white leading-tight tracking-tight">{et.title}</h2>
            <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{et.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.4)' }}>{et.stats[0].label}</p>
            <p className="text-sm font-bold text-white mt-0.5 whitespace-nowrap">{et.stats[0].value}</p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>{et.stats[1].label}</p>
            <p className="text-sm font-bold mt-0.5 whitespace-nowrap" style={{ color: et.accentColor }}>{et.stats[1].value}</p>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-1.5 text-xs font-semibold shrink-0 group-hover:translate-x-1 transition-transform duration-200" style={{ color: et.accentColor }}>
            View Results <ChevronRight size={14} />
          </div>
        </div>
      </div>
    </button>
  );
}

// ─── Live Ticker ──────────────────────────────────────────────────────────────

function LiveTicker() {
  const [time, setTime] = useState<Date | null>(null);
  useEffect(() => {
    setTime(new Date());
    const t = setInterval(() => setTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const timeStr = time ? time.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
  const dateStr = time ? time.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';

  return (
    <div className="bg-[#052e16] text-center py-2 px-4 text-xs text-[#86efac]">
      Election Results Update as at:{' '}
      <strong className="text-white font-bold">{timeStr} WAT</strong>
      {', '}
      <strong className="text-white font-bold">{dateStr}</strong>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS: { id: TabId; label: string; live?: boolean }[] = [
  { id: 'hub',           label: 'Overview' },
  { id: 'presidential',  label: 'Presidential' },
  { id: 'gubernatorial', label: 'Gubernatorial' },
  { id: 'senate',        label: 'Senate' },
  { id: 'house',         label: 'House of Reps' },
  { id: 'state-assembly',label: 'State Assembly' },
  { id: 'schedule',      label: 'Schedule' },
];

const PRES_2023_COLLATION_SLUGS: Record<string, string> = {
  'Ekiti': 'pres-2023-ekiti',
  'Lagos': 'pres-2023-lagos',
  'Rivers': 'pres-2023-rivers',
  'Cross River': 'pres-2023-cross-river',
  'Bayelsa': 'pres-2023-bayelsa',
  'Delta': 'pres-2023-delta',
  'Edo': 'pres-2023-edo',
  'Abia': 'pres-2023-abia',
  'Anambra': 'pres-2023-anambra',
  'Ebonyi': 'pres-2023-ebonyi',
  'Imo': 'pres-2023-imo',
};

/* Live countdown to an election day (WAT). Renders em-dash placeholders until
   mounted so SSR and client HTML always match. */
function ElectionCountdown({ targetIso, label }: { targetIso: string; label: string }) {
  const [left, setLeft] = useState<{ d: number; h: number; m: number; s: number } | null>(null);
  useEffect(() => {
    const target = new Date(targetIso).getTime();
    const tick = () => {
      const diff = Math.max(0, target - Date.now());
      setLeft({
        d: Math.floor(diff / 86_400_000),
        h: Math.floor(diff / 3_600_000) % 24,
        m: Math.floor(diff / 60_000) % 60,
        s: Math.floor(diff / 1_000) % 60,
      });
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [targetIso]);

  return (
    <div className="mt-6 grid grid-cols-4 gap-2 max-w-md" aria-label={label}>
      {[
        { label: 'Days', value: left?.d },
        { label: 'Hours', value: left?.h },
        { label: 'Minutes', value: left?.m },
        { label: 'Seconds', value: left?.s },
      ].map(u => (
        <div key={u.label} className="rounded-xl border border-dim bg-card p-3 text-center">
          <p className="font-data text-2xl font-black text-accent leading-none">
            {u.value === undefined ? '—' : String(u.value).padStart(2, '0')}
          </p>
          <p className="text-[9px] font-bold uppercase tracking-widest text-muted mt-1.5">{u.label}</p>
        </div>
      ))}
    </div>
  );
}

export default function ElectionResultsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { state } = useEkitiLive();
  const ek = deriveEkitiSummary(state);
  const osunLive = useOsunStandings();
  const searchParams = useSearchParams();
  const qpTab = searchParams?.get('tab') ?? null;
  const initialTab: TabId = TABS.some(t => t.id === qpTab) ? (qpTab as TabId) : 'hub';
  const [tab, setTab] = useState<TabId>(initialTab);
  const [selectedState, setSelectedState] = useState<StateResult | null>(null);
  const tabBarRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  /* Hero slides: 0 = Ekiti result, 1 = Osun 2026 declared result, 2 = 2027 countdown */
  const HERO_SLIDES = 3;
  const [heroSlide, setHeroSlide] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  useEffect(() => {
    if (embedded || heroPaused) return; // no hero in embedded mode — skip timer
    const t = setInterval(() => setHeroSlide(s => (s + 1) % HERO_SLIDES), 9000);
    return () => clearInterval(t);
  }, [embedded, heroPaused]);

  const handlePresidentialStateClick = (s: StateResult) => {
    const slug = PRES_2023_COLLATION_SLUGS[s.state];
    if (slug) {
      router.push(`/results/${slug}`);
      return;
    }
    setSelectedState(s);
  };

  const handleTabClick = (id: TabId) => {
    setTab(id);
    setTimeout(() => tabBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  };

  return (
    <div className={embedded ? 'flex flex-col bg-page' : 'min-h-screen flex flex-col bg-page'}>
      {!embedded && <LiveTicker />}
      {!embedded && <Navbar />}

      <main className="flex-1">
        {/* ── Hero — layered newsroom-style composition (3 rotating slides) ── */}
        {/* (Countdown2027 defined below the page component — hydration-safe) */}
        {!embedded && (
        <section className="relative overflow-hidden border-b border-dim"
          onMouseEnter={() => setHeroPaused(true)} onMouseLeave={() => setHeroPaused(false)}>
          {/* layered background: glow washes + dot grid + flag stripe */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full opacity-60"
              style={{ background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)' }} />
            <div className="absolute -bottom-40 right-[-120px] w-[560px] h-[560px] rounded-full opacity-50"
              style={{ background: 'radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)' }} />
            <div className="absolute inset-0 opacity-[0.35]"
              style={{
                backgroundImage: 'radial-gradient(color-mix(in srgb, var(--accent) 22%, transparent) 1px, transparent 1px)',
                backgroundSize: '26px 26px',
                maskImage: 'radial-gradient(ellipse 80% 70% at 70% 30%, black 0%, transparent 75%)',
                WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 70% 30%, black 0%, transparent 75%)',
              }} />
            <div className="absolute top-0 inset-x-0 h-1 flex">
              <span className="flex-1 bg-accent" /><span className="flex-1 bg-transparent" /><span className="flex-1 bg-accent" />
            </div>
          </div>

          <div className="section-wrapper relative py-14 sm:py-20">
            {heroSlide === 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* left — headline + CTAs */}
              <div className="lg:col-span-7">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-4">
                  <span className="w-8 h-px bg-accent inline-block" /> Verified Election Results
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-primary leading-[1.05]">
                  2026 Ekiti State
                  <span className="block text-accent">Gubernatorial Election</span>
                </h1>
                <p className="mt-4 text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                  Official results from INEC — <span className="font-bold text-primary">Ekiti State, Nigeria.</span>{' '}
                  Drill down from the state summary to every LGA, ward and polling unit.
                </p>

                <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-glow border border-dim px-3.5 py-1.5 text-[11px] font-bold text-accent">
                  <CheckCircle2 size={13} />
                  Result Declared · all 16 LGAs collated
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <Link href="/results/ekiti-2026"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                    <MapPin size={16} /> Full Ekiti breakdown
                  </Link>
                  <button type="button" onClick={() => handleTabClick('schedule')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-dim bg-card px-5 py-3 text-sm font-bold text-primary transition hover:border-accent">
                    <Users size={16} /> Election schedule
                  </button>
                </div>
              </div>

              {/* right — collation snapshot card cluster */}
              <div className="lg:col-span-5 relative">
                <div className="absolute -inset-6 rounded-[32px] opacity-70 pointer-events-none" aria-hidden="true"
                  style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--accent-glow) 0%, transparent 70%)' }} />

                <div className="relative space-y-4">
                  <div className="card p-5 shadow-lg">
                    <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-accent mb-4">
                      <CheckCircle2 size={13} /> Collation Snapshot
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Total Votes', value: fmt(ek.totalValid) },
                        { label: 'LGAs', value: '16/16' },
                        { label: 'Wards', value: '177/177' },
                        { label: 'Candidates', value: String(state.results.length) },
                      ].map(s => (
                        <div key={s.label} className="rounded-xl border border-dim p-3.5">
                          <p className="font-data text-xl font-black text-primary leading-none">{s.value}</p>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card p-5 shadow-lg sm:ml-8">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl grid place-items-center bg-accent text-white shrink-0"><Building2 size={16} /></span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Source</p>
                        <p className="text-sm font-bold text-primary">INEC-declared figures, verified feed</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* ── Slide 2 — Osun 2026 governorship (declared result) ── */}
            {heroSlide === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              {/* left — headline + CTAs */}
              <div className="lg:col-span-7">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-4">
                  <span className="w-8 h-px bg-accent inline-block" /> Verified Election Results
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-primary leading-[1.05]">
                  2026 Osun State
                  <span className="block text-accent">Governorship Election</span>
                </h1>
                <p className="mt-4 text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                  Official results from INEC — <span className="font-bold text-primary">Osun State, Nigeria.</span>{' '}
                  Drill down from the state summary to every LGA, ward and polling unit.
                </p>

                <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-glow border border-dim px-3.5 py-1.5 text-[11px] font-bold text-accent">
                  <CheckCircle2 size={13} />
                  Result Declared · all 30 LGAs collated
                </div>

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <Link href="/results/osun-2026"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                    <MapPin size={16} /> Full Osun breakdown
                  </Link>
                  <button type="button" onClick={() => handleTabClick('schedule')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-dim bg-card px-5 py-3 text-sm font-bold text-primary transition hover:border-accent">
                    <Users size={16} /> Election schedule
                  </button>
                </div>
              </div>

              {/* right — collation snapshot card cluster */}
              <div className="lg:col-span-5 relative">
                <div className="absolute -inset-6 rounded-[32px] opacity-70 pointer-events-none" aria-hidden="true"
                  style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--accent-glow) 0%, transparent 70%)' }} />

                <div className="relative space-y-4">
                  <div className="card p-5 shadow-lg">
                    <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-accent mb-4">
                      <CheckCircle2 size={13} /> Collation Snapshot
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: 'Total Votes', value: osunLive ? fmt(osunLive.totalValid) : '—' },
                        { label: 'LGAs', value: '30/30' },
                        { label: 'Wards', value: '332/332' },
                        { label: 'Polling Units', value: osunLive ? `${fmt(osunLive.reported)}/${fmt(OSUN_META.totalPUs)}` : '3,763' },
                      ].map(s => (
                        <div key={s.label} className="rounded-xl border border-dim p-3.5">
                          <p className="font-data text-xl font-black text-primary leading-none">{s.value}</p>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card p-5 shadow-lg sm:ml-8">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl grid place-items-center bg-accent text-white shrink-0"><Building2 size={16} /></span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Source</p>
                        <p className="text-sm font-bold text-primary">INEC-declared figures, verified feed</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* ── Slide 3 — 2027 General Elections countdown + INEC timetable ── */}
            {heroSlide === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-4">
                  <span className="w-8 h-px bg-accent inline-block" /> Road to 2027
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-primary leading-[1.05]">
                  Countdown to the
                  <span className="block text-accent">2027 General Elections</span>
                </h1>
                <p className="mt-4 text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                  INEC has released the <span className="font-bold text-primary">official campaign timetable</span> for the 2027 General
                  Elections, in accordance with the provisions of the Electoral Act 2026.
                </p>

                <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-glow border border-dim px-3.5 py-1.5 text-[11px] font-bold text-accent">
                  <Clock size={13} />
                  Presidential & National Assembly campaigns begin Tuesday, 19 August 2026
                </div>

                <ElectionCountdown targetIso="2027-01-16T00:00:00+01:00" label="Countdown to the 2027 presidential election" />

                <div className="mt-8 flex flex-col sm:flex-row gap-3">
                  <button type="button" onClick={() => handleTabClick('schedule')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                    <Calendar size={16} /> Election schedule
                  </button>
                  <Link href="/news"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-dim bg-card px-5 py-3 text-sm font-bold text-primary transition hover:border-accent">
                    <FileText size={16} /> Election news & updates
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 relative">
                <div className="absolute -inset-6 rounded-[32px] opacity-70 pointer-events-none" aria-hidden="true"
                  style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--accent-glow) 0%, transparent 70%)' }} />
                <div className="relative space-y-4">
                  <div className="card p-5 shadow-lg">
                    <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-accent mb-4">
                      <Calendar size={13} /> Official Campaign Timetable
                    </p>
                    <div className="space-y-3">
                      <div className="rounded-xl border border-dim p-3.5">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Presidential & National Assembly</p>
                        <div className="space-y-1.5 text-[12px]">
                          <p className="flex justify-between gap-3"><span className="text-muted">Campaign begins</span><span className="font-bold text-primary text-right">Tue, 19 Aug 2026</span></p>
                          <p className="flex justify-between gap-3"><span className="text-muted">Campaign ends</span><span className="font-bold text-primary text-right">Thu, 15 Jan 2027</span></p>
                          <p className="flex justify-between gap-3"><span className="text-muted">Election day</span><span className="font-bold text-accent text-right">Fri, 16 Jan 2027</span></p>
                        </div>
                      </div>
                      <div className="rounded-xl border border-dim p-3.5">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Governorship & State Houses of Assembly</p>
                        <div className="space-y-1.5 text-[12px]">
                          <p className="flex justify-between gap-3"><span className="text-muted">Campaign begins</span><span className="font-bold text-primary text-right">Wed, 9 Sep 2026</span></p>
                          <p className="flex justify-between gap-3"><span className="text-muted">Campaign ends</span><span className="font-bold text-primary text-right">Fri, 5 Feb 2027</span></p>
                          <p className="flex justify-between gap-3"><span className="text-muted">Election day</span><span className="font-bold text-accent text-right">Sat, 6 Feb 2027</span></p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="card p-5 shadow-lg sm:ml-8">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl grid place-items-center bg-accent text-white shrink-0"><Landmark size={16} /></span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Source</p>
                        <p className="text-sm font-bold text-primary">INEC official timetable · Electoral Act 2026</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* ── Slide controls ── */}
            <div className="mt-10 flex items-center justify-center gap-4">
              <button type="button" aria-label="Previous slide"
                onClick={() => setHeroSlide(s => (s + HERO_SLIDES - 1) % HERO_SLIDES)}
                className="w-8 h-8 rounded-full border border-dim bg-card grid place-items-center text-muted hover:text-primary hover:border-accent transition">
                <ChevronLeft size={15} />
              </button>
              <div className="flex items-center gap-2">
                {['2026 Ekiti result', '2026 Osun election', '2027 countdown'].map((label, i) => (
                  <button key={label} type="button" aria-label={`Go to slide: ${label}`}
                    onClick={() => setHeroSlide(i)}
                    className={`h-2 rounded-full transition-all ${heroSlide === i ? 'w-6 bg-accent' : 'w-2 bg-dim hover:bg-accent/40'}`} />
                ))}
              </div>
              <button type="button" aria-label="Next slide"
                onClick={() => setHeroSlide(s => (s + 1) % HERO_SLIDES)}
                className="w-8 h-8 rounded-full border border-dim bg-card grid place-items-center text-muted hover:text-primary hover:border-accent transition">
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>
        )}

        {/* ── Tab bar ── */}
        <div ref={tabBarRef} className={`sticky ${embedded ? 'top-0' : 'top-[64px]'} z-30 bg-surface border-b border-default`}>
          <div className="section-wrapper">
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide py-1.5 -mx-1 px-1">
              {TABS.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTabClick(t.id)}
                  className={`shrink-0 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 whitespace-nowrap flex items-center gap-1.5 ${
                    tab === t.id
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-secondary hover:text-primary hover:bg-dim'
                  }`}
                >
                  {t.live && (
                    <span className={`w-1.5 h-1.5 rounded-full animate-pulse shrink-0 ${tab === t.id ? 'bg-white' : 'bg-red-500'}`} />
                  )}
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="section-wrapper py-8 sm:py-10">

          {/* Hub / Overview */}
          {tab === 'hub' && (
            <div className="flex flex-col gap-8">

              {/* ── Intro strip ── */}
              <div className="card rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-glow flex items-center justify-center shrink-0">
                  <CheckCircle2 size={16} className="text-accent" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-primary">How these results are produced</div>
                  <p className="text-xs text-secondary leading-relaxed mt-1">
                    Every figure reflects results announced by INEC, compiled and verified by the
                    NGelectionpolls team. Pick an election category below to explore the full breakdown —
                    from the 2023 general elections to the 2026 Ekiti State governorship.
                  </p>
                </div>
              </div>

              {/* ── Election category cards ── */}
              <div>
                <div className="text-xs text-muted uppercase tracking-widest font-semibold mb-4">Election Categories · 2023 – 2026</div>
                <div className="grid sm:grid-cols-2 gap-4 sm:gap-5">
                  {HUB_TYPES.map(et => (
                    <HubTypeCard key={et.id} et={et} onClick={() => handleTabClick(et.id)} />
                  ))}

                  {/* Tallies update live filler card */}
                  <div className="rounded-2xl border border-dashed border-default flex flex-col items-center justify-center text-center gap-2.5 p-8 min-h-[220px]">
                    <RefreshCw size={20} className="text-muted" />
                    <div className="text-sm font-bold text-primary">Results update live</div>
                    <p className="text-xs text-muted leading-relaxed max-w-[260px]">
                      New results appear here as they are announced by INEC and verified by the
                      NGelectionpolls team.
                    </p>
                  </div>
                </div>
              </div>

              {/* ── Schedule preview banner ── */}
              <div className="card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Ongoing pill */}
                {ONGOING_ELECTIONS.length > 0 && (
                  <>
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-red-500/10 border border-red-500/20 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse inline-block" />
                        <span className="text-xs font-bold text-red-600">{ONGOING_ELECTIONS.length} Live</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-primary">Elections Ongoing Today</div>
                        <div className="text-xs text-muted truncate">
                          {ONGOING_ELECTIONS.map(e => e.state).join(' · ')}
                        </div>
                      </div>
                    </div>

                    <div className="hidden sm:block w-px h-8 bg-dim shrink-0" />
                  </>
                )}

                <button type="button"
                        onClick={() => handleTabClick('schedule')}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs
                                   font-semibold bg-accent text-white hover:bg-accent/90 transition-colors shrink-0">
                  View Schedule
                  <ChevronRight size={13} />
                </button>
              </div>

              {/* ── Verified Eyewitness Results card ── */}
              <Link
                href="/results/verified"
                className="card rounded-2xl p-4 sm:p-5 flex items-center gap-4 hover:border-accent/40 hover:bg-accent/3 transition-all group"
                aria-label="View verified eyewitness results and EC8A evidence"
              >
                <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} className="text-green-600 dark:text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-primary">Verified Eyewitness Results</div>
                  <p className="text-xs text-muted leading-relaxed mt-0.5">
                    Approved EC8A aggregate totals and BVAS evidence from trained volunteer eyewitnesses —
                    drill from election to individual polling unit.
                  </p>
                </div>
                <ChevronRight size={16} className="text-muted group-hover:text-accent transition-colors shrink-0" />
              </Link>

              <p className="text-xs text-muted flex items-start gap-1.5">
                <AlertCircle size={13} className="text-amber-500 shrink-0 mt-0.5" />
                <strong className="text-amber-600">Disclaimer:</strong>{' '}
                This data relies on announced results by INEC. It's not declarative. It only shows a trend.
              </p>
            </div>
          )}

          {tab === 'presidential'  && <PresidentialView onStateClick={handlePresidentialStateClick} />}
          {tab === 'gubernatorial' && <GubernView onStateClick={setSelectedState} />}
          {tab === 'senate'        && <div className="flex flex-col gap-8"><LegislativeView data={SENATE_2023} title="2023 Senate" /><LegislativeConstituencyBrowser level="senatorial" /></div>}
          {tab === 'house'         && <div className="flex flex-col gap-8"><LegislativeView data={HOUSE_2023} title="2023 House of Reps" /><LegislativeConstituencyBrowser level="federal" /></div>}
          {tab === 'state-assembly'&& <div className="flex flex-col gap-8"><StateAssemblyHub /><LegislativeConstituencyBrowser level="state_assembly" /></div>}
          {tab === 'schedule'      && <ScheduleView onTabChange={handleTabClick} />}
        </div>
      </main>

      {/* State detail panel */}
      {selectedState && (
        <StatePanel state={selectedState} onClose={() => setSelectedState(null)} />
      )}
    </div>
  );
}

// ─── State House of Assembly — per-state sub page ───────────────────────────────

export function StateAssemblyResultPage() {
  const params = useParams<{ state: string }>();
  const slug = params?.state;
  const stateName = slug ? stateFromAssemblySlug(slug) : undefined;

  if (!stateName) redirect('/results?tab=state-assembly');

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />
      <main className="flex-1">
        <StateAssemblyDetail stateName={stateName} />
      </main>
    </div>
  );
}

/* Shared per-state assembly detail. When `onSelectState`/`onBack` are given
   (embedded inside the /results State Assembly tab) navigation stays in-page
   via buttons; otherwise it uses real links (standalone route). */
function StateAssemblyDetail({ stateName, onSelectState, onBack }: {
  stateName: string;
  onSelectState?: (s: string) => void;
  onBack?: () => void;
}) {
  const data = STATE_ASSEMBLY_BY_STATE[stateName];
  const zone = zoneOfState(stateName);
  const lead = data.seatsDistribution[0];
  const leadPct = ((lead.seats / data.totalSeats) * 100).toFixed(1);
  const hasMajority = lead.seats >= data.majority;

  const idx = STATE_ASSEMBLY_STATES.indexOf(stateName);
  const prev = STATE_ASSEMBLY_STATES[(idx - 1 + STATE_ASSEMBLY_STATES.length) % STATE_ASSEMBLY_STATES.length];
  const next = STATE_ASSEMBLY_STATES[(idx + 1) % STATE_ASSEMBLY_STATES.length];

  const embedded = !!onBack;

  return (
    <div className={embedded ? '' : undefined}>
        {/* Hero */}
        <section className={embedded ? 'card rounded-2xl overflow-hidden' : 'bg-surface border-b border-default'}>
          <div className={embedded ? 'p-5 sm:p-6' : 'section-wrapper py-8 sm:py-10'}>
            <div className="flex items-center gap-2 text-xs text-muted mb-4 flex-wrap">
              {embedded ? (
                <button type="button" onClick={onBack} className="hover:text-accent transition-colors">State Assembly</button>
              ) : (
                <>
                  <Link href="/" className="hover:text-accent transition-colors">Home</Link>
                  <span>/</span>
                  <Link href="/results?tab=state-assembly" className="hover:text-accent transition-colors">State Assembly</Link>
                </>
              )}
              <span>/</span>
              <span className="text-primary font-medium">{stateName}</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="text-xs text-muted font-medium uppercase tracking-widest mb-1">
                  {zone.name} · 2023 Election
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-primary mb-1.5">
                  {stateName} State House of Assembly
                </h1>
                <p className="text-sm text-secondary">
                  {data.totalSeats} state constituencies — {PARTIES[lead.party]?.name ?? lead.party} {hasMajority ? 'holds the majority' : 'leads on declared seats'}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 flex-shrink-0">
                {[
                  { label: 'Total Seats', value: String(data.totalSeats) },
                  { label: hasMajority ? 'Majority Party' : 'Leading Party', value: lead.party },
                  { label: 'Threshold', value: String(data.majority) },
                ].map(s => (
                  <div key={s.label} className="card rounded-xl p-3 text-center">
                    <div className="font-data text-lg font-bold text-primary">{s.value}</div>
                    <div className="text-[10px] text-muted uppercase tracking-widest">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <div className={embedded ? 'py-6 flex flex-col gap-8' : 'section-wrapper py-8 sm:py-10 flex flex-col gap-8'}>
          {/* Back + prev/next */}
          <div className="flex items-center justify-between gap-3">
            {embedded ? (
              <button type="button" onClick={onBack}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-accent transition-colors">
                <ChevronRight size={15} className="rotate-180" /> All State Assemblies
              </button>
            ) : (
              <Link href="/results?tab=state-assembly"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-accent transition-colors">
                <ChevronRight size={15} className="rotate-180" /> All State Assemblies
              </Link>
            )}
            <div className="flex items-center gap-2">
              {embedded ? (
                <>
                  <button type="button" onClick={() => onSelectState?.(prev)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-dim hover:bg-glow transition-colors text-secondary">
                    ← {prev}
                  </button>
                  <button type="button" onClick={() => onSelectState?.(next)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-dim hover:bg-glow transition-colors text-secondary">
                    {next} →
                  </button>
                </>
              ) : (
                <>
                  <Link href={`/results/state-assembly/${assemblySlug(prev)}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-dim hover:bg-glow transition-colors text-secondary">
                    ← {prev}
                  </Link>
                  <Link href={`/results/state-assembly/${assemblySlug(next)}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-dim hover:bg-glow transition-colors text-secondary">
                    {next} →
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 items-start">
            {/* Left: metadata + arc */}
            <div className="card rounded-2xl p-6 flex flex-col gap-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[
                  { label: 'Length of term', value: data.lengthOfTerm },
                  { label: 'Voting system', value: data.votingSystem },
                  { label: 'Last election', value: data.lastElection },
                  { label: 'Next election', value: data.nextElection },
                ].map(m => (
                  <div key={m.label}>
                    <div className="text-[10px] text-muted uppercase tracking-widest mb-0.5">{m.label}</div>
                    <div className="text-xs font-semibold text-primary">{m.value}</div>
                  </div>
                ))}
              </div>
              <ParliamentArc data={data} />
            </div>

            {/* Right: seat breakdown */}
            <div className="flex flex-col gap-4">
              <div className="card rounded-2xl p-5">
                <div className="text-xs text-muted uppercase tracking-widest mb-1">{stateName} — {hasMajority ? 'Majority' : 'Leading'}</div>
                <div className="flex items-end gap-2 mb-3">
                  <span className="font-data text-3xl font-bold text-primary">{lead.seats}</span>
                  <span className="text-sm text-muted mb-1">of {data.totalSeats} seats ({leadPct}%)</span>
                </div>
                <div className={`p-${lead.party} pc-text text-xs font-semibold mb-1`}>
                  {PARTIES[lead.party]?.name} · {lead.party}
                </div>
                <div className="h-2 rounded-full bg-dim overflow-hidden">
                  <div className={`p-${lead.party} pc-bg h-full rounded-full`} style={{ width: `${leadPct}%` }} />
                </div>
                <div className="text-[10px] text-muted mt-1.5">Majority threshold: {data.majority} seats</div>
              </div>

              <div className="card rounded-2xl overflow-hidden">
                <div className="px-4 py-3 border-b border-default text-[10px] font-bold uppercase tracking-widest text-muted">
                  Full Seat Distribution
                </div>
                <div className="divide-y divide-[var(--border-dim)]">
                  {data.seatsDistribution.map((d, i) => (
                    <div key={d.party} className={`flex items-center gap-3 px-4 py-3 transition-colors hover:bg-glow ${i === 0 ? 'bg-glow/50' : ''}`}>
                      <PartyLogo id={d.party} size={32} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-semibold text-primary truncate">{PARTIES[d.party]?.name ?? d.party}</span>
                          <span className="font-data text-sm font-bold text-primary ml-2 shrink-0">{d.seats}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-dim overflow-hidden">
                          <div className={`p-${d.party} pc-bg h-full rounded-full transition-all duration-700`}
                               style={{ width: `${(d.seats / data.totalSeats * 100).toFixed(1)}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Info panels */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="card rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <Landmark size={18} className="text-accent mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-primary mb-2">{stateName} State House of Assembly</div>
                  <p className="text-xs text-secondary leading-relaxed">
                    The {stateName} State House of Assembly is the legislative arm of {stateName} State
                    government. It is made up of {data.totalSeats} members, each elected from a single state
                    constituency for a four-year term. A party needs {data.majority} seats to command a
                    working majority in the chamber.
                  </p>
                </div>
              </div>
            </div>
            <div className="card rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-primary mb-2">Notice</div>
                  <p className="text-xs text-secondary leading-relaxed">
                    Each dot in the chamber represents one state constituency seat. Seat positions are
                    illustrative and do not map to physical chamber locations. Figures reflect announced
                    results and indicate a trend; they are not a declaration.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}