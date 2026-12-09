'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ChevronRight, ChevronLeft, Search, FileText, Landmark, Vote,
  AlertCircle, Loader2, MapPin, ExternalLink, RefreshCw,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import {
  IREV_STATES, IREV_GOV_2023, PRESIDENTIAL_2023_EID,
  type IrevLga, type IrevWard, type IrevPu,
} from '../data/irev2023';

type RaceKind = 'pres' | 'gov';

interface Selection {
  kind: RaceKind;
  eid: string;
  stateId: number;
  stateName: string;
  dateLabel: string;
}

type FetchState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };

function useJson<T>(url: string | null): [FetchState<T>, () => void] {
  const [state, setState] = useState<FetchState<T>>({ status: 'idle' });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    if (!url) { setState({ status: 'idle' }); return; }
    let alive = true;
    setState({ status: 'loading' });
    fetch(url)
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw new Error(body?.error || `request failed (${r.status})`);
        return body as T;
      })
      .then((data) => { if (alive) setState({ status: 'ready', data }); })
      .catch((e) => { if (alive) setState({ status: 'error', message: e instanceof Error ? e.message : String(e) }); });
    return () => { alive = false; };
  }, [url, nonce]);
  const retry = useCallback(() => setNonce((n) => n + 1), []);
  return [state, retry];
}

const inputCls = 'w-full pl-9 pr-3 py-2.5 rounded-xl border border-dim bg-card text-sm text-primary placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-emerald-500/40';

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputCls} />
    </div>
  );
}

function LoadingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted">
      <Loader2 size={16} className="animate-spin" /> {label}
    </div>
  );
}

function ErrorRow({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center">
      <AlertCircle size={20} className="text-amber-500" />
      <div className="text-sm text-muted max-w-sm">Could not reach the INEC IReV service. {message}</div>
      <button onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors">
        <RefreshCw size={13} /> Try again
      </button>
    </div>
  );
}

