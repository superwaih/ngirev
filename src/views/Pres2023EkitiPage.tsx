'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ChevronRight, ChevronDown, ChevronUp, ArrowLeft, MapPin, TrendingUp,
  Filter, Search, CheckCircle2, Clock, BookOpen, UserCheck,
  Vote, Percent, Crown, Trophy, Building2, RotateCcw, FileText, Eye,
  Landmark, AlertTriangle, ExternalLink, X, Loader2, BarChart3, UploadCloud,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { PARTIES } from '../data/electionData';
import {
  EKITI_PRES_2023, p23SumVotes, p23Leading, P23_STATUS_LABEL,
  type P23PartyResult, type P23LGA, type P23Ward, type P23PU, type P23State,
} from '../data/ekitiPres2023';
import ResultsDisclaimer from '../components/ekiti/ResultsDisclaimer';
import Pres2023IrevSection, { type P23FlaggedPU } from '../components/ekiti/Pres2023IrevSection';

/* ─── helpers ───────────────────────────────────────────────────────────── */
const fmt = (n: number) => n.toLocaleString('en-NG');
const pct = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(1) : '0.0');
const partyColor = (c: string) => PARTIES[c]?.color ?? '#64748b';
const partyName = (c: string) => PARTIES[c]?.name ?? c;
const partyLogo = (c: string) => PARTIES[c]?.logo;

const ACCENT = '#16a34a';

type Phase = 'state' | 'lga' | 'ward' | 'pu';

type Tab = 'results' | 'irev';
const TABS: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'results', label: 'Final Results', icon: BarChart3 },
  { id: 'irev', label: 'Election Result Via INEC IReV', icon: UploadCloud },
];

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

/* ─── EC8A PDF sheet modal ──────────────────────────────────────────────── */
// Browsers refuse to run the native PDF plugin inside embedded/sandboxed
// frames, so the sheet is rendered with pdf.js onto <canvas> elements from
// our same-origin proxy (/api/ec8a).
function PdfPages({ url, onLoaded, onError }: { url: string; onLoaded: () => void; onError: (msg: string) => void }) {
  const [pages, setPages] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setPages([]);
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
        const doc = await pdfjs.getDocument({ url }).promise;
        const rendered: string[] = [];
        for (let i = 1; i <= doc.numPages; i++) {
          if (cancelled) return;
          const page = await doc.getPage(i);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas not supported');
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          rendered.push(canvas.toDataURL('image/jpeg', 0.92));
          if (!cancelled) setPages([...rendered]);
        }
        if (!cancelled) onLoaded();
      } catch (e) {
        if (!cancelled) onError(e instanceof Error ? e.message : 'Failed to load the PDF');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  return (
    <div className="w-full h-full overflow-y-auto p-2 sm:p-3 space-y-3">
      {pages.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={src} alt={`Result sheet page ${i + 1}`} className="w-full rounded-lg shadow-lg bg-white" />
      ))}
    </div>
  );
}

