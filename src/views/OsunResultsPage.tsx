'use client';

/**
 * /results/osun-2026 — 2026 Osun State Governorship Election.
 *
 * Mirrors the Ekiti 2026 live-results page structure (hero, tabs, drill-down
 * State → LGA → Ward → PU) but in its PRE-ELECTION state: the election holds
 * on Saturday 15 August 2026, so every polling unit is "Awaiting result".
 * Geography is real INEC data (30 LGAs · 332 wards · 3,763 PUs) served from
 * the server-built tree + /api/osun-pus per-ward registry.
 */

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  BarChart3, Users, UploadCloud, AlertTriangle, ChevronRight,
  MapPin, CalendarDays, Clock,
  Building2, ClipboardCheck, ShieldCheck, Trophy,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { fmtN } from '../components/ekiti/charts';
import { OSUN_META, OSUN_CANDIDATES, type OsunStateTree } from '@/data/osunRace';
import { aggregateOsunLive } from '@/data/osunLive';
import type { EradRecord } from '@/data/ekitiLive';
import OsunFinalSection from './OsunFinalSection';
import OsunDemographicsSection from '../components/osun/OsunDemographicsSection';
import OsunUploadSection from '../components/osun/OsunUploadSection';
import StateElectionParticipation from '../components/results/StateElectionParticipation';
import ElectionMapSection from '../components/results/ElectionMapSection';

type Tab = 'results' | 'demographics' | 'upload' | 'incidents' | 'map';
const TABS: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'results', label: 'Final Results', icon: BarChart3 },
  { id: 'demographics', label: 'Demographics', icon: Users },
  { id: 'upload', label: 'Election Result Via INEC IReV', icon: UploadCloud },
  { id: 'incidents', label: 'Incident Report', icon: AlertTriangle },
  { id: 'map', label: 'Election Map', icon: MapPin },
];

/* ── countdown (hydration-safe: renders after mount only) ────────────────── */
function useCountdown() {
  const [left, setLeft] = useState<null | { d: number; h: number; m: number; live: boolean }>(null);
  useEffect(() => {
    const target = new Date(OSUN_META.electionDayISO).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) { setLeft({ d: 0, h: 0, m: 0, live: true }); return; }
      const mins = Math.floor(diff / 60_000);
      setLeft({ d: Math.floor(mins / 1440), h: Math.floor((mins % 1440) / 60), m: mins % 60, live: false });
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, []);
  return left;
}

/* ── live standings (state-wide party totals from the collated feed) ─────── */
export interface OsunStandings { totals: Record<string, number>; totalValid: number; reported: number }

export function useOsunStandings(): OsunStandings | null {
  const [standings, setStandings] = useState<OsunStandings | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch('/api/osun-results')
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then((d: { records: EradRecord[] }) => {
          if (!alive || !Array.isArray(d.records)) return;
          const agg = aggregateOsunLive(d.records);
          const totals: Record<string, number> = {};
          let totalValid = 0, reported = 0;
          for (const w of agg.values()) {
            reported += w.reported;
            for (const [code, v] of Object.entries(w.results)) {
              totals[code] = (totals[code] ?? 0) + v;
              totalValid += v;
            }
          }
          // Gate on actual valid votes, not just reported PUs: a feed of
          // zero-vote records must NOT flip the banner into "Leading" mode.
          if (totalValid > 0) setStandings({ totals, totalValid, reported });
        })
        .catch(e => { console.error('osun standings fetch failed', e); });
    };
    load();
    const t = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return standings;
}

