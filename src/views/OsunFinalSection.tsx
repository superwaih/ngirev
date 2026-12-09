'use client';

/**
 * Osun 2026 — LIVE results section, mirroring the Ekiti 2026 final-results
 * layout 1:1 (title row + PUs-reported card, winner/engagement bar, filter
 * dropdowns, State Party Standings sidebar, drill-down State → LGA → Ward →
 * PU with Form EC8A slots).
 *
 * Figures come from ERAD's verified polling-unit feed via /api/osun-results
 * (polled every 60s) merged over the real INEC geography. Until Osun sheets
 * start arriving, every polling unit is Pending and "PUs Reported" is 0%.
 */

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  ChevronRight, ChevronDown, ChevronUp, ArrowLeft, MapPin, TrendingUp,
  Filter, Search, CheckCircle2, Clock, BookOpen, UserCheck,
  Vote, Percent, Crown, Share2, Eye, Heart, Trophy, Building2,
  RotateCcw, Landmark, Loader2, ShieldAlert, AlertTriangle,
} from 'lucide-react';
import { PARTIES } from '../data/electionData';
import { sumVotes, leadingParty, QUALITY_FLAG_META, type EkPartyResult, type EkLGA, type EkWard, type EkPU } from '../data/ekitiResults';
import { Ec8aCrossCheck } from '../components/ekiti/Ec8aCrossCheck';
import ShareReportModal, { type ShareReport } from '../components/ekiti/ShareReportModal';
import { ResultSheetModal, useOsunSheets } from '../components/ekiti/ResultSheetViewer';
import { buildOsunFinal, buildWardPus, OSUN_FINAL_META, type OsunPuRow } from '../data/osunFinal';
import { aggregateOsunLive, type OsunLiveAgg } from '../data/osunLive';
import type { EradRecord } from '../data/ekitiLive';
import type { OsunStateTree } from '../data/osunRace';

/* ─── helpers ───────────────────────────────────────────────────────────── */
const fmt = (n: number) => n.toLocaleString('en-NG');
const pct = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(1) : '0.0');
const partyColor = (c: string) => PARTIES[c]?.color ?? '#64748b';
const partyName = (c: string) => PARTIES[c]?.name ?? c;
const partyLogo = (c: string) => PARTIES[c]?.logo;
const OSUN_DECLARATION_DATE = 'Sunday, 16 August 2026';

type Phase = 'state' | 'lga' | 'ward' | 'pu';

