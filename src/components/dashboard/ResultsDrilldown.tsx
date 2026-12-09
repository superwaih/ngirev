'use client';

import { useState, useMemo, type ReactNode } from 'react';
import {
  ChevronRight, ChevronDown, ChevronUp, ArrowLeft, MapPin, TrendingUp,
  Filter, Search, CheckCircle2, Clock, BookOpen, UserCheck, Vote, Percent,
  RotateCcw, Trophy, Building2, Landmark, FileText, ShieldCheck,
} from 'lucide-react';
import { PARTIES } from '@/data/electionData';

/* ─── Types (structurally compatible with each dashboard's local tree) ──── */
export interface PartyResult { code: string; votes: number; }
export interface DrillPU {
  id: string; name: string; results: PartyResult[];
  reported?: boolean; registeredVoters: number; accreditedVoters: number;
  code?: string; status?: string; presidingOfficer?: string;
}
export interface DrillWard {
  id: string; name: string; results: PartyResult[]; pus: DrillPU[];
  registeredVoters: number; accreditedVoters: number;
}
export interface DrillLGA {
  id: string; name: string; results: PartyResult[]; wards: DrillWard[];
  registeredVoters: number; accreditedVoters: number;
}
export interface DrillState {
  id: string; name: string; results: PartyResult[]; lgas: DrillLGA[];
  registeredVoters: number; accreditedVoters: number;
}
export interface DrillElectionType {
  id: string; year: string; title: string; accentColor: string;
  scope: 'national' | 'state'; pctReported: number; states: DrillState[];
}

type Phase = 'national' | 'state' | 'lga' | 'ward' | 'pu';

/* ─── helpers ───────────────────────────────────────────────────────────── */
const fmt = (n: number) => n.toLocaleString('en-NG');
const pct = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(1) : '0.0');
const partyColor = (c: string) => PARTIES[c]?.color ?? '#64748b';
const partyName = (c: string) => PARTIES[c]?.name ?? c;
const partyLogo = (c: string) => PARTIES[c]?.logo;
const sumVotes = (r: PartyResult[]) => r.reduce((s, x) => s + x.votes, 0);
const leadingParty = (r: PartyResult[]): PartyResult =>
  r.length ? r.reduce((a, b) => (a.votes > b.votes ? a : b)) : { code: '', votes: 0 };

function aggregate(results: PartyResult[]): PartyResult[] {
  return results.reduce<PartyResult[]>((acc, r) => {
    const ex = acc.find(x => x.code === r.code);
    if (ex) ex.votes += r.votes; else acc.push({ ...r });
    return acc;
  }, []);
}