function SheetModal({ open, onClose, url, puName, puCode }: {
  open: boolean; onClose: () => void; url: string; puName: string; puCode: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const proxied = url
    .replace('https://irev-results.lon1.digitaloceanspaces.com/', '/api/ec8a/')
    .replace('https://inc-s3-cache.incportals.com/', '/api/ec8a/inc/');
  const isPdf = /\.pdf$/i.test(url);

  useEffect(() => { setLoaded(false); setError(null); }, [url]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`INEC Form EC8A result sheet — ${puName}`}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl h-[92vh] flex flex-col rounded-2xl overflow-hidden border border-dim bg-card shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-dim bg-card shrink-0">
          <div className="w-8 h-8 rounded-lg bg-accent/12 flex items-center justify-center shrink-0">
            <FileText size={15} className="text-accent" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-primary truncate">INEC Form EC8A — Result Sheet</p>
            <p className="text-[11px] text-muted truncate">{puName} · PU {puCode}</p>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-secondary bg-card border border-dim hover:border-accent hover:text-accent transition-colors shrink-0"
            title="Open the original result sheet in a new tab">
            <ExternalLink size={13} /> <span className="hidden sm:inline">Open original</span>
          </a>
          <button onClick={onClose} aria-label="Close result sheet"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-card border border-transparent hover:border-dim transition-colors shrink-0">
            <X size={16} />
          </button>
        </div>
        <div className="relative flex-1 bg-black/40">
          {!loaded && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-muted pointer-events-none">
              <Loader2 size={22} className="animate-spin text-accent" />
              <p className="text-xs font-semibold">Loading result sheet…</p>
            </div>
          )}
          {error ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-muted p-6 text-center">
              <AlertTriangle size={22} className="text-amber-500" />
              <p className="text-xs font-semibold text-primary">The result sheet could not be displayed here.</p>
              <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-accent hover:underline flex items-center gap-1">
                <ExternalLink size={12} /> Open the original result sheet in a new tab
              </a>
            </div>
          ) : isPdf ? (
            <PdfPages url={proxied} onLoaded={() => setLoaded(true)} onError={(m) => setError(m)} />
          ) : (
            <div className="w-full h-full overflow-y-auto p-2 sm:p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={proxied} alt={`Result sheet — ${puName}`}
                className="w-full rounded-lg shadow-lg bg-white"
                onLoad={() => setLoaded(true)}
                onError={() => setError('Failed to load the result-sheet image')} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── party standings (sidebar) ─────────────────────────────────────────── */
function PartyStandings({ results, label }: { results: P23PartyResult[]; label: string }) {
  const total = p23SumVotes(results);
  const sorted = [...results].sort((a, b) => b.votes - a.votes);
  const max = sorted[0]?.votes ?? 1;
  const top = sorted[0];

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-5">
        <TrendingUp size={15} className="text-accent" />
        <h2 className="font-display text-base font-bold text-primary">{label}</h2>
      </div>

      {(!top || total === 0) && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-3">
          <Clock size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">No readable result here</p>
        </div>
      )}

      <div className="space-y-3">
        {sorted.map((r, i) => {
          const color = partyColor(r.code);
          return (
            <div key={r.code}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  {i === 0 && total > 0 && <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shrink-0" style={{ background: `${color}22`, color }}>Lead</span>}
                  <PartyLogo code={r.code} size="sm" />
                  <span className="text-xs font-bold text-primary truncate">{partyName(r.code)}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-primary font-data">{fmt(r.votes)}</span>
                  <span className="text-xs text-muted ml-1.5">({pct(r.votes, total)}%)</span>
                </div>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden bg-dim">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${max > 0 ? (r.votes / max) * 100 : 0}%`, background: color }} />
              </div>
            </div>
          );
        })}
      </div>

      {top && total > 0 && (
        <div className="mt-5 pt-4 border-t border-dim">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Leading Party</p>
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
function DetailPanel({ registered, accredited, results, inset = true }: {
  registered: number; accredited: number; results: P23PartyResult[]; inset?: boolean;
}) {
  const total = p23SumVotes(results);
  const sorted = [...results].sort((a, b) => b.votes - a.votes);
  const maxVotes = sorted[0]?.votes ?? 1;
  const turnout = pct(accredited, registered);
  const voteRate = pct(total, accredited);

  const stats = [
    { icon: BookOpen, tint: 'text-muted', label: 'Registered', value: fmt(registered), sub: 'Total on register' },
    { icon: UserCheck, tint: 'text-accent', label: 'Accredited', value: fmt(accredited), sub: `${turnout}% of registered` },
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
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${maxVotes > 0 ? (r.votes / maxVotes) * 100 : 0}%`, background: partyColor(r.code) }} />
                </div>
              </div>
              {i === 0 && total > 0 && <span className="text-[9px] font-black uppercase text-white px-1.5 py-0.5 rounded shrink-0" style={{ background: partyColor(r.code) }}>1st</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── expandable drill row ──────────────────────────────────────────────── */
function DrillRow({ id, name, subLabel, results, registered, accredited, reported, drillLabel, onDrill, expandedId, setExpandedId }: {
  id: string; name: string; subLabel: string; results: P23PartyResult[];
  registered: number; accredited: number; reported: boolean;
  drillLabel?: string; onDrill?: () => void;
  expandedId: string | null; setExpandedId: (id: string | null) => void;
}) {
  const isOpen = expandedId === id;
  const total = p23SumVotes(results);
  const top = p23Leading(results);
  const top3 = [...results].sort((a, b) => b.votes - a.votes).slice(0, 3).filter(r => r.votes > 0);

  return (
    <>
      <button onClick={() => setExpandedId(isOpen ? null : id)}
        className="w-full flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 border-b border-dim hover:bg-glow transition-colors text-left group">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[10px] font-black text-white shrink-0" style={{ background: top.code && top.votes > 0 ? partyColor(top.code) : '#64748b' }}>{top.votes > 0 ? top.code : '—'}</div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-primary truncate">{name}</p>
          <p className="text-xs text-muted mt-0.5 truncate">{subLabel}</p>
          {top3.length > 0 && (
            <div className="flex gap-0.5 mt-1.5 h-1 rounded overflow-hidden w-24">
              {top3.map(r => <div key={r.code} className="rounded-sm" style={{ flex: r.votes, background: partyColor(r.code), opacity: 0.9 }} />)}
            </div>
          )}
        </div>
        <div className="text-right shrink-0 mr-1">
          <p className="text-sm font-bold text-primary font-data">{fmt(total)}</p>
          <p className="text-[10px] text-muted">votes</p>
          <span className={`text-[10px] font-bold flex items-center justify-end gap-0.5 mt-0.5 ${reported ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {reported ? <CheckCircle2 size={9} /> : <Clock size={9} />}{reported ? 'Collated' : 'No data'}
          </span>
        </div>
        <div className="shrink-0">{isOpen ? <ChevronUp size={16} className="text-accent" /> : <ChevronDown size={16} className="text-muted group-hover:text-primary" />}</div>
      </button>

      {isOpen && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-b border-dim bg-glow/40">
          <DetailPanel registered={registered} accredited={accredited} results={results} />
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

/* ─── main component ────────────────────────────────────────────────────── */
export default function Pres2023EkitiPage({ data = EKITI_PRES_2023, stateName = 'Ekiti' }: {
  data?: P23State; stateName?: string;
}) {
  const state = data;
  const META = state.meta;
  const [phase, setPhase] = useState<Phase>('state');
  const [lga, setLga] = useState<P23LGA | null>(null);
  const [ward, setWard] = useState<P23Ward | null>(null);
  const [pu, setPu] = useState<P23PU | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('results');

  // deep-link the active tab (?tab=irev) for shareable views
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t === 'irev' || t === 'results') setTab(t);
  }, []);
  const selectTab = useCallback((t: Tab) => {
    setTab(t);
    const url = new URL(window.location.href);
    if (t === 'results') url.searchParams.delete('tab'); else url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url.toString());
  }, []);

  const goState = useCallback(() => { setPhase('state'); setLga(null); setWard(null); setPu(null); setExpandedId(null); setQuery(''); setSheetOpen(false); }, []);
  const goLGA = useCallback((l: P23LGA) => { setLga(l); setWard(null); setPu(null); setPhase('lga'); setExpandedId(null); setQuery(''); setSheetOpen(false); }, []);
  const goWard = useCallback((l: P23LGA, w: P23Ward) => { setLga(l); setWard(w); setPu(null); setPhase('ward'); setExpandedId(null); setQuery(''); setSheetOpen(false); }, []);
  const goPU = useCallback((l: P23LGA, w: P23Ward, p: P23PU) => { setLga(l); setWard(w); setPu(p); setPhase('pu'); setExpandedId(null); setSheetOpen(false); }, []);

  // jump from a flagged PU in the IReV tab straight to its result page
  const goToFlaggedPU = useCallback((f: P23FlaggedPU) => {
    const l = state.lgas.find(x => x.id === f.lgaId);
    const w = l?.wards.find(x => x.id === f.wardId);
    const p = w?.pus.find(x => x.id === f.puId);
    if (!l || !w || !p) return false;
    goPU(l, w, p);
    selectTab('results');
    return true;
  }, [goPU, selectTab]);

  useEffect(() => { if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' }); }, [phase, lga?.id, ward?.id, pu?.id]);

  const currentResults = phase === 'state' ? state.results : phase === 'lga' ? lga!.results : phase === 'ward' ? ward!.results : pu!.results;
  const totalShown = p23SumVotes(currentResults);

  const reporting = phase === 'state'
    ? (state.totalPus > 0 ? Math.round((state.pusReported / state.totalPus) * 100) : 0)
    : phase === 'lga'
      ? (lga!.totalPus > 0 ? Math.round((lga!.pusReported / lga!.totalPus) * 100) : 0)
      : null;

  const lgaList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...state.lgas].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return q ? list.filter(l => l.name.toLowerCase().includes(q)) : list;
  }, [query, state]);

  const wardList = useMemo(() => {
    if (!lga) return [];
    const q = query.trim().toLowerCase();
    return q ? lga.wards.filter(w => w.name.toLowerCase().includes(q) || w.code.toLowerCase().includes(q)) : lga.wards;
  }, [lga, query]);

  const puList = useMemo(() => {
    if (!ward) return [];
    const q = query.trim().toLowerCase();
    return q ? ward.pus.filter(p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)) : ward.pus;
  }, [ward, query]);

  const title = phase === 'state' ? `${stateName} State` : phase === 'lga' ? `${stateName} State – ${lga!.name}`
    : phase === 'ward' ? `${lga!.name} – ${ward!.name}` : `${ward!.name} – ${pu!.name}`;
  const subtitle = phase === 'state' ? `${state.lgas.length} Local Government Areas`
    : phase === 'lga' ? `${lga!.wards.length} Electoral Wards`
    : phase === 'ward' ? `${ward!.pus.length} Polling Units · ${ward!.pusReported} collated`
    : `Polling Unit ${pu!.code} · ${lga!.name} LGA`;

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />
      <main className="flex-1">
        <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1200px] mx-auto">

          {/* breadcrumb */}
          <nav className="flex items-center gap-1.5 flex-wrap mb-5 text-xs">
            <Link href="/results" className="font-semibold hover:underline text-accent">Results</Link>
            <ChevronRight size={12} className="text-muted" />
            {phase === 'state'
              ? <span className="font-semibold text-primary">2023 Presidential · {stateName}</span>
              : <button onClick={goState} className="font-semibold hover:underline text-accent">2023 Presidential · {stateName}</button>}
            {lga && (<>
              <ChevronRight size={12} className="text-muted" />
              {phase !== 'lga'
                ? <button onClick={() => goLGA(lga)} className="font-semibold hover:underline text-accent">{lga.name} LGA</button>
                : <span className="font-semibold text-primary">{lga.name} LGA</span>}
            </>)}
            {ward && (<>
              <ChevronRight size={12} className="text-muted" />
              {phase === 'pu'
                ? <button onClick={() => goWard(lga!, ward)} className="font-semibold hover:underline text-accent">{ward.name}</button>
                : <span className="font-semibold text-primary">{ward.name}</span>}
            </>)}
            {pu && (<>
              <ChevronRight size={12} className="text-muted" />
              <span className="font-semibold text-primary">{pu.name}</span>
            </>)}
          </nav>

          {/* tab navigation */}
          <div className="mb-5 overflow-x-auto -mx-1 px-1">
            <div className="inline-flex p-1 rounded-2xl bg-card border border-dim gap-1 min-w-max">
              {TABS.map(t => {
                const active = tab === t.id;
                return (
                  <button key={t.id} onClick={() => selectTab(t.id)}
                    className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${active ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-primary hover:bg-glow'}`}>
                    <t.icon size={15} /> {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {tab === 'irev' && <Pres2023IrevSection data={state} stateName={stateName} onNavigateToPU={goToFlaggedPU} />}

          {tab === 'results' && (<>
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
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold border" style={{ background: `${ACCENT}18`, color: ACCENT, borderColor: `${ACCENT}30` }}>
                  <Building2 size={11} /> 2023 PRESIDENTIAL
                </span>
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25">
                  <CheckCircle2 size={11} /> COLLATED FROM EC8A SHEETS
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-black text-primary leading-tight">{title}</h1>
              <p className="text-sm text-muted mt-1 flex items-center gap-2 flex-wrap">
                <span className="flex items-center gap-1"><MapPin size={12} /> {subtitle}</span>
                <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-semibold"><CheckCircle2 size={10} /> Held {META.dateLabel}</span>
              </p>
            </div>

            {/* reporting card */}
            <div className="card p-4 lg:min-w-[190px] shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5">PUs Collated</p>
              <p className="font-display text-2xl font-black text-accent">{reporting !== null ? `${reporting}%` : '—'}</p>
              {reporting !== null && (
                <div className="mt-2 h-1.5 rounded-full bg-dim overflow-hidden"><div className="h-full rounded-full bg-accent" style={{ width: `${reporting}%` }} /></div>
              )}
              <p className="text-xs text-muted mt-1.5 font-data">{fmt(totalShown)} votes counted</p>
            </div>
          </div>

          {/* winner strip */}
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5 p-3 rounded-2xl card">
            <p className="text-xs text-muted flex items-center gap-1.5 min-w-0">
              <Trophy size={13} className="text-accent shrink-0" />
              <span className="truncate">{totalShown > 0
                ? <>Leading here: <span className="font-bold text-primary">{partyName(p23Leading(currentResults).code)}</span></>
                : <span className="font-bold text-primary">No readable result</span>}</span>
            </p>
            <p className="text-[11px] text-muted">
              Source: INEC IReV Form EC8A sheets · AI-read, rolled up PU → Ward → LGA → State
            </p>
          </div>

          {/* filters */}
          <div className="card p-3 sm:p-4 mb-5 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-muted uppercase tracking-wider shrink-0"><Filter size={13} /> Filter</div>
            <div className="relative flex-1 min-w-[140px] max-w-[200px]">
              <select value="state" disabled className="input-field text-xs py-2 pr-7 appearance-none opacity-70 cursor-not-allowed w-full">
                <option value="state">{stateName} State</option>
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
            <div className={`relative flex-1 min-w-[140px] max-w-[230px] transition-opacity ${ward ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <select value={pu?.id ?? ''} onChange={e => { const p = ward?.pus.find(x => x.id === e.target.value); if (p && lga && ward) goPU(lga, ward, p); else if (lga && ward) goWard(lga, ward); }} className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
                <option value="">All Polling Units</option>
                {(ward?.pus ?? []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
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
              <PartyStandings results={currentResults} label={phase === 'state' ? 'State Party Standings' : 'Party Standings'} />

              {phase !== 'pu' && (
                <div className="card p-5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Voter Statistics</p>
                  {(() => {
                    const reg = phase === 'state' ? state.registered : phase === 'lga' ? lga!.registered : ward!.registered;
                    const acc = phase === 'state' ? state.accredited : phase === 'lga' ? lga!.accredited : ward!.accredited;
                    const rows = [
                      { label: 'Registered', value: fmt(reg) },
                      { label: 'Accredited', value: fmt(acc) },
                      { label: 'Valid Votes', value: fmt(totalShown) },
                      { label: 'Turnout', value: `${pct(acc, reg)}%` },
                      ...(phase === 'state' ? [{ label: 'PUs Collated', value: `${fmt(state.pusReported)} / ${fmt(state.totalPus)}` }] : []),
                      ...(phase === 'lga' ? [{ label: 'PUs Collated', value: `${fmt(lga!.pusReported)} / ${fmt(lga!.totalPus)}` }] : []),
                      ...(phase === 'ward' ? [{ label: 'Polling Units', value: fmt(ward!.pus.length) }] : []),
                    ];
                    return (
                      <div className="space-y-2">
                        {rows.map(r => (
                          <div key={r.label} className="flex items-center justify-between text-sm">
                            <span className="text-muted">{r.label}</span>
                            <span className="font-bold text-primary font-data">{r.value}</span>
                          </div>
                        ))}
                        <p className="text-[10px] leading-relaxed text-muted pt-2 mt-1 border-t border-dim">
                          Registered / accredited figures are summed from readable EC8A sheets only, so
                          they understate the true register where sheets were missing or unreadable.
                        </p>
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
                      <h2 className="font-display text-base font-bold text-primary">{phase === 'state' ? `LGAs in ${stateName} State` : phase === 'lga' ? `Wards in ${lga!.name}` : `Polling Units in ${ward!.name}`}</h2>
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
                      <DrillRow key={l.id} id={l.id} name={l.name} subLabel={`${l.wards.length} wards · ${l.pusReported}/${l.totalPus} PUs collated`}
                        results={l.results} registered={l.registered} accredited={l.accredited} reported={l.pusReported > 0}
                        drillLabel={`View wards in ${l.name}`} onDrill={() => goLGA(l)}
                        expandedId={expandedId} setExpandedId={setExpandedId} />
                    ))}
                    {phase === 'lga' && wardList.map(w => (
                      <DrillRow key={w.id} id={w.id} name={w.name} subLabel={`Ward ${w.code} · ${w.pusReported}/${w.pus.length} PUs collated`}
                        results={w.results} registered={w.registered} accredited={w.accredited} reported={w.pusReported > 0}
                        drillLabel={`View polling units in ${w.name}`} onDrill={() => goWard(lga!, w)}
                        expandedId={expandedId} setExpandedId={setExpandedId} />
                    ))}
                    {phase === 'ward' && puList.map(p => (
                      <DrillRow key={p.id} id={p.id} name={p.name} subLabel={`PU ${p.code} · ${P23_STATUS_LABEL[p.status]}`}
                        results={p.results} registered={p.registered ?? 0} accredited={p.accredited ?? 0} reported={p.results.length > 0}
                        drillLabel={`Open ${p.name} result`} onDrill={() => goPU(lga!, ward!, p)}
                        expandedId={expandedId} setExpandedId={setExpandedId} />
                    ))}
                    {((phase === 'state' && lgaList.length === 0) || (phase === 'lga' && wardList.length === 0) || (phase === 'ward' && puList.length === 0)) && (
                      <div className="py-12 text-center text-sm text-muted">No matches found.</div>
                    )}
                  </div>

                  <div className="p-4 border-t border-dim flex items-center justify-between text-xs text-muted">
                    <span>{phase === 'state' ? `${state.lgas.length} LGAs` : phase === 'lga' ? `${lga!.wards.length} wards` : `${ward!.pus.length} polling units`}</span>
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
                      <span className={`text-[11px] font-bold flex items-center gap-1 px-2.5 py-1 rounded-full ${pu!.results.length > 0 ? 'bg-green-500/12 text-green-600 dark:text-green-400' : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'}`}>
                        {pu!.results.length > 0 ? <CheckCircle2 size={11} /> : <Clock size={11} />}{pu!.results.length > 0 ? 'Collated' : 'Not collated'}
                      </span>
                    </div>

                    {/* status flag for unreadable / errored sheets */}
                    {pu!.results.length === 0 && pu!.status !== 'no_sheet' && (
                      <div className="flex flex-wrap items-center gap-2 mb-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30">
                          <AlertTriangle size={11} /> {P23_STATUS_LABEL[pu!.status]}
                        </span>
                      </div>
                    )}

                    {/* metadata: presiding officer + sheet */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                      {pu!.presidingOfficer && (
                        <div className="flex items-center gap-2.5 rounded-xl border border-dim bg-card px-3 py-2.5">
                          <UserCheck size={15} className="text-accent shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Presiding Officer</p>
                            <p className="text-xs font-semibold text-primary truncate">{pu!.presidingOfficer}</p>
                          </div>
                        </div>
                      )}
                      {pu!.docUrl ? (
                        <button onClick={() => setSheetOpen(true)}
                          className="flex items-center gap-2.5 rounded-xl border border-accent/40 bg-accent/[0.06] px-3 py-2.5 text-left w-full hover:border-accent hover:bg-accent/10 transition-colors group cursor-pointer"
                          title="View the INEC Form EC8A result sheet for this polling unit">
                          <FileText size={15} className="text-accent shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Result Sheet</p>
                            <p className="text-xs font-semibold text-primary truncate">Original EC8A on IReV</p>
                          </div>
                          <span className="flex items-center gap-1 text-[11px] font-bold text-accent shrink-0">
                            <Eye size={13} /> View EC8A
                            <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2.5 rounded-xl border border-dim bg-card px-3 py-2.5">
                          <FileText size={15} className="text-muted shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Result Sheet</p>
                            <p className="text-xs font-semibold text-primary truncate">No sheet uploaded to IReV</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {pu!.results.length > 0 ? (
                      <DetailPanel registered={pu!.registered ?? 0} accredited={pu!.accredited ?? 0} results={pu!.results} inset={false} />
                    ) : (
                      <div className="rounded-xl overflow-hidden border border-dim">
                        <div className="p-6 sm:p-8 bg-card flex flex-col items-center text-center gap-2.5">
                          <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-amber-500/12">
                            <Clock size={20} className="text-amber-500" />
                          </div>
                          <p className="font-display text-base sm:text-lg font-black text-primary">No Collated Result for This Polling Unit</p>
                          <p className="text-xs sm:text-[13px] text-muted max-w-md leading-relaxed">
                            {pu!.status === 'no_sheet'
                              ? 'INEC IReV has no Form EC8A result sheet uploaded for this polling unit, so no figures can be collated.'
                              : 'The Form EC8A sheet for this polling unit could not be read reliably. No figures are shown rather than guessing — you can inspect the original sheet above.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* polling-unit sibling navigation */}
                  <div className="card p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3 flex items-center gap-1.5"><Landmark size={12} className="text-accent" /> Other polling units in {ward!.name}</p>
                    <div className="flex flex-wrap gap-2 max-h-[180px] overflow-y-auto pr-1 -mr-1">
                      {ward!.pus.map(p => (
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

                  {/* INEC Form EC8A result-sheet viewer */}
                  {pu!.docUrl && (
                    <SheetModal open={sheetOpen} onClose={() => setSheetOpen(false)}
                      url={pu!.docUrl} puName={pu!.name} puCode={pu!.code} />
                  )}
                </div>
              )}
            </div>
          </div>

          {/* provenance */}
          <div className="mt-8 rounded-2xl border border-dim bg-card p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${ACCENT}14` }}>
              <Crown size={17} className="text-accent" />
            </div>
            <div>
              <p className="text-sm font-bold text-primary mb-0.5">About these results</p>
              <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
                Every polling-unit figure on this page was read directly from the INEC Form EC8A result sheet
                published on the INEC IReV portal for the 2023 Presidential election in {stateName} State, then
                rolled up ward-by-ward and LGA-by-LGA. Sheets that were missing or unreadable are marked as
                such and excluded from totals — nothing is estimated. These collated figures are unofficial
                and may differ from INEC&apos;s declared totals; the original sheet is one tap away on every
                polling-unit page.
              </p>
            </div>
          </div>
          </>)}

          <ResultsDisclaimer />

        </div>
      </main>
    </div>
  );
}