/* ─── party logo ────────────────────────────────────────────────────────── */
function PartyLogo({ code, size = 'md' }: { code: string; size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const logo = partyLogo(code);
  const color = partyColor(code);
  const cls = size === 'sm' ? 'w-7 h-7 text-[8px]' : size === 'lg' ? 'w-11 h-11 text-[11px]' : 'w-9 h-9 text-[10px]';
  if (!logo || failed) {
    return (
      <div className={`${cls} rounded-lg flex items-center justify-center shrink-0 font-black text-white leading-none`} style={{ background: color }}>
        {code.slice(0, 4)}
      </div>
    );
  }
  return (
    <img src={logo} alt={`${code} logo`} onError={() => setFailed(true)}
      className={`${cls} rounded-lg object-contain shrink-0 bg-white border border-dim p-0.5`} />
  );
}

/* ─── engagement bar (share · views · like) ─────────────────────────────── */
function EngagementBar({ pageKey, baseViews, baseLikes, report }: {
  pageKey: string; baseViews: number; baseLikes: number; report: ShareReport;
}) {
  const [views, setViews] = useState(baseViews);
  const [likes, setLikes] = useState(baseLikes);
  const [liked, setLiked] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    const vKey = `osun-views-${pageKey}`;
    const seen = sessionStorage.getItem(vKey);
    const bump = seen ? 0 : 1;
    if (!seen) sessionStorage.setItem(vKey, '1');
    setViews(baseViews + bump);

    const lKey = `osun-like-${pageKey}`;
    const isLiked = localStorage.getItem(lKey) === '1';
    setLiked(isLiked);
    setLikes(baseLikes + (isLiked ? 1 : 0));
  }, [pageKey, baseViews, baseLikes]);

  const toggleLike = useCallback(() => {
    const lKey = `osun-like-${pageKey}`;
    setLiked(prev => {
      const next = !prev;
      if (next) localStorage.setItem(lKey, '1'); else localStorage.removeItem(lKey);
      setLikes(baseLikes + (next ? 1 : 0));
      return next;
    });
  }, [pageKey, baseLikes]);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <button onClick={() => setShareModalOpen(true)}
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-secondary bg-card border border-dim hover:border-accent hover:text-accent transition-colors">
        <Share2 size={14} /> <span className="hidden xs:inline">Share</span>
      </button>

      <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-muted bg-card border border-dim" title="Page views">
        <Eye size={14} /> {fmt(views)} <span className="hidden sm:inline font-medium text-muted/80">views</span>
      </div>

      <button onClick={toggleLike}
        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
          liked ? 'bg-rose-500/12 border-rose-500/35 text-rose-500' : 'bg-card border-dim text-secondary hover:border-rose-400 hover:text-rose-500'
        }`}>
        <Heart size={14} className={liked ? 'fill-rose-500' : ''} /> {fmt(likes)}
      </button>

      <ShareReportModal open={shareModalOpen} onClose={() => setShareModalOpen(false)} report={report} />
    </div>
  );
}

/* ─── party standings (sidebar) ─────────────────────────────────────────── */
function PartyStandings({ results, label, completion = 0, declared = false }: { results: EkPartyResult[]; label: string; completion?: number; declared?: boolean }) {
  const total = sumVotes(results);
  const sorted = [...results].sort((a, b) => b.votes - a.votes);
  const max = sorted[0]?.votes ?? 1;
  const top = sorted[0];

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-5">
        <TrendingUp size={15} className="text-accent" />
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
                  <span className="text-sm font-bold text-primary font-data">{fmt(r.votes)}</span>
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
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">{declared ? 'Declared Winner' : completion >= 85 ? 'Winner' : 'Currently Leading'}</p>
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: `${partyColor(top.code)}12`, border: `1px solid ${partyColor(top.code)}28` }}>
            <PartyLogo code={top.code} size="md" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-primary truncate">{partyName(top.code)}</p>
              <p className="text-lg font-black font-data" style={{ color: partyColor(top.code) }}>{fmt(top.votes)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── voter stats + distribution panel ──────────────────────────────────── */
function DetailPanel({ registeredVoters, accreditedVoters, results, inset = true, turnoutOverride, accreditedUnknown = false }: {
  registeredVoters: number; accreditedVoters: number; results: EkPartyResult[]; inset?: boolean; turnoutOverride?: number; accreditedUnknown?: boolean;
}) {
  const total = sumVotes(results);
  const sorted = [...results].sort((a, b) => b.votes - a.votes);
  const maxVotes = sorted[0]?.votes ?? 1;
  const turnout = accreditedUnknown ? '0' : turnoutOverride !== undefined ? turnoutOverride.toFixed(1) : pct(accreditedVoters, registeredVoters);
  const voteRate = pct(total, accreditedVoters);

  const stats = accreditedUnknown ? [
    // Accredited box on the EC8A sheet was blank/unreadable — never show 0.
    { icon: BookOpen, tint: 'text-muted', label: 'Registered', value: fmt(registeredVoters), sub: 'Total on register' },
    { icon: UserCheck, tint: 'text-accent', label: 'Accredited', value: '—', sub: 'Not readable on sheet' },
    { icon: Vote, tint: 'text-blue-500', label: 'Valid Votes', value: fmt(total), sub: 'From party figures' },
    { icon: Percent, tint: 'text-amber-500', label: 'Turnout', value: '—', sub: '' },
  ] : [
    { icon: BookOpen, tint: 'text-muted', label: 'Registered', value: fmt(registeredVoters), sub: 'Total on register' },
    { icon: UserCheck, tint: 'text-accent', label: 'Accredited', value: fmt(accreditedVoters), sub: `${turnout}% of registered` },
    { icon: Vote, tint: 'text-blue-500', label: 'Valid Votes', value: fmt(total), sub: `${voteRate}% of accredited` },
    { icon: Percent, tint: 'text-amber-500', label: 'Turnout', value: `${turnout}%`, sub: '' },
  ];

  return (
    <div className={`rounded-xl overflow-hidden border border-dim ${inset ? 'bg-card' : ''}`}>
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-dim">
        {stats.map(s => (
          <div key={s.label} className="p-3 sm:p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <s.icon size={12} className={s.tint} />
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
            </div>
            <p className="text-base sm:text-lg font-black text-primary font-data">{s.value}</p>
            {s.label === 'Turnout'
              ? <div className="mt-1.5 h-1 rounded-full bg-dim overflow-hidden w-16"><div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(parseFloat(turnout), 100)}%` }} /></div>
              : s.sub && <p className={`text-[10px] mt-0.5 ${s.label === 'Accredited' ? 'text-accent' : s.label === 'Valid Votes' ? 'text-blue-500' : 'text-muted'}`}>{s.sub}</p>}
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
                  <span className="text-xs font-bold text-primary shrink-0 font-data">{fmt(r.votes)} <span className="text-muted font-normal">({pct(r.votes, total)}%)</span></span>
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
function DrillRow({ id, name, subLabel, results, registeredVoters, accreditedVoters, reported, drillLabel, onDrill, expandedId, setExpandedId, turnoutOverride }: {
  id: string; name: string; subLabel: string; results: EkPartyResult[];
  registeredVoters: number; accreditedVoters: number; reported: boolean;
  drillLabel?: string; onDrill?: () => void;
  expandedId: string | null; setExpandedId: (id: string | null) => void;
  turnoutOverride?: number;
}) {
  const isOpen = expandedId === id;
  const total = sumVotes(results);
  const top = leadingParty(results);
  const top3 = [...results].sort((a, b) => b.votes - a.votes).slice(0, 3);

  return (
    <>
      <button onClick={() => setExpandedId(isOpen ? null : id)}
        className="w-full flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 border-b border-dim hover:bg-glow transition-colors text-left group">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[10px] font-black text-white shrink-0" style={{ background: top.code ? partyColor(top.code) : '#64748b' }}>{top.code || '—'}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-primary truncate">{name}</p>
          <p className="text-xs text-muted mt-0.5 truncate">{subLabel}</p>
          <div className="flex gap-0.5 mt-1.5 h-1 rounded overflow-hidden w-24">
            {top3.map(r => <div key={r.code} className="rounded-sm" style={{ flex: r.votes, background: partyColor(r.code), opacity: 0.9 }} />)}
          </div>
        </div>
        <div className="text-right shrink-0 mr-1">
          <p className="text-sm font-bold text-primary font-data">{fmt(total)}</p>
          <p className="text-[10px] text-muted">votes</p>
          <span className={`text-[10px] font-bold flex items-center justify-end gap-0.5 mt-0.5 ${reported ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {reported ? <CheckCircle2 size={9} /> : <Clock size={9} />}{reported ? 'Reported' : 'Pending'}
          </span>
        </div>
        <div className="shrink-0">{isOpen ? <ChevronUp size={16} className="text-accent" /> : <ChevronDown size={16} className="text-muted group-hover:text-primary" />}</div>
      </button>

      {isOpen && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-b border-dim bg-glow/40">
          <DetailPanel registeredVoters={registeredVoters} accreditedVoters={accreditedVoters} results={results} turnoutOverride={turnoutOverride} />
          {drillLabel && onDrill && (
            <div className="flex justify-end mt-3">
              <button onClick={onDrill} className="flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-lg bg-accent text-white hover:bg-accent/90 transition-colors">
                {drillLabel} <ChevronRight size={13} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/* ─── main section ──────────────────────────────────────────────────────── */
export default function OsunFinalSection({ tree, initialLga }: { tree: OsunStateTree; initialLga?: string }) {
  /* live verified-feed records (polled every 60s) merged over the geography */
  const [live, setLive] = useState<OsunLiveAgg | null>(null);
  const [liveAt, setLiveAt] = useState<Date | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch('/api/osun-results')
        .then(r => { if (!r.ok) throw new Error(); return r.json(); })
        .then((d: { records: EradRecord[]; fetchedAt: string }) => {
          if (!alive || !Array.isArray(d.records)) return;
          setLive(aggregateOsunLive(d.records));
          setLiveAt(new Date(d.fetchedAt));
        })
        .catch((e) => { console.error('osun live fetch failed', e); });
    };
    load();
    const t = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const { state, livePusByWard } = useMemo(() => buildOsunFinal(tree, live), [tree, live]);

  const [phase, setPhase] = useState<Phase>('state');
  const [lga, setLga] = useState<EkLGA | null>(null);
  const [ward, setWard] = useState<EkWard | null>(null);
  const [pu, setPu] = useState<EkPU | null>(null);

  // INEC Form EC8A sheets (pu code → image URL) from ERAD's download ledger.
  const { sheets, loading: sheetsLoading, error: sheetsError } = useOsunSheets();
  const [sheetOpen, setSheetOpen] = useState(false);
  // Never carry an open sheet viewer across polling units.
  useEffect(() => { setSheetOpen(false); }, [pu?.code]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  /* lazily-loaded real PU registry rows per ward; live results merged in */
  const [puRows, setPuRows] = useState<Record<string, OsunPuRow[]>>({});
  const [puError, setPuError] = useState(false);
  const wardKey = lga && ward ? `${lga.id}:${ward.id}` : null; // ward ids repeat across LGAs
  useEffect(() => {
    if (!lga || !ward || !wardKey || puRows[wardKey]) return;
    let alive = true;
    setPuError(false);
    fetch(`/api/osun-pus?lga=${lga.id}&ward=${ward.id}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d: { pus: OsunPuRow[] }) => {
        if (alive) setPuRows(prev => ({ ...prev, [wardKey]: d.pus }));
      })
      .catch(() => { if (alive) setPuError(true); });
    return () => { alive = false; };
  }, [lga, ward, wardKey, puRows]);
  const wardPus = useMemo(() => {
    if (!wardKey || !puRows[wardKey]) return null;
    return buildWardPus(puRows[wardKey], livePusByWard.get(wardKey));
  }, [wardKey, puRows, livePusByWard]);

  const goState = useCallback(() => { setPhase('state'); setLga(null); setWard(null); setPu(null); setExpandedId(null); setQuery(''); }, []);
  const goLGA = useCallback((l: EkLGA) => { setLga(l); setWard(null); setPu(null); setPhase('lga'); setExpandedId(null); setQuery(''); }, []);
  const goWard = useCallback((l: EkLGA, w: EkWard) => { setLga(l); setWard(w); setPu(null); setPhase('ward'); setExpandedId(null); setQuery(''); }, []);
  const goPU = useCallback((l: EkLGA, w: EkWard, p: EkPU) => { setLga(l); setWard(w); setPu(p); setPhase('pu'); setExpandedId(null); }, []);

  /* deep link from the LGA projection banners: ?lga=<name> pre-opens that LGA */
  useEffect(() => {
    if (!initialLga) return;
    const l = state.lgas.find(x => x.name.toLowerCase() === initialLga.toLowerCase());
    if (l) goLGA(l);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* deep link from the IReV downloaded-PU modal: ?pu=29-LL-WW-NNN drills
     straight to that polling unit (ward PU rows load lazily, so the final
     hop happens once the ward's registry list arrives) */
  const pendingPuCode = useRef<string | null>(null);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('pu');
    if (!code || !/^29-\d{2}-\d{2}-\d{3}$/.test(code)) return;
    const l = state.lgas.find(x => Number(x.id) === Number(code.slice(3, 5)));
    const w = l?.wards.find(x => Number(x.id) === Number(code.slice(6, 8)));
    if (!l || !w) return;
    pendingPuCode.current = code;
    // Deferred one tick: the ward-rebind effect's mount run (whose closure
    // still has lga=null) would otherwise queue AFTER our setWard and wipe it,
    // crashing the ward phase. After this tick, rebind runs with fresh deps.
    const t = setTimeout(() => goWard(l, w), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!pendingPuCode.current || !wardPus || !lga || !ward) return;
    const p = wardPus.find(x => x.code === pendingPuCode.current);
    if (p) { pendingPuCode.current = null; goPU(lga, ward, p); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wardPus]);

  /* rebind selected refs whenever the live state tree is rebuilt, so the UI
     never mixes stale objects with fresh live data (pure, independent updates) */
  useEffect(() => {
    setLga(prev => (prev ? state.lgas.find(x => x.id === prev.id) ?? null : prev));
  }, [state]);
  useEffect(() => {
    setWard(prev => (prev && lga ? lga.wards.find(x => x.id === prev.id) ?? null : prev && !lga ? null : prev));
  }, [lga]);

  useEffect(() => { if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' }); }, [phase, lga?.id, ward?.id, pu?.id]);

  /* rebind the selected PU when its ward list is rebuilt with fresh live data */
  useEffect(() => {
    if (!wardPus) return;
    setPu(prev => (prev ? wardPus.find(x => x.id === prev.id) ?? prev : prev));
  }, [wardPus]);

  const currentResults = phase === 'state' ? state.results : phase === 'lga' ? lga!.results : phase === 'ward' ? ward!.results : pu!.results;
  const totalShown = sumVotes(currentResults);
  const reporting = phase === 'state' ? state.completion : phase === 'lga' ? Math.round(lga!.completion) : null;

  const pageKey = phase === 'state' ? 'state' : phase === 'lga' ? `lga:${lga!.id}` : phase === 'ward' ? `ward:${lga!.id}:${ward!.id}` : `pu:${pu!.code}`;
  const engagement =
    phase === 'state' ? { baseViews: state.baseViews, baseLikes: state.baseLikes }
    : phase === 'lga' ? { baseViews: lga!.baseViews, baseLikes: lga!.baseLikes }
    : phase === 'ward' ? { baseViews: ward!.baseViews, baseLikes: ward!.baseLikes }
    : { baseViews: pu!.baseViews, baseLikes: pu!.baseLikes };

  const lgaList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...state.lgas].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return q ? list.filter(l => l.name.toLowerCase().includes(q)) : list;
  }, [query, state]);

  const wardList = useMemo(() => {
    if (!lga) return [];
    const q = query.trim().toLowerCase();
    return q ? lga.wards.filter(w => w.name.toLowerCase().includes(q) || w.subLabel.toLowerCase().includes(q)) : lga.wards;
  }, [lga, query]);

  const puList = useMemo(() => {
    if (!wardPus) return [];
    const q = query.trim().toLowerCase();
    return q ? wardPus.filter(p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)) : wardPus;
  }, [wardPus, query]);

  const title = phase === 'state' ? 'Osun State' : phase === 'lga' ? `Osun State – ${lga!.name}`
    : phase === 'ward' ? `${lga!.name} – ${ward!.name}` : `${ward!.name} – ${pu!.name}`;
  const subtitle = phase === 'state' ? `${state.lgas.length} Local Government Areas`
    : phase === 'lga' ? `${lga!.wards.length} Electoral Wards`
    : phase === 'ward' ? ward!.subLabel
    : `Polling Unit ${pu!.code} · ${lga!.name} LGA`;

  const shareReport: ShareReport = useMemo(() => {
    const reg = phase === 'state' ? state.registeredVoters : phase === 'lga' ? lga!.registeredVoters : phase === 'ward' ? ward!.registeredVoters : pu!.registeredVoters;
    const acc = phase === 'state' ? state.accreditedVoters : phase === 'lga' ? lga!.accreditedVoters : phase === 'ward' ? ward!.accreditedVoters : pu!.accreditedVoters;
    const turnout = phase === 'lga' ? lga!.turnoutPct.toFixed(1) : pct(acc, reg);
    const shareUrl = typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#${pageKey}`
      : '';
    return {
      scopeLabel: title,
      statusLabel: 'DECLARED' as const,
      electionLabel: `${OSUN_FINAL_META.year} ${OSUN_FINAL_META.subtitle}`,
      dateLabel: OSUN_FINAL_META.dateLabel,
      reporting,
      totalVotes: totalShown,
      turnout,
      parties: [...currentResults].sort((a, b) => b.votes - a.votes).map(r => ({
        code: r.code, name: partyName(r.code), color: partyColor(r.code), votes: r.votes, pct: pct(r.votes, totalShown),
      })),
      shareUrl,
    };
  }, [phase, lga, ward, pu, title, reporting, totalShown, currentResults, pageKey, state]);

  return (
    <div>
      {/* title row */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            {phase !== 'state' && (
              <button onClick={() => (phase === 'pu' ? goWard(lga!, ward!) : phase === 'ward' ? goLGA(lga!) : goState())} className="w-8 h-8 -ml-1 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-glow transition-colors">
                <ArrowLeft size={17} />
              </button>
            )}
            <span className="flex h-5 rounded overflow-hidden w-6 shadow-sm">
              <span className="flex-1" style={{ background: '#008751' }} /><span className="flex-1 bg-white" /><span className="flex-1" style={{ background: '#008751' }} />
            </span>
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border" style={{ background: `${OSUN_FINAL_META.accentColor}18`, color: OSUN_FINAL_META.accentColor, borderColor: `${OSUN_FINAL_META.accentColor}30` }}>
              <Building2 size={11} /> {OSUN_FINAL_META.year} {OSUN_FINAL_META.title}
            </span>
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25">
              <CheckCircle2 size={11} /> DECLARED
            </span>
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
              <Trophy size={11} /> FINAL
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-primary leading-tight">{title}</h1>
          <p className="text-sm text-muted mt-1 flex items-center gap-2 flex-wrap">
            <span className="flex items-center gap-1"><MapPin size={12} /> {subtitle}</span>
            <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-semibold"><CheckCircle2 size={10} /> Winner declared by INEC · {OSUN_DECLARATION_DATE}</span>
          </p>
        </div>

        {/* reporting card */}
        <div className="card p-4 lg:min-w-[190px] shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5">PUs Reported</p>
          <p className="font-display text-2xl font-black text-accent">{reporting !== null ? `${reporting}%` : '—'}</p>
          {reporting !== null && (
            <div className="mt-2 h-1.5 rounded-full bg-dim overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${reporting}%` }} /></div>
          )}
          <p className="text-xs text-muted mt-1.5 font-data">{fmt(totalShown)} votes counted</p>
          {liveAt && <p className="text-[10px] text-muted mt-1">Updated {liveAt.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })}</p>}
        </div>
      </div>

      {/* engagement bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5 p-3 rounded-2xl card">
        <p className="text-xs text-muted flex items-center gap-1.5 min-w-0">
          <Trophy size={13} className="text-accent shrink-0" />
          <span className="truncate">{currentResults.length > 0
            ? <>{phase === 'state' ? 'Declared Winner' : 'Leading'}: <span className="font-bold text-primary">{partyName(leadingParty(currentResults).code)}</span></>
            : <span className="font-bold text-primary">Awaiting result</span>}</span>
        </p>
        <EngagementBar pageKey={pageKey} baseViews={engagement.baseViews} baseLikes={engagement.baseLikes} report={shareReport} />
      </div>

      {/* filters */}
      <div className="card p-3 sm:p-4 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-muted uppercase tracking-wider shrink-0"><Filter size={13} /> Filter</div>
        <div className="relative flex-1 min-w-[140px] max-w-[200px]">
          <select value="osun" disabled className="input-field text-xs py-2 pr-7 appearance-none opacity-70 cursor-not-allowed w-full">
            <option value="osun">Osun State</option>
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <div className="relative flex-1 min-w-[140px] max-w-[210px]">
          <select value={lga?.id ?? ''} onChange={e => { const l = state.lgas.find(x => x.id === e.target.value); if (l) goLGA(l); else goState(); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All LGAs</option>
            {state.lgas.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <div className={`relative flex-1 min-w-[140px] max-w-[210px] transition-opacity ${lga ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
          <select value={ward?.id ?? ''} onChange={e => { const w = lga?.wards.find(x => x.id === e.target.value); if (w && lga) goWard(lga, w); else if (lga) goLGA(lga); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All Wards</option>
            {(lga?.wards ?? []).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        <div className={`relative flex-1 min-w-[140px] max-w-[230px] transition-opacity ${ward && wardPus ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
          <select value={pu?.id ?? ''} onChange={e => { const p = wardPus?.find(x => x.id === e.target.value); if (p && lga && ward) goPU(lga, ward, p); else if (lga && ward) goWard(lga, ward); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
            <option value="">All Polling Units</option>
            {(wardPus ?? []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
        </div>
        {(() => {
          const active = phase !== 'state' || query.trim() !== '';
          return (
            <button type="button" onClick={goState} disabled={!active}
              className={`ml-auto flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-2 border transition-colors shrink-0 ${active ? 'text-primary border-dim hover:bg-glow cursor-pointer' : 'text-muted border-dim opacity-50 cursor-not-allowed'}`}>
              <RotateCcw size={13} /> Reset
            </button>
          );
        })()}
      </div>

      {/* main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* standings sidebar */}
        <div className="lg:col-span-1 lg:sticky lg:top-4 lg:self-start space-y-4">
          <PartyStandings results={currentResults} label={phase === 'state' ? 'State Party Standings' : 'Party Standings'} completion={reporting ?? 0} declared={phase === 'state'} />

          {phase !== 'pu' && (
            <div className="card p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Voter Statistics</p>
              {(() => {
                const reg = phase === 'state' ? state.registeredVoters : phase === 'lga' ? lga!.registeredVoters : ward!.registeredVoters;
                const acc = phase === 'state' ? state.accreditedVoters : phase === 'lga' ? lga!.accreditedVoters : ward!.accreditedVoters;
                const turnout = phase === 'lga' ? lga!.turnoutPct.toFixed(1) : pct(acc, reg);
                const rows = [
                  { label: 'Registered', value: fmt(reg) },
                  { label: 'Accredited', value: fmt(acc) },
                  { label: 'Valid Votes', value: fmt(totalShown) },
                  { label: 'Turnout', value: `${turnout}%` },
                  ...(phase === 'lga' ? [{ label: 'Win Margin', value: fmt(lga!.margin) }] : []),
                  ...(phase === 'ward' ? [{ label: 'Polling Units', value: fmt(wardPus?.length ?? 0) }] : []),
                ];
                return (
                  <div className="space-y-2">
                    {rows.map(r => (
                      <div key={r.label} className="flex items-center justify-between text-sm">
                        <span className="text-muted">{r.label}</span>
                        <span className="font-bold text-primary font-data">{r.value}</span>
                      </div>
                    ))}
                    {phase === 'state' && (
                      <p className="text-[10px] leading-relaxed text-muted pt-2 mt-1 border-t border-dim">
                        Live from verified polling-unit result sheets over the real INEC geography — figures fill in as polling units report and roll up exactly from polling unit to ward, LGA and state.
                      </p>
                    )}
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
                  <h2 className="font-display text-base font-bold text-primary">{phase === 'state' ? 'LGAs in Osun State' : phase === 'lga' ? `Wards in ${lga!.name}` : `Polling Units in ${ward!.name}`}</h2>
                  <p className="text-xs text-muted mt-0.5">Tap any row to see the vote breakdown{phase === 'state' ? ' · then drill into its wards' : phase === 'lga' ? ' · then drill into its polling units' : ' · then open the full polling-unit result'}</p>
                </div>
                <div className="relative w-full sm:w-auto sm:min-w-[200px]">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder={phase === 'state' ? 'Search LGAs…' : phase === 'lga' ? 'Search wards…' : 'Search polling units…'}
                    className="input-field text-xs py-2 pl-8 w-full" />
                </div>
              </div>

              <div>
                {phase === 'state' && lgaList.map(l => (
                  <DrillRow key={l.id} id={l.id} name={l.name} subLabel={`${l.wards.length} wards · ${Math.round(l.completion)}% reported`}
                    results={l.results} registeredVoters={l.registeredVoters} accreditedVoters={l.accreditedVoters} reported={l.reported}
                    drillLabel={`View wards in ${l.name}`} onDrill={() => goLGA(l)}
                    expandedId={expandedId} setExpandedId={setExpandedId} turnoutOverride={l.turnoutPct} />
                ))}
                {phase === 'lga' && wardList.map(w => (
                  <DrillRow key={w.id} id={w.id} name={w.name} subLabel={w.subLabel}
                    results={w.results} registeredVoters={w.registeredVoters} accreditedVoters={w.accreditedVoters} reported={w.reported}
                    drillLabel={`View polling units in ${w.name}`} onDrill={() => goWard(lga!, w)}
                    expandedId={expandedId} setExpandedId={setExpandedId} />
                ))}
                {phase === 'ward' && !wardPus && !puError && (
                  <p className="flex items-center justify-center gap-2 px-4 py-10 text-xs text-muted"><Loader2 size={14} className="animate-spin" /> Loading polling units…</p>
                )}
                {phase === 'ward' && puError && (
                  <p className="px-4 py-10 text-center text-xs text-rose-500">Could not load polling units for this ward.</p>
                )}
                {phase === 'ward' && puList.map(p => (
                  <DrillRow key={p.id} id={p.id} name={p.name} subLabel={`PU ${p.code}${p.status ? ` · ${p.status}` : ''}`}
                    results={p.results} registeredVoters={p.registeredVoters} accreditedVoters={p.accreditedVoters} reported={p.reported}
                    drillLabel={`Open ${p.name} result`} onDrill={() => goPU(lga!, ward!, p)}
                    expandedId={expandedId} setExpandedId={setExpandedId} />
                ))}
                {((phase === 'state' && lgaList.length === 0) || (phase === 'lga' && wardList.length === 0) || (phase === 'ward' && wardPus && puList.length === 0)) && (
                  <div className="py-12 text-center text-sm text-muted">No matches found.</div>
                )}
              </div>

              <div className="p-4 border-t border-dim flex items-center justify-between text-xs text-muted">
                <span>{phase === 'state' ? `${state.lgas.length} LGAs` : phase === 'lga' ? `${lga!.wards.length} wards` : `${wardPus?.length ?? 0} polling units`}</span>
                <span className="font-bold text-primary font-data">{fmt(totalShown)} total votes</span>
              </div>
            </div>
          ) : (
            /* polling unit = deepest level */
            <div className="space-y-4">
              <div className="card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-bold text-primary">{pu!.name}</h2>
                    <p className="text-xs text-muted mt-0.5">{lga!.name} LGA · {ward!.name} · PU {pu!.code}</p>
                  </div>
                  <span className={`text-[11px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-full ${pu!.reported ? 'bg-green-500/12 text-green-600 dark:text-green-400' : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'}`}>
                    {pu!.reported ? <CheckCircle2 size={11} /> : <Clock size={11} />}{pu!.reported ? 'Reported' : 'Pending'}
                  </span>
                </div>

                {/* result-sheet quality flags for this polling unit — same
                    checks as the upload-monitor Over-Voting / Reconciliation
                    modals, so a unit clicked through from those lists shows
                    the exact error badge here */}
                {/* Why this polling unit has NO election result — from the
                    incident-report analysis of the 18 affected PUs: the EC8A
                    was not completed; an incident report form was filled
                    instead (one sheet was fully blank with no reason). */}
                {pu!.incidentRemark && (() => {
                  const remark = pu!.incidentRemark!;
                  const blank = remark === 'Fully Blank';
                  const color = blank ? '#64748b'
                    : remark === 'Issue of Over-Voting' ? '#d97706' : '#dc2626';
                  return (
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted">No election result:</span>
                      <span
                        title={blank
                          ? 'The uploaded Form EC8A is fully blank — no entries recorded and no reason attached.'
                          : `No result was returned for this polling unit — an INEC Form EC 40G incident report was filled citing: ${remark}.`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border"
                        style={{ color, background: `${color}14`, borderColor: `${color}40` }}>
                        <AlertTriangle size={11} /> {blank ? 'Fully Blank — No Reason Attached' : `Incident Report: ${remark}`}
                      </span>
                    </div>
                  );
                })()}

                {(pu!.flags?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted">Result-sheet flags:</span>
                    {pu!.flags!.map(fk => {
                      const m = QUALITY_FLAG_META[fk];
                      return (
                        <span key={fk} title={m.description}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border"
                          style={{ color: m.color, background: `${m.color}14`, borderColor: `${m.color}40` }}>
                          <AlertTriangle size={11} /> {m.badge}
                        </span>
                      );
                    })}
                  </div>
                )}

                {pu!.presidingOfficer && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-dim bg-card px-3 py-2.5 mb-4">
                    <UserCheck size={15} className="text-accent shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Presiding Officer</p>
                      <p className="text-xs font-semibold text-primary truncate">{pu!.presidingOfficer}</p>
                    </div>
                  </div>
                )}

                {/* 18 no-result PUs: the IReV upload is a Form EC 40G incident
                    report, not a completed EC8A result sheet (the one fully
                    blank sheet stays labelled EC8A). */}
                <Ec8aCrossCheck
                  irevFormName={pu!.incidentRemark && pu!.incidentRemark !== 'Fully Blank' ? 'EC 40G' : undefined}
                  eyewitness={{
                    url: null,
                    unavailableReason: 'No eyewitness reporters were deployed for the Osun State 2026 Governorship Election, so no INEC Form EC8A was submitted by an eyewitness reporter for this polling unit.',
                  }}
                  irev={{
                    /* A collated PU's own record URL wins (freshest evidence);
                       otherwise fall back to the ledger/blank-form sheet map. */
                    url: (pu!.reported ? pu!.sheetUrl ?? sheets?.[pu!.code] : sheets?.[pu!.code] ?? pu!.sheetUrl) ?? null,
                    loading: sheetsLoading,
                    unavailableReason: sheetsError
                      ? 'Sheet availability could not be checked right now — the ERAD/IReV sheet feed is unreachable. This does not mean the sheet is missing; please check back shortly.'
                      : 'This polling unit\u2019s Form EC8A has not been uploaded to the INEC IReV portal yet.',
                  }}
                  status={pu!.status}
                  onViewIrev={() => setSheetOpen(true)}
                  onViewEyewitness={() => {}}
                />
                {(pu!.reported ? pu!.sheetUrl ?? sheets?.[pu!.code] : sheets?.[pu!.code] ?? pu!.sheetUrl) && (
                  <ResultSheetModal open={sheetOpen} onClose={() => setSheetOpen(false)}
                    url={(pu!.reported ? pu!.sheetUrl ?? sheets?.[pu!.code] : sheets?.[pu!.code] ?? pu!.sheetUrl)!} puName={pu!.name} puCode={pu!.code}
                    formName={pu!.incidentRemark && pu!.incidentRemark !== 'Fully Blank' ? 'EC 40G' : undefined} />
                )}

                {pu!.reported ? (
                  <>
                    {pu!.status?.includes('Collated') && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/8 px-3 py-2.5 mb-4">
                        <ShieldAlert size={14} className="text-amber-500 shrink-0 mt-0.5" />
                        <p className="text-[11px] text-muted leading-relaxed">
                          <span className="font-bold text-amber-600 dark:text-amber-400">Unofficial figures</span> — collated by AI from this
                          polling unit&apos;s Form EC8A sheet (viewable above). The register and turnout shown are as recorded on the sheet.
                          Only results declared by INEC are official.
                          {pu!.accreditedUnknown && (
                            <> The accredited-voters box on this sheet was blank or unreadable, so accreditation and turnout are shown as unknown.</>
                          )}
                        </p>
                      </div>
                    )}
                    <DetailPanel registeredVoters={pu!.registeredVoters} accreditedVoters={pu!.accreditedVoters} results={pu!.results} inset={false} accreditedUnknown={pu!.accreditedUnknown} />
                  </>
                ) : (
                  <div className="rounded-xl overflow-hidden border border-dim">
                    <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-dim">
                      {[
                        { icon: BookOpen, label: 'Registered', value: fmt(pu!.registeredVoters), sub: 'Total on register' },
                        { icon: UserCheck, label: 'Accredited', value: '—', sub: 'Awaiting upload' },
                        { icon: Vote, label: 'Valid Votes', value: '—', sub: 'Awaiting upload' },
                        { icon: Percent, label: 'Turnout', value: '—', sub: '' },
                      ].map(s => (
                        <div key={s.label} className="p-3 sm:p-4">
                          <div className="flex items-center gap-1.5 mb-1">
                            <s.icon size={12} className={s.label === 'Registered' ? 'text-muted' : 'text-muted/60'} />
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
                          </div>
                          <p className={`text-base sm:text-lg font-black font-data ${s.label === 'Registered' ? 'text-primary' : 'text-muted'}`}>{s.value}</p>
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
                        This polling unit&apos;s result sheet has not been uploaded to INEC IReV yet. Its{' '}
                        <span className="font-bold text-primary">{fmt(pu!.registeredVoters)}</span> registered voters are shown above; accredited
                        voters and the party vote breakdown will appear here once its sheet is received.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* polling-unit sibling navigation */}
              <div className="card p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3 flex items-center gap-1.5"><Landmark size={12} className="text-accent" /> Other polling units in {ward!.name}</p>
                <div className="flex flex-wrap gap-2 max-h-[180px] overflow-y-auto pr-1 -mr-1">
                  {(wardPus ?? []).map(p => (
                    <button key={p.id} onClick={() => goPU(lga!, ward!, p)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${p.id === pu!.id ? 'bg-accent text-white border-accent' : 'bg-card text-secondary border-dim hover:border-accent hover:text-accent'}`}>
                      {p.name}
                    </button>
                  ))}
                </div>
                <button onClick={() => goWard(lga!, ward!)} className="mt-4 flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
                  <ArrowLeft size={13} /> Back to {ward!.name} polling units
                </button>
              </div>

            </div>
          )}
        </div>
      </div>

      {/* provenance */}
      <div className="mt-8 rounded-2xl border border-dim bg-card p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${OSUN_FINAL_META.accentColor}14` }}>
          <Crown size={17} className="text-accent" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-0.5">About these results</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
            Final declared results for the 2026 Osun State Governorship election. Collation is complete and the winner
            has been declared by INEC. LGA, ward and polling-unit figures are drawn from the Election Result Analysis
            dashboard&apos;s verified result sheets. Drill all the way down from state to individual polling unit.
          </p>
        </div>
      </div>

      {/* disclaimer */}
      <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15">
          <ShieldAlert size={17} className="text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-1">Disclaimer</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
            Collation for the 2026 Osun State Governorship election is complete and the result has been officially declared
            by INEC. The figures shown here are the final declared totals, reconciled against polling-unit sheets uploaded to
            the INEC IReV portal. NGelectionpolls is not a results authority. We publish results that INEC has released
            alongside what was submitted by our eyewitness reporters and monitors at polling units. If results are tampered
            with, our system is built to detect it and flag what changed — giving you a way to cross-check that the final
            numbers INEC announced match what was actually counted at the polling units.
          </p>
        </div>
      </div>
    </div>
  );
}