export default function Irev2023Page() {
  const [tab, setTab] = useState<RaceKind>('pres');
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t === 'gov' || t === 'pres') setTab(t);
  }, []);
  const [sel, setSel] = useState<Selection | null>(null);
  const [lga, setLga] = useState<IrevLga | null>(null);
  const [ward, setWard] = useState<IrevWard | null>(null);
  const [stateSearch, setStateSearch] = useState('');
  const [lgaSearch, setLgaSearch] = useState('');

  const lgasUrl = sel ? `/api/irev/lgas?election=${sel.eid}&state=${sel.stateId}` : null;
  const [lgasState, retryLgas] = useJson<{ lgas: IrevLga[] }>(lgasUrl);

  const pusUrl = sel && ward ? `/api/irev/pus?election=${sel.eid}&ward=${ward.id}` : null;
  const [pusState, retryPus] = useJson<{ pus: IrevPu[] }>(pusUrl);

  const pickState = (kind: RaceKind, stateId: number, stateName: string, eid: string, dateLabel: string) => {
    setSel({ kind, eid, stateId, stateName, dateLabel });
    setLga(null); setWard(null); setLgaSearch('');
  };
  const reset = () => { setSel(null); setLga(null); setWard(null); };

  const presStates = useMemo(
    () => IREV_STATES.filter((s) => s.name.toLowerCase().includes(stateSearch.toLowerCase())),
    [stateSearch],
  );
  const govStates = useMemo(
    () => IREV_GOV_2023.filter((s) => s.state.toLowerCase().includes(stateSearch.toLowerCase())),
    [stateSearch],
  );
  const filteredLgas = useMemo(() => {
    if (lgasState.status !== 'ready') return [];
    return lgasState.data.lgas.filter((l) => l.name.toLowerCase().includes(lgaSearch.toLowerCase()));
  }, [lgasState, lgaSearch]);

  const crumb = (label: string, onClick?: () => void) => (
    <button onClick={onClick} disabled={!onClick}
      className={`truncate max-w-[10rem] sm:max-w-none ${onClick ? 'text-accent hover:underline' : 'text-primary font-semibold cursor-default'}`}>
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-page">
      <Navbar />

      {/* Hero */}
      <div className="text-white" style={{ background: 'linear-gradient(135deg, #052e16 0%, #064e3b 55%, #022c22 100%)' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <Link href="/results" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200/80 hover:text-white transition-colors mb-3">
            <ChevronLeft size={14} /> Back to Results
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-black leading-tight">
            2023 Elections — INEC IReV Drill-Down
          </h1>
          <p className="text-sm text-emerald-100/80 mt-2 max-w-2xl">
            Browse official polling-unit result sheets (Form EC8A) exactly as uploaded to the INEC
            Results Viewing portal. Drill from State → LGA → Ward → Polling Unit.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">

        {/* Election pickers */}
        {!sel && (
          <>
            <div className="flex gap-2 mb-5">
              {([
                { id: 'pres' as const, label: '2023 Presidential', icon: Vote },
                { id: 'gov' as const, label: '2023 Governorship', icon: Landmark },
              ]).map((t) => (
                <button key={t.id} onClick={() => { setTab(t.id); setStateSearch(''); }}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                    tab === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-card text-primary border-dim hover:border-emerald-400'}`}>
                  <t.icon size={15} /> {t.label}
                </button>
              ))}
            </div>

            <div className="mb-5 max-w-md">
              <SearchBox value={stateSearch} onChange={setStateSearch} placeholder="Search state…" />
            </div>

            {tab === 'pres' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {presStates.map((s) => (
                  <button key={s.id}
                    onClick={() => pickState('pres', s.id, s.name, PRESIDENTIAL_2023_EID, '25 Feb 2023')}
                    className="card rounded-xl p-4 text-left hover:border-emerald-400 hover:shadow-md transition-all group">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold text-primary">{s.name}</div>
                        <div className="text-[11px] text-muted mt-0.5">Presidential · 25 Feb 2023</div>
                      </div>
                      <ChevronRight size={15} className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {govStates.map((s) => (
                    <button key={s.eid}
                      onClick={() => pickState('gov', s.stateId, s.state, s.eid, s.dateLabel)}
                      className="card rounded-xl p-4 text-left hover:border-emerald-400 hover:shadow-md transition-all group">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-bold text-primary">{s.state}</div>
                          <div className="text-[11px] text-muted mt-0.5">Governorship · {s.dateLabel}</div>
                        </div>
                        <ChevronRight size={15} className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted mt-4 flex items-start gap-1.5">
                  <AlertCircle size={12} className="text-amber-500 shrink-0 mt-0.5" />
                  Governorship elections did not hold in every state in 2023 — only the 31 states listed ran a governorship race (28 on 18 March, plus Bayelsa, Imo and Kogi off-cycle on 11 November).
                </p>
              </>
            )}
          </>
        )}

        {/* Drill-down */}
        {sel && (
          <>
            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs mb-6 flex-wrap">
              {crumb('Elections', reset)}
              <ChevronRight size={12} className="text-muted shrink-0" />
              {crumb(
                `${sel.stateName} — ${sel.kind === 'pres' ? 'Presidential' : 'Governorship'}`,
                lga ? () => { setLga(null); setWard(null); } : undefined,
              )}
              {lga && (<>
                <ChevronRight size={12} className="text-muted shrink-0" />
                {crumb(`${lga.name} LGA`, ward ? () => setWard(null) : undefined)}
              </>)}
              {ward && (<>
                <ChevronRight size={12} className="text-muted shrink-0" />
                {crumb(`${ward.name} Ward`)}
              </>)}
            </div>

            {/* Level: LGAs */}
            {!lga && (
              <div className="card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div>
                    <div className="text-xs text-muted uppercase tracking-widest mb-0.5">
                      {sel.kind === 'pres' ? 'Presidential' : 'Governorship'} · {sel.dateLabel}
                    </div>
                    <div className="text-lg font-bold text-primary">{sel.stateName} — Local Government Areas</div>
                  </div>
                  {lgasState.status === 'ready' && (
                    <span className="font-data text-xs font-bold text-muted">{lgasState.data.lgas.length} LGAs</span>
                  )}
                </div>
                {lgasState.status === 'ready' && (
                  <div className="mb-4 max-w-md">
                    <SearchBox value={lgaSearch} onChange={setLgaSearch} placeholder="Search LGA…" />
                  </div>
                )}
                {lgasState.status === 'loading' && <LoadingRow label="Loading LGAs from IReV…" />}
                {lgasState.status === 'error' && <ErrorRow message={lgasState.message} onRetry={retryLgas} />}
                {lgasState.status === 'ready' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredLgas.map((l) => (
                      <button key={l.id} onClick={() => { setLga(l); setWard(null); }}
                        className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-dim bg-card text-left hover:border-emerald-400 hover:bg-glow transition-colors group">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-primary truncate">{l.name}</div>
                          <div className="text-[11px] text-muted">{l.wards.length} wards</div>
                        </div>
                        <ChevronRight size={14} className="text-muted group-hover:text-accent shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Level: Wards */}
            {lga && !ward && (
              <div className="card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div>
                    <div className="text-xs text-muted uppercase tracking-widest mb-0.5">{sel.stateName} · {lga.name} LGA</div>
                    <div className="text-lg font-bold text-primary">Registration Areas (Wards)</div>
                  </div>
                  <span className="font-data text-xs font-bold text-muted">{lga.wards.length} wards</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {lga.wards.map((w) => (
                    <button key={w.id} onClick={() => setWard(w)}
                      className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl border border-dim bg-card text-left hover:border-emerald-400 hover:bg-glow transition-colors group">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-primary truncate">{w.name}</div>
                        <div className="text-[11px] text-muted">Ward {w.code}</div>
                      </div>
                      <ChevronRight size={14} className="text-muted group-hover:text-accent shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Level: Polling units */}
            {lga && ward && (
              <div className="card rounded-2xl p-5">
                <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                  <div>
                    <div className="text-xs text-muted uppercase tracking-widest mb-0.5">{sel.stateName} · {lga.name} · {ward.name}</div>
                    <div className="text-lg font-bold text-primary">Polling Units</div>
                  </div>
                  {pusState.status === 'ready' && (
                    <span className="font-data text-xs font-bold text-muted">
                      {pusState.data.pus.filter((p) => p.documentUrl).length}/{pusState.data.pus.length} sheets uploaded
                    </span>
                  )}
                </div>
                {pusState.status === 'loading' && <LoadingRow label="Loading polling units from IReV…" />}
                {pusState.status === 'error' && <ErrorRow message={pusState.message} onRetry={retryPus} />}
                {pusState.status === 'ready' && (
                  <div className="flex flex-col gap-2">
                    {pusState.data.pus.length === 0 && (
                      <div className="py-10 text-center text-sm text-muted">No polling units returned for this ward.</div>
                    )}
                    {pusState.data.pus.map((p) => (
                      <div key={p.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dim bg-card">
                        <div className="flex items-center gap-3 min-w-0">
                          <MapPin size={15} className="text-muted shrink-0" />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-primary truncate">{p.name}</div>
                            <div className="font-data text-[11px] text-muted">PU {p.code}</div>
                          </div>
                        </div>
                        {p.documentUrl ? (
                          <a href={p.documentUrl} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-colors shrink-0">
                            <FileText size={13} /> EC8A Sheet <ExternalLink size={11} />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-dim text-muted text-[11px] font-bold shrink-0">
                            No sheet uploaded
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        <p className="text-[11px] text-muted mt-8 flex items-start gap-1.5">
          <AlertCircle size={12} className="text-amber-500 shrink-0 mt-0.5" />
          Data is pulled live from the INEC Results Viewing (IReV) portal backend. EC8A sheets are the
          scanned polling-unit result forms as uploaded on election day; totals shown elsewhere on this
          site are based on officially declared results.
        </p>
      </div>
    </div>
  );
}