/* ─── party logo ────────────────────────────────────────────────────────── */
function PartyLogo({ code, size = 'md' }: { code: string; size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const logo = partyLogo(code);
  const color = partyColor(code);
  const cls = size === 'sm' ? 'w-7 h-7 text-[8px]' : size === 'lg' ? 'w-11 h-11 text-[11px]' : 'w-9 h-9 text-[10px]';
  if (!logo || failed) {
    return (
      <div className={`${cls} rounded-lg flex items-center justify-center shrink-0 font-black text-white leading-none`} style={{ background: color }}>
        {code.slice(0, 4) || '—'}
      </div>
    );
  }
  return (
    <img src={logo} alt={`${code} logo`} onError={() => setFailed(true)}
      className={`${cls} rounded-lg object-contain shrink-0 bg-white border border-dim p-0.5`} />
  );
}

/* ─── party standings (sidebar) ─────────────────────────────────────────── */
function PartyStandings({ results, label, accentColor, leadingLabel }: {
  results: PartyResult[]; label: string; accentColor: string; leadingLabel: string;
}) {
  const total = sumVotes(results);
  const sorted = [...results].sort((a, b) => b.votes - a.votes);
  const max = sorted[0]?.votes ?? 1;
  const top = sorted[0];

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-5">
        <TrendingUp size={15} style={{ color: accentColor }} />
        <h2 className="font-display text-base font-bold text-primary">{label}</h2>
      </div>

      {!top && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
          <Clock size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">No result for this polling unit yet</p>
        </div>
      )}

      <div className="space-y-3">
        {sorted.map((r, i) => {
          const color = partyColor(r.code);
          return (
            <div key={r.code}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  {i === 0 && <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shrink-0" style={{ background: `${color}22`, color }}>Lead</span>}
                  <PartyLogo code={r.code} size="sm" />
                  <span className="text-xs font-bold text-primary truncate">{partyName(r.code)}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-primary">{fmt(r.votes)}</span>
                  <span className="text-xs text-muted ml-1.5">({pct(r.votes, total)}%)</span>
                </div>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden bg-dim">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(r.votes / max) * 100}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>

      {top && (
        <div className="mt-5 pt-4 border-t border-dim">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">{leadingLabel}</p>
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: `${partyColor(top.code)}12`, border: `1px solid ${partyColor(top.code)}28` }}>
            <PartyLogo code={top.code} size="md" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-primary truncate">{partyName(top.code)}</p>
              <p className="text-lg font-black" style={{ color: partyColor(top.code) }}>{fmt(top.votes)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── voter stats + distribution panel ──────────────────────────────────── */
function DetailPanel({ registeredVoters, accreditedVoters, results, accentColor, inset = true }: {
  registeredVoters: number; accreditedVoters: number; results: PartyResult[]; accentColor: string; inset?: boolean;
}) {
  const total = sumVotes(results);
  const sorted = [...results].sort((a, b) => b.votes - a.votes);
  const maxVotes = sorted[0]?.votes ?? 1;
  const turnout = pct(accreditedVoters, registeredVoters);
  const voteRate = pct(total, accreditedVoters);

  const stats = [
    { icon: BookOpen, label: 'Registered', value: fmt(registeredVoters), sub: 'Total on register' },
    { icon: UserCheck, label: 'Accredited', value: fmt(accreditedVoters), sub: `${turnout}% of registered` },
    { icon: Vote, label: 'Valid Votes', value: fmt(total), sub: `${voteRate}% of accredited` },
    { icon: Percent, label: 'Turnout', value: `${turnout}%`, sub: '' },
  ];

  return (
    <div className={`rounded-xl overflow-hidden border border-dim ${inset ? 'bg-card' : ''}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-dim">
        {stats.map(s => (
          <div key={s.label} className="p-3 sm:p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <s.icon size={12} className={s.label === 'Valid Votes' ? 'text-blue-500' : s.label === 'Turnout' ? 'text-amber-500' : 'text-muted'}
                style={s.label === 'Accredited' ? { color: accentColor } : undefined} />
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
            </div>
            <p className="text-base sm:text-lg font-black text-primary">{s.value}</p>
            {s.label === 'Turnout'
              ? <div className="mt-1.5 h-1 rounded-full bg-dim overflow-hidden w-16"><div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(parseFloat(turnout), 100)}%` }} /></div>
              : s.sub && <p className="text-[10px] mt-0.5" style={s.label === 'Accredited' ? { color: accentColor } : undefined}>
                  <span className={s.label === 'Valid Votes' ? 'text-blue-500' : 'text-muted'}>{s.sub}</span>
                </p>}
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-dim bg-card">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Party Vote Distribution</p>
        <div className="space-y-2.5">
          {sorted.map((r, i) => (
            <div key={r.code} className="flex items-center gap-2.5">
              <span className="w-12 text-center text-[10px] font-black px-1.5 py-1 rounded text-white shrink-0" style={{ background: partyColor(r.code) }}>{r.code}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1 gap-2">
                  <span className="text-[11px] text-muted truncate hidden sm:inline">{partyName(r.code)}</span>
                  <span className="text-xs font-bold text-primary shrink-0">{fmt(r.votes)} <span className="text-muted font-normal">({pct(r.votes, total)}%)</span></span>
                </div>
                <div className="h-2 rounded-full overflow-hidden bg-dim">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(r.votes / maxVotes) * 100}%`, background: partyColor(r.code) }} />
                </div>
              </div>
              {i === 0 && <span className="text-[9px] font-black uppercase text-white px-1.5 py-0.5 rounded shrink-0" style={{ background: partyColor(r.code) }}>1st</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── expandable drill row ──────────────────────────────────────────────── */
function DrillRow({ id, name, subLabel, results, registeredVoters, accreditedVoters, reported, drillLabel, onDrill, expandedId, setExpandedId, accentColor }: {
  id: string; name: string; subLabel?: string; results: PartyResult[];
  registeredVoters: number; accreditedVoters: number; reported?: boolean;
  drillLabel?: string; onDrill?: () => void;
  expandedId: string | null; setExpandedId: (id: string | null) => void;
  accentColor: string;
}) {
  const isOpen = expandedId === id;
  const total = sumVotes(results);
  const top = leadingParty(results);
  const top3 = [...results].sort((a, b) => b.votes - a.votes).slice(0, 3);

  return (
    <>
      <button onClick={() => setExpandedId(isOpen ? null : id)}
        className="w-full min-h-[40px] flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 border-b border-dim hover:bg-dim transition-colors text-left group">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[10px] font-black text-white shrink-0" style={{ background: top.code ? partyColor(top.code) : '#64748b' }}>{top.code || '—'}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-primary truncate">{name}</p>
          {subLabel && <p className="text-xs text-muted mt-0.5 truncate">{subLabel}</p>}
          <div className="flex gap-0.5 mt-1.5 h-1 rounded overflow-hidden w-24">
            {top3.map(r => <div key={r.code} className="rounded-sm" style={{ flex: r.votes, background: partyColor(r.code), opacity: 0.9 }} />)}
          </div>
        </div>
        <div className="text-right shrink-0 mr-1">
          <p className="text-sm font-bold text-primary">{fmt(total)}</p>
          <p className="text-[10px] text-muted">votes</p>
          {reported !== undefined && (
            <span className={`text-[10px] font-bold flex items-center justify-end gap-0.5 mt-0.5 ${reported ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {reported ? <CheckCircle2 size={9} /> : <Clock size={9} />}{reported ? 'Reported' : 'Pending'}
            </span>
          )}
        </div>
        <div className="shrink-0">{isOpen ? <ChevronUp size={16} style={{ color: accentColor }} /> : <ChevronDown size={16} className="text-muted group-hover:text-primary" />}</div>
      </button>

      {isOpen && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-b border-dim bg-dim">
          <DetailPanel registeredVoters={registeredVoters} accreditedVoters={accreditedVoters} results={results} accentColor={accentColor} />
          {drillLabel && onDrill && (
            <div className="flex justify-end mt-3">
              <button onClick={onDrill} className="flex items-center gap-2 min-h-[40px] text-xs font-bold px-4 py-2.5 rounded-lg text-white transition-all hover:brightness-110" style={{ background: accentColor }}>
                {drillLabel} <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/* ─── main drill-down explorer ──────────────────────────────────────────── */
export default function ResultsDrilldown({ electionType, onExit, badgeLabel = 'LIVE', leadingLabel = 'Currently Leading', provenanceNote, actions }: {
  electionType: DrillElectionType;
  onExit: () => void;
  badgeLabel?: string;
  leadingLabel?: string;
  provenanceNote: string;
  actions?: ReactNode;
}) {
  const et = electionType;
  const accentColor = et.accentColor;
  const stateLevel = et.scope === 'state';

  const [phase, setPhase] = useState<Phase>('national');
  const [selState, setSelState] = useState<DrillState | null>(null);
  const [selLGA, setSelLGA] = useState<DrillLGA | null>(null);
  const [selWard, setSelWard] = useState<DrillWard | null>(null);
  const [selPU, setSelPU] = useState<DrillPU | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const goNational = () => { setPhase('national'); setSelState(null); setSelLGA(null); setSelWard(null); setSelPU(null); setExpandedId(null); setQuery(''); };
  const goState = (s: DrillState) => { setSelState(s); setSelLGA(null); setSelWard(null); setSelPU(null); setPhase('state'); setExpandedId(null); setQuery(''); };
  const goLGA = (l: DrillLGA) => { setSelLGA(l); setSelWard(null); setSelPU(null); setPhase('lga'); setExpandedId(null); setQuery(''); };
  const goWard = (w: DrillWard) => { setSelWard(w); setSelPU(null); setPhase('ward'); setExpandedId(null); setQuery(''); };
  const goPU = (p: DrillPU) => { setSelPU(p); setPhase('pu'); setExpandedId(null); };

  const stateOptions = et.states;
  const lgaOptions = selState?.lgas ?? [];
  const wardOptions = selLGA?.wards ?? [];
  const puOptions = selWard?.pus ?? [];

  const currentResults = useMemo(() => (
    phase === 'national' ? aggregate(et.states.flatMap(s => s.results))
      : phase === 'state' ? selState!.results
      : phase === 'lga' ? selLGA!.results
      : phase === 'ward' ? selWard!.results
      : selPU!.results
  ), [phase, et, selState, selLGA, selWard, selPU]);
  const totalShown = sumVotes(currentResults);

  const stateList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? stateOptions.filter(s => s.name.toLowerCase().includes(q)) : stateOptions;
  }, [query, stateOptions]);
  const lgaList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? lgaOptions.filter(l => l.name.toLowerCase().includes(q)) : lgaOptions;
  }, [query, lgaOptions]);
  const wardList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? wardOptions.filter(w => w.name.toLowerCase().includes(q)) : wardOptions;
  }, [query, wardOptions]);
  const puFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? puOptions.filter(p => p.name.toLowerCase().includes(q)) : puOptions;
  }, [query, puOptions]);

  const breadcrumbs: { label: string; onClick?: () => void }[] = [
    { label: 'Elections', onClick: onExit },
    { label: et.title, onClick: phase !== 'national' ? goNational : undefined },
    ...(selState ? [{ label: selState.name, onClick: phase !== 'state' ? () => goState(selState) : undefined }] : []),
    ...(selLGA ? [{ label: selLGA.name, onClick: phase !== 'lga' ? () => goLGA(selLGA) : undefined }] : []),
    ...(selWard ? [{ label: selWard.name, onClick: phase !== 'ward' ? () => goWard(selWard) : undefined }] : []),
    ...(selPU ? [{ label: selPU.name }] : []),
  ];

  const title = phase === 'national' ? (stateLevel ? 'Select a State' : 'National Overview')
    : phase === 'state' ? selState!.name
    : phase === 'lga' ? `${selState!.name} – ${selLGA!.name}`
    : phase === 'ward' ? `${selLGA!.name} – ${selWard!.name}`
    : `${selWard!.name} – ${selPU!.name}`;
  const subtitle = phase === 'national' ? (stateLevel ? 'Choose a state to view its result' : 'All 36 States + FCT')
    : phase === 'state' ? `${selState!.lgas.length} Local Government Areas`
    : phase === 'lga' ? `${selLGA!.wards.length} Electoral Wards`
    : phase === 'ward' ? `${selWard!.pus.length} Polling Units`
    : `Polling Unit · ${selLGA!.name} LGA`;

  const goBack = () => {
    if (phase === 'pu') goWard(selWard!);
    else if (phase === 'ward') goLGA(selLGA!);
    else if (phase === 'lga') goState(selState!);
    else if (phase === 'state') goNational();
    else onExit();
  };

  const resetActive = phase !== 'national' || query.trim() !== '';

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1200px] mx-auto">

      {/* breadcrumb */}
      <nav className="flex items-center gap-1.5 flex-wrap mb-5 text-xs">
        {breadcrumbs.map((b, i) => (
          <div key={`${b.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={12} className="text-muted" />}
            {b.onClick
              ? <button onClick={b.onClick} className="font-semibold hover:underline" style={{ color: accentColor }}>{b.label}</button>
              : <span className="font-semibold text-primary">{b.label}</span>}
          </div>
        ))}
      </nav>

      {/* title row */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <button onClick={goBack} className="w-10 h-10 sm:w-8 sm:h-8 -ml-1 sm:ml-0 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition-colors">
              <ArrowLeft size={17} />
            </button>
            <span className="flex h-5 rounded overflow-hidden w-6 shadow-sm">
              <span className="flex-1" style={{ background: '#008751' }} /><span className="flex-1 bg-white" /><span className="flex-1" style={{ background: '#008751' }} />
            </span>
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border" style={{ background: `${accentColor}18`, color: accentColor, borderColor: `${accentColor}30` }}>
              <Building2 size={11} /> {et.year} {et.title}
            </span>
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
              </span>
              {badgeLabel}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-primary leading-tight">{title}</h1>
          <p className="text-sm text-muted mt-1 flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1"><MapPin size={12} /> {subtitle}</span>
          </p>
        </div>

        {/* reporting card */}
        <div className="card p-4 lg:min-w-[190px] shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5">PUs Reported</p>
          <p className="font-display text-2xl font-black" style={{ color: accentColor }}>{et.pctReported}%</p>
          <div className="mt-2 h-1.5 rounded-full bg-dim overflow-hidden"><div className="h-full rounded-full" style={{ width: `${et.pctReported}%`, background: accentColor }} /></div>
          <p className="text-xs text-muted mt-1.5">{fmt(totalShown)} votes counted</p>
        </div>
      </div>

      {/* engagement / winner bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5 p-3 rounded-2xl card">
        <p className="text-xs text-muted flex items-center gap-1.5 min-w-0">
          <Trophy size={13} className="shrink-0" style={{ color: accentColor }} />
          <span className="truncate">{currentResults.length > 0
            ? <>Leading: <span className="font-bold text-primary">{partyName(leadingParty(currentResults).code)}</span></>
            : <span className="font-bold text-primary">Awaiting result</span>}</span>
        </p>
        {actions}
      </div>

      {/* filters */}
      <div className="card p-3 sm:p-4 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-muted uppercase tracking-wider shrink-0"><Filter size={13} /> Filter</div>
        <div className="relative flex-1 min-w-[140px] max-w-[200px]">
          <select value={selState?.id ?? ''} onChange={e => { const s = stateOptions.find(x => x.id === e.target.value); if (s) goState(s); else goNational(); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All States</option>
            {stateOptions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <div className={`relative flex-1 min-w-[140px] max-w-[210px] transition-opacity ${selState ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
          <select value={selLGA?.id ?? ''} onChange={e => { const l = lgaOptions.find(x => x.id === e.target.value); if (l) goLGA(l); else if (selState) goState(selState); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All LGAs</option>
            {lgaOptions.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <div className={`relative flex-1 min-w-[140px] max-w-[210px] transition-opacity ${selLGA ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
          <select value={selWard?.id ?? ''} onChange={e => { const w = wardOptions.find(x => x.id === e.target.value); if (w) goWard(w); else if (selLGA) goLGA(selLGA); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All Wards</option>
            {wardOptions.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <div className={`relative flex-1 min-w-[140px] max-w-[230px] transition-opacity ${selWard ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
          <select value={selPU?.id ?? ''} onChange={e => { const p = puOptions.find(x => x.id === e.target.value); if (p) goPU(p); else if (selWard) goWard(selWard); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All Polling Units</option>
            {puOptions.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <button type="button" onClick={goNational} disabled={!resetActive}
          className={`ml-auto flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-2 border transition-colors shrink-0 ${resetActive ? 'text-primary border-dim hover:bg-dim cursor-pointer' : 'text-muted border-dim opacity-50 cursor-not-allowed'}`}>
          <RotateCcw size={13} /> Reset
        </button>
      </div>

      {/* main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* standings sidebar */}
        <div className="lg:col-span-1 lg:sticky lg:top-4 lg:self-start space-y-4">
          <PartyStandings results={currentResults} label={phase === 'state' ? 'State Party Standings' : 'Party Standings'} accentColor={accentColor} leadingLabel={leadingLabel} />

          {phase !== 'pu' && (
            <div className="card p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Voter Statistics</p>
              {(() => {
                const reg = phase === 'national' ? et.states.reduce((s, x) => s + x.registeredVoters, 0)
                  : phase === 'state' ? selState!.registeredVoters
                  : phase === 'lga' ? selLGA!.registeredVoters
                  : selWard!.registeredVoters;
                const acc = phase === 'national' ? et.states.reduce((s, x) => s + x.accreditedVoters, 0)
                  : phase === 'state' ? selState!.accreditedVoters
                  : phase === 'lga' ? selLGA!.accreditedVoters
                  : selWard!.accreditedVoters;
                const rows = [
                  { label: 'Registered', value: fmt(reg) },
                  { label: 'Accredited', value: fmt(acc) },
                  { label: 'Valid Votes', value: fmt(totalShown) },
                  { label: 'Turnout', value: `${pct(acc, reg)}%` },
                  ...(phase === 'ward' ? [{ label: 'Polling Units', value: fmt(selWard!.pus.length) }] : []),
                ];
                return (
                  <div className="space-y-2">
                    {rows.map(r => (
                      <div key={r.label} className="flex items-center justify-between text-sm">
                        <span className="text-muted">{r.label}</span>
                        <span className="font-bold text-primary">{r.value}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* drill panel */}
        <div className="lg:col-span-2">
          {phase !== 'pu' ? (
            <div className="card overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-dim flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-primary">
                    {phase === 'national' ? (stateLevel ? 'Select a State' : 'Results by State')
                      : phase === 'state' ? `LGAs in ${selState!.name}`
                      : phase === 'lga' ? `Wards in ${selLGA!.name}`
                      : `Polling Units in ${selWard!.name}`}
                  </h2>
                  <p className="text-xs text-muted mt-0.5">Tap any row to see the vote breakdown{phase === 'national' ? ' · then drill into its LGAs' : phase === 'state' ? ' · then drill into its wards' : phase === 'lga' ? ' · then drill into its polling units' : ' · then open the full polling-unit result'}</p>
                </div>
                <div className="relative w-full sm:w-auto sm:min-w-[200px]">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input value={query} onChange={e => setQuery(e.target.value)}
                    placeholder={phase === 'national' ? 'Search states…' : phase === 'state' ? 'Search LGAs…' : phase === 'lga' ? 'Search wards…' : 'Search polling units…'}
                    className="input-field text-xs py-2 pl-8 w-full" />
                </div>
              </div>

              <div>
                {phase === 'national' && stateList.map(s => (
                  <DrillRow key={s.id} id={s.id} name={s.name} subLabel={`${s.lgas.length} LGAs`}
                    results={s.results} registeredVoters={s.registeredVoters} accreditedVoters={s.accreditedVoters}
                    drillLabel={`View LGAs in ${s.name}`} onDrill={() => goState(s)}
                    expandedId={expandedId} setExpandedId={setExpandedId} accentColor={accentColor} />
                ))}
                {phase === 'state' && lgaList.map(l => (
                  <DrillRow key={l.id} id={l.id} name={l.name} subLabel={`${l.wards.length} wards`}
                    results={l.results} registeredVoters={l.registeredVoters} accreditedVoters={l.accreditedVoters}
                    drillLabel={`View Wards in ${l.name}`} onDrill={() => goLGA(l)}
                    expandedId={expandedId} setExpandedId={setExpandedId} accentColor={accentColor} />
                ))}
                {phase === 'lga' && wardList.map(w => (
                  <DrillRow key={w.id} id={w.id} name={w.name} subLabel={`${w.pus.length} polling units`}
                    results={w.results} registeredVoters={w.registeredVoters} accreditedVoters={w.accreditedVoters}
                    drillLabel={`View Polling Units in ${w.name}`} onDrill={() => goWard(w)}
                    expandedId={expandedId} setExpandedId={setExpandedId} accentColor={accentColor} />
                ))}
                {phase === 'ward' && puFiltered.map(p => (
                  <DrillRow key={p.id} id={p.id} name={p.name} subLabel="Tap to open polling-unit result"
                    results={p.results} registeredVoters={p.registeredVoters} accreditedVoters={p.accreditedVoters} reported={p.reported}
                    drillLabel={`Open ${p.name} result`} onDrill={() => goPU(p)}
                    expandedId={expandedId} setExpandedId={setExpandedId} accentColor={accentColor} />
                ))}
                {((phase === 'national' && stateList.length === 0) || (phase === 'state' && lgaList.length === 0) || (phase === 'lga' && wardList.length === 0) || (phase === 'ward' && puFiltered.length === 0)) && (
                  <div className="py-12 text-center text-sm text-muted">No matches found.</div>
                )}
              </div>

              <div className="p-4 border-t border-dim flex items-center justify-between text-xs text-muted">
                <span>{phase === 'national' ? `${stateOptions.length} states` : phase === 'state' ? `${lgaOptions.length} LGAs` : phase === 'lga' ? `${wardOptions.length} wards` : `${puOptions.length} polling units`}</span>
                <span className="font-bold text-primary">{fmt(totalShown)} total votes</span>
              </div>
            </div>
          ) : (
            /* polling unit = deepest level (stop here) */
            <div className="space-y-4">
              <div className="card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold text-primary">{selPU!.name}</h2>
                    <p className="text-xs text-muted mt-0.5">{selLGA!.name} · {selWard!.name}{selPU!.code ? ` · PU ${selPU!.code}` : ''}</p>
                  </div>
                  <span className={`text-[11px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-full ${selPU!.reported ? 'bg-green-500/12 text-green-600 dark:text-green-400' : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'}`}>
                    {selPU!.reported ? <CheckCircle2 size={11} /> : <Clock size={11} />}{selPU!.reported ? 'Reported' : 'Pending'}
                  </span>
                </div>

                {(selPU!.status || selPU!.presidingOfficer) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                    {selPU!.presidingOfficer && (
                      <div className="flex items-center gap-2.5 rounded-xl border border-dim bg-card px-3 py-2.5">
                        <UserCheck size={15} className="shrink-0" style={{ color: accentColor }} />
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Presiding Officer</p>
                          <p className="text-xs font-semibold text-primary truncate">{selPU!.presidingOfficer}</p>
                        </div>
                      </div>
                    )}
                    {selPU!.status && (
                      <div className="flex items-center gap-2.5 rounded-xl border border-dim bg-card px-3 py-2.5">
                        <FileText size={15} className="shrink-0" style={{ color: accentColor }} />
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Result Sheet</p>
                          <p className="text-xs font-semibold text-primary truncate">{selPU!.status}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {selPU!.reported ? (
                  <DetailPanel registeredVoters={selPU!.registeredVoters} accreditedVoters={selPU!.accreditedVoters} results={selPU!.results} accentColor={accentColor} inset={false} />
                ) : (
                  <div className="rounded-xl overflow-hidden border border-dim">
                    <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-dim">
                      {[
                        { icon: BookOpen, label: 'Registered', value: fmt(selPU!.registeredVoters), sub: 'Total on register' },
                        { icon: UserCheck, label: 'Accredited', value: '—', sub: 'Awaiting upload' },
                        { icon: Vote, label: 'Valid Votes', value: '—', sub: 'Awaiting upload' },
                        { icon: Percent, label: 'Turnout', value: '—', sub: '' },
                      ].map(s => (
                        <div key={s.label} className="p-3 sm:p-4">
                          <div className="flex items-center gap-1.5 mb-1">
                            <s.icon size={12} className={s.label === 'Registered' ? 'text-muted' : 'text-muted/60'} />
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
                          </div>
                          <p className={`text-base sm:text-lg font-black ${s.label === 'Registered' ? 'text-primary' : 'text-muted'}`}>{s.value}</p>
                          {s.sub && <p className="text-[10px] mt-0.5 text-muted">{s.sub}</p>}
                        </div>
                      ))}
                    </div>
                    <div className="p-6 sm:p-8 border-t border-dim bg-card flex flex-col items-center text-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-amber-500/12">
                        <Clock size={20} className="text-amber-500" />
                      </div>
                      <p className="font-display text-base sm:text-lg font-black text-primary">No Result for This Polling Unit Yet</p>
                      <p className="text-xs sm:text-[13px] text-muted max-w-md leading-relaxed">
                        This polling unit&apos;s result has not been verified and published yet. Its{' '}
                        <span className="font-bold text-primary">{fmt(selPU!.registeredVoters)}</span> registered voters are shown above;
                        accredited voters and the party vote breakdown will appear here once an eyewitness report is approved.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* polling-unit sibling navigation */}
              <div className="card p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3 flex items-center gap-1.5"><Landmark size={12} style={{ color: accentColor }} /> Other polling units in {selWard!.name}</p>
                <div className="flex flex-wrap gap-2 max-h-[180px] overflow-y-auto pr-1 -mr-1">
                  {selWard!.pus.map(p => (
                    <button key={p.id} onClick={() => goPU(p)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors"
                      style={p.id === selPU!.id ? { background: accentColor, color: '#fff', borderColor: accentColor } : { borderColor: 'var(--border)' }}>
                      {p.name}
                    </button>
                  ))}
                </div>
                <button onClick={() => goWard(selWard!)} className="mt-4 flex items-center gap-1.5 text-xs font-bold hover:underline" style={{ color: accentColor }}>
                  <ArrowLeft size={13} /> Back to {selWard!.name} polling units
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* provenance */}
      <div className="mt-8 rounded-2xl border border-dim bg-card p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${accentColor}14` }}>
          <ShieldCheck size={17} style={{ color: accentColor }} />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-0.5">About these results</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">{provenanceNote}</p>
        </div>
      </div>
    </div>
  );
}