/* ── hero: Three-Party Race banner (dark green, per approved design) ─────── */
export function ThreePartyBanner({ compact = false }: { compact?: boolean }) {
  const cd = useCountdown();
  const live = useOsunStandings();
  // order the three candidates by current collated votes (pre-election order until data lands)
  const candidates = live
    ? [...OSUN_CANDIDATES].sort((a, b) => (live.totals[b.party] ?? 0) - (live.totals[a.party] ?? 0))
    : OSUN_CANDIDATES;
  return (
    <div className="osun-banner relative rounded-2xl overflow-hidden border border-emerald-900/60 shadow-lg"
      style={{ background: 'linear-gradient(150deg, #03170d 0%, #052e16 45%, #042412 100%)' }}>
      {/* ambient aurora glows (party colours) */}
      <span aria-hidden className="osun-blob pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full blur-3xl opacity-20" style={{ background: '#FFBF00' }} />
      <span aria-hidden className="osun-blob osun-blob-2 pointer-events-none absolute -bottom-28 left-1/3 h-80 w-80 rounded-full blur-3xl opacity-15" style={{ background: '#4169E1' }} />
      <span aria-hidden className="osun-blob osun-blob-3 pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full blur-3xl opacity-20" style={{ background: '#50C878' }} />

      {/* top strip */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pt-4">
        <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5">
          <CalendarDays size={13} className="text-emerald-300" />
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-emerald-200">Election Day</span>
          <span className="text-[10px] sm:text-[11px] font-bold text-white">{OSUN_META.dateLabel}</span>
        </span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-200">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
            </span>
            {live ? 'Live Collation — Unofficial' : 'Upcoming Election'}
          </span>
          <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-white">
            {live ? 'Leading Candidate & Runners-Up' : 'Top Three Candidates'}
          </span>
        </div>
      </div>

      {/* title */}
      <div className="px-4 sm:px-6 pt-4 text-center">
        <h1 className="font-display text-xl sm:text-3xl font-black uppercase tracking-tight text-white leading-tight">
          Osun State Governorship Election
        </h1>
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="h-px w-10 bg-emerald-500/50" />
          <span className="font-data text-sm sm:text-base font-black tracking-[0.4em] text-emerald-300">2026</span>
          <span className="h-px w-10 bg-emerald-500/50" />
        </div>
      </div>

      {/* candidates — social-media style profile story cards */}
      <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3.5 px-4 sm:px-6 pt-5">
        {candidates.map((c, i) => (
          <div key={c.party}
            className="osun-card group relative overflow-hidden rounded-2xl border border-white/10 bg-black/20 transition-transform duration-300 hover:-translate-y-1.5"
            style={{ animationDelay: `${i * 140}ms`, boxShadow: `0 0 0 0 ${c.color}00` }}>
            {/* party-colour hover glow */}
            <span aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ boxShadow: `inset 0 0 0 1.5px ${c.color}AA, 0 12px 40px -12px ${c.color}66` }} />

            {/* portrait */}
            <div className="relative h-60 sm:h-56 lg:h-64 overflow-hidden">
              <img src={c.photo} alt={`${c.name} — ${c.partyFull}`}
                className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.06]" />
              {/* cinematic wash */}
              <span aria-hidden className="absolute inset-0"
                style={{ background: `linear-gradient(to top, ${c.color}59 0%, ${c.color}26 34%, transparent 62%)` }} />
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3"
                style={{ background: 'linear-gradient(to top, rgba(2,16,10,0.95), rgba(2,16,10,0.35) 55%, transparent)' }} />
              {/* shimmer sweep on hover */}
              <span aria-hidden className="osun-shine pointer-events-none absolute inset-0" />

              {/* glass rank badge */}
              <span className="absolute left-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/10 font-data text-base font-black text-white backdrop-blur-md"
                style={{ textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}>
                {i + 1}
              </span>
              {/* party chip */}
              <span className="absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-slate-950 shadow"
                style={{ background: c.color }}>
                {c.party}
              </span>

              {/* identity block */}
              <div className="absolute inset-x-0 bottom-0 z-10 p-3.5">
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/75 leading-none">{c.first}</p>
                  <ShieldCheck size={13} style={{ color: c.color }} />
                </div>
                <p className="font-display text-2xl sm:text-xl lg:text-2xl font-black uppercase text-white leading-tight"
                  style={{ textShadow: '0 2px 12px rgba(0,0,0,0.55)' }}>{c.last}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wide"
                    style={{ borderColor: `${c.color}88`, color: c.color, background: `${c.color}1A` }}>
                    {c.partyFull}
                  </span>
                  {c.note && (
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[8px] font-black uppercase tracking-wide text-amber-950">
                      Incumbent Governor
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* engagement-style footer bar — live collated votes once results land */}
            {live ? (
              <div className="relative border-t border-white/10 bg-white/[0.04] px-3.5 py-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-data text-sm font-black text-white">
                    {fmtN(live.totals[c.party] ?? 0)}
                    <span className="ml-1 text-[9px] font-bold uppercase tracking-wider text-white/50">votes</span>
                    <span className="ml-1.5 text-[11px] font-black" style={{ color: c.color }}>
                      {live.totalValid > 0 ? (((live.totals[c.party] ?? 0) / live.totalValid) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </span>
                  <span className="rounded-full px-2 py-0.5 text-[8px] font-black uppercase tracking-widest"
                    style={i === 0
                      ? { background: c.color, color: '#02100a' }
                      : { border: '1px solid rgba(255,255,255,0.25)', color: 'rgba(255,255,255,0.65)' }}>
                    {i === 0 ? 'Leading' : 'Runner-up'}
                  </span>
                </div>
                <span className="block h-1 overflow-hidden rounded-full bg-white/10">
                  <span className="osun-pulse-bar block h-full rounded-full"
                    style={{ background: c.color, width: `${live.totalValid > 0 ? Math.max(2, ((live.totals[c.party] ?? 0) / live.totalValid) * 100) : 0}%` }} />
                </span>
              </div>
            ) : (
              <div className="relative flex items-center justify-between border-t border-white/10 bg-white/[0.04] px-3.5 py-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <span className="osun-pulse-bar block h-full rounded-full" style={{ background: c.color, width: '38%' }} />
                </span>
                <span className="ml-3 text-[9px] font-black uppercase tracking-widest text-white/50">Awaiting votes</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* stats strip */}
      <div className="mx-4 sm:mx-6 mt-4 grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-xl border border-emerald-800/50 bg-emerald-800/40">
        {[
          { icon: Trophy, label: 'LGAs required to win', value: String(OSUN_META.lgasToWin), sub: `out of ${OSUN_META.totalLGAs} LGAs + simple majority` },
          { icon: ClipboardCheck, label: 'Total Polling Unit Results (PUs) expected', value: fmtN(OSUN_META.totalPUs), sub: 'across the state' },
          { icon: MapPin, label: 'Wards in the state', value: String(OSUN_META.totalWards), sub: 'registration areas' },
          { icon: Building2, label: 'Local Government Areas (LGA)', value: String(OSUN_META.totalLGAs), sub: 'collation centres' },
        ].map(s => (
          <div key={s.label} className="flex items-center gap-3 bg-[#062b17] px-3.5 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10">
              <s.icon size={15} className="text-emerald-300" />
            </span>
            <div className="min-w-0">
              <p className="font-data text-xl sm:text-2xl font-black leading-none text-white">{s.value}</p>
              <p className="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-200/80 leading-tight">{s.label}</p>
              <p className="text-[9px] text-emerald-100/50 leading-tight">{s.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* countdown + footer line */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4">
        <div className="flex items-center gap-2 text-[11px] text-emerald-100/80">
          <span className="text-emerald-400 font-black">“</span>
          <span className="font-bold text-emerald-100">Your Vote. Your Voice. Our Future.</span>
          <span className="hidden sm:inline text-emerald-100/60">— let&apos;s build the Osun of our dreams together.</span>
        </div>
        <div className="flex items-center gap-2">
          <Clock size={13} className="text-emerald-300" />
          {cd ? (
            cd.live ? (
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300">Polls are open — results expected soon</span>
            ) : (
              <span className="flex items-center gap-1.5">
                {[[cd.d, 'days'], [cd.h, 'hrs'], [cd.m, 'mins']].map(([v, u]) => (
                  <span key={u as string} className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-center">
                    <span className="font-data text-sm font-black text-white">{v}</span>
                    <span className="ml-1 text-[9px] font-bold uppercase text-emerald-300">{u}</span>
                  </span>
                ))}
                <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200/70">to election day</span>
              </span>
            )
          ) : (
            <span className="text-[11px] font-bold text-emerald-200/60">Counting down…</span>
          )}
        </div>
      </div>
      {!compact && (
        <div className="relative border-t border-emerald-800/50 px-4 sm:px-6 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-emerald-300/70">
          Independent · Credible · Transparent
        </div>
      )}

      <style jsx>{`
        .osun-card {
          opacity: 0;
          animation: osun-rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes osun-rise {
          from { opacity: 0; transform: translateY(18px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .osun-shine {
          background: linear-gradient(105deg, transparent 40%, rgba(255, 255, 255, 0.18) 50%, transparent 60%);
          transform: translateX(-120%);
        }
        .osun-card:hover .osun-shine {
          animation: osun-sweep 0.9s ease forwards;
        }
        @keyframes osun-sweep {
          to { transform: translateX(120%); }
        }
        .osun-blob {
          animation: osun-float 14s ease-in-out infinite;
        }
        .osun-blob-2 { animation-duration: 18s; animation-delay: -6s; }
        .osun-blob-3 { animation-duration: 16s; animation-delay: -10s; }
        @keyframes osun-float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(24px, 18px) scale(1.12); }
        }
        .osun-pulse-bar {
          animation: osun-breathe 2.6s ease-in-out infinite;
          transform-origin: left;
        }
        @keyframes osun-breathe {
          0%, 100% { transform: scaleX(0.35); opacity: 0.65; }
          50% { transform: scaleX(1); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .osun-card { animation: none; opacity: 1; }
          .osun-blob, .osun-pulse-bar { animation: none; }
          .osun-card:hover .osun-shine { animation: none; }
        }
      `}</style>
    </div>
  );
}

/* ── pre-election placeholder panel ──────────────────────────────────────── */
function PreElectionPanel({ icon: Icon, title, body }: { icon: typeof UploadCloud; title: string; body: string }) {
  return (
    <div className="card rounded-2xl p-8 sm:p-12 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-glow">
        <Icon size={24} className="text-accent" />
      </span>
      <h3 className="font-display mt-4 text-lg font-black text-primary">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-secondary leading-relaxed">{body}</p>
      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-default bg-surface px-3 py-1.5 text-[11px] font-bold text-muted">
        <CalendarDays size={12} className="text-accent" /> Goes live on {OSUN_META.dateLabel}
      </p>
    </div>
  );
}

/* ── main page ───────────────────────────────────────────────────────────── */
export default function OsunResultsPage({ tree, initialLga, initialTab = 'results' }: { tree: OsunStateTree; initialLga?: string; initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);

  // deep-link the active tab (?tab=demographics|upload|incidents) for shareable views
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t === 'demographics' || t === 'upload' || t === 'incidents' || t === 'map' || t === 'results') setTab(t);
  }, []);
  const selectTab = (t: Tab) => {
    setTab(t);
    const url = new URL(window.location.href);
    if (t === 'results') url.searchParams.delete('tab'); else url.searchParams.set('tab', t);
    window.history.replaceState(null, '', url.toString());
  };

  // From the IReV pending-download modal: write the ?pu= deep link then switch
  // to the results tab — OsunFinalSection mounts fresh and drills straight to
  // the polling unit (same mechanism as sharing a ?pu= URL).
  const goToPendingPU = useCallback((p: { puId: string }) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('tab');
    url.searchParams.set('pu', p.puId);
    window.history.replaceState(null, '', url.toString());
    setTab('results');
    return true;
  }, []);

  return (
    <div className="min-h-screen bg-page text-primary flex flex-col">
      <Navbar />

      <main className="section-wrapper flex-1 w-full py-6 sm:py-8 space-y-6">
        {/* breadcrumb back to hub */}
        <div className="flex items-center gap-1.5 text-xs text-muted">
          <Link href="/results?tab=gubernatorial" className="hover:text-accent font-semibold">Election Results</Link>
          <ChevronRight size={12} />
          <span className="font-bold text-primary">Osun 2026 Governorship</span>
        </div>

        <StateElectionParticipation
          stateName="Osun State"
          electionDate={OSUN_META.dateLabel}
          status="Final result declared"
          description="The 2026 result is final. Join the trained citizen network now so future Osun polling-unit activity can be documented, verified, and shared safely."
          facts={[
            { label: 'LGAs', value: fmtN(OSUN_META.totalLGAs) },
            { label: 'Wards', value: fmtN(OSUN_META.totalWards) },
            { label: 'Polling Units', value: fmtN(OSUN_META.totalPUs) },
          ]}
          primaryCta={{ label: 'Join the eyewitness network', href: '/role-select' }}
          secondaryCta={{ label: 'Support future coverage', href: '/donate' }}
        />

        {/* tabs */}
        <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-default bg-surface p-1.5">
          {TABS.map(t => (
            <button key={t.id} onClick={() => selectTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-accent text-white shadow' : 'text-secondary hover:text-accent'
              }`}>
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>

        {tab === 'results' && <OsunFinalSection tree={tree} initialLga={initialLga} />}
        {tab === 'map' && <ElectionMapSection election="osun-2026" />}


        {tab === 'demographics' && <OsunDemographicsSection />}

        {tab === 'upload' && <OsunUploadSection tree={tree} onNavigateToPendingPU={goToPendingPU} />}

        {tab === 'incidents' && (
          <PreElectionPanel icon={AlertTriangle} title="Incident reporting opens on election day"
            body="Verified eyewitness reporters across Osun's 3,763 polling units will file incident reports (late opening, BVAS issues, disruptions) in real time once polls open at 8:30 AM on election day." />
        )}
      </main>

      <Footer />
    </div>
  );
}
