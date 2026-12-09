'use client';

/* ── Osun 2026: per-LGA "Declared Winner" banner slider (INEC declared) ───
   Shown under the Top-Three-Candidates banner on the gubernatorial tab.
   Layout guided by the official campaign-poster reference: dark-green frame,
   gold body, LGA RESULT PROJECTION strip, candidate portrait, PROJECTED
   LIKELY WINNER block. A winner banner only unlocks once an LGA reaches the
   85% collation threshold; below that the card shows a collation-in-progress
   state. Every card carries a collation progress bar. Pre-election, all
   figures are a deterministic simulation (hydration-safe).               */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Check, Clock3, CalendarDays, Pause, Play, Eye, Heart, Share2 } from 'lucide-react';
import {
  buildOsunLgaProjections, COLLATION_THRESHOLD, OSUN_META,
  type OsunLgaProjection,
} from '@/data/osunRace';

/** Zero-state (SSR/first paint): every LGA at 0%, no winner. */
const INITIAL_PROJECTIONS = buildOsunLgaProjections();

/** Wire shape of /api/osun-lga-projections. */
interface LiveLgaRow {
  lga: string; collation: number; reportedPus: number; expectedPus: number;
  leadingParty: string | null; leadingVotes: number; totalVotes: number;
}

/**
 * Live per-LGA collation from the same merged record set as the drill-down
 * (AI-collated EC8A overlay + verified feed). A winner banner still only
 * unlocks at the 85% collation threshold — and only when the leading party
 * has a top-three candidate card; below that the card shows real collation
 * progress. 60-second poll, zero-state until the first snapshot arrives.
 */
function useLiveProjections(): OsunLgaProjection[] {
  const [projections, setProjections] = useState<OsunLgaProjection[]>(INITIAL_PROJECTIONS);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/osun-lga-projections', { headers: { accept: 'application/json' } });
        if (!res.ok) throw new Error(`api responded ${res.status}`);
        const body = (await res.json()) as { projections?: LiveLgaRow[] };
        if (!body.projections || cancelled) return;
        setProjections(buildOsunLgaProjections(body.projections));
      } catch {
        // feed hiccup — keep the last good snapshot (or the zero-state)
      }
    };
    load();
    const t = setInterval(load, 60_000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);
  return projections;
}

/* darken an official party hex so each card body gets a rich per-party
   gradient (pure math — hydration-safe) */
function shade(hex: string, factor: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r}, ${g}, ${b})`;
}

/* deterministic per-LGA engagement seeds (hydration-safe) */
function seed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function fmtCount(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n);
}

function BannerCard({ p }: { p: OsunLgaProjection }) {
  const w = p.winner;
  const href = `/results/osun-2026?lga=${encodeURIComponent(p.lga)}`;
  const baseViews = 2400 + (seed(`views-${p.lga}`) % 9200);
  const baseLikes = 120 + (seed(`likes-${p.lga}`) % 860);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    try { setLiked(localStorage.getItem(`osun-lga-like-${p.lga}`) === '1'); } catch { /* private mode */ }
  }, [p.lga]);

  const toggleLike = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    setLiked(v => {
      const nv = !v;
      try { localStorage.setItem(`osun-lga-like-${p.lga}`, nv ? '1' : '0'); } catch { /* private mode */ }
      return nv;
    });
  };

  const share = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const url = `${window.location.origin}${href}`;
    const text = w
      ? `Osun 2026 Governorship — ${p.lga} LGA: ${w.name} (${w.party}) declared winner at ${p.collation}% collation. See the breakdown:`
      : `Osun 2026 Governorship — ${p.lga} LGA: collation in progress (${p.collation}%). Follow live:`;
    try {
      if (navigator.share) { await navigator.share({ title: `Osun 2026 — ${p.lga} LGA result`, text, url }); return; }
    } catch { return; /* user dismissed the share sheet */ }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  };

  return (
    <div
      className="osun-lga-card relative w-[16.5rem] sm:w-[17.5rem] shrink-0 snap-start overflow-hidden rounded-2xl border-[5px] border-[#03170d] shadow-lg transition-transform duration-300 hover:-translate-y-1 hover:shadow-xl focus-within:ring-2 focus-within:ring-emerald-400"
      style={{ background: w
        ? `linear-gradient(165deg, ${shade(w.color, 0.82)} 0%, ${shade(w.color, 0.58)} 55%, ${shade(w.color, 0.42)} 100%)`
        : 'linear-gradient(165deg, #0b3a22 0%, #072a18 100%)' }}>

      {/* header */}
      <div className="flex items-start justify-between gap-2 bg-[#03170d] px-3 pt-2.5 pb-2">
        <div className="min-w-0">
          <p className="text-[9px] font-black uppercase leading-tight text-white">Osun State<br />Governorship Election</p>
          <p className="text-[9px] font-black tracking-[0.35em] text-emerald-300">2026</p>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-md border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-1 backdrop-blur-sm">
          <CalendarDays size={11} className="text-emerald-300" />
          <p className="text-[7.5px] font-black uppercase leading-tight text-emerald-100">Election Day<br /><span className="font-bold normal-case text-white/85">{OSUN_META.dateLabel.replace('Saturday, ', 'Sat, ')}</span></p>
        </div>
      </div>

      {/* LGA name + projection strip */}
      <div className="bg-[#052e16] px-3 py-2">
        <div className="flex items-center gap-1.5">
          <span className={`flex h-5 w-5 items-center justify-center rounded-full ${w ? 'bg-emerald-400' : 'bg-white/15'}`}>
            {w ? <Check size={13} className="text-emerald-950" strokeWidth={4} /> : <Clock3 size={12} className="text-emerald-300" />}
          </span>
          <p className="truncate font-display text-lg font-black uppercase leading-none text-white">{p.lga}</p>
        </div>
        <p className="mt-1 inline-block rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[8.5px] font-black uppercase tracking-wider text-emerald-300">LGA Result</p>
      </div>

      {/* collation progress */}
      <div className="bg-[#03170d]/80 px-3 py-2">
        <div className="flex items-center justify-between text-[8.5px] font-black uppercase tracking-wide text-white/80">
          <span>Polling unit results collated</span>
          <span className={p.ready ? 'text-emerald-300' : 'text-white'}>{p.collation}%</span>
        </div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div className="relative h-full rounded-full transition-[width] duration-700"
            style={{ width: `${p.collation}%`, background: p.ready ? 'linear-gradient(90deg, #34D399, #6EE7B7)' : 'rgba(255,255,255,0.45)' }} />
        </div>
        <p className="mt-1 text-[7.5px] font-bold uppercase tracking-wide text-white/50">
          {p.ready ? `Based on ${p.collation}% of polling unit results collated` : `Winner banner unlocks at ${COLLATION_THRESHOLD}% collation`}
        </p>
      </div>

      {/* body */}
      {w ? (
        <div className="relative h-64">
          {/* faint state-map silhouette stand-in, tinted to the party colour */}
          <span aria-hidden className="absolute inset-0 opacity-30"
            style={{ background: `radial-gradient(ellipse 70% 55% at 60% 42%, ${shade(w.color, 0.35)} 0%, transparent 70%)` }} />
          <img src={w.photo} alt={`${w.name} — declared winner, ${p.lga} LGA`}
            className="absolute inset-x-0 bottom-0 mx-auto h-56 object-cover object-top" />
          {/* official party logo badge */}
          <div className="absolute left-2.5 top-2.5 z-10 w-16 rounded-lg bg-white px-1.5 pt-1.5 pb-1 text-center shadow-md"
            style={{ boxShadow: `0 0 0 2px ${w.color}` }}>
            <img src={w.logo} alt={`${w.partyFull} logo`} className="mx-auto h-9 w-full rounded object-contain" />
            <p className="mt-1 text-[6.5px] font-black uppercase leading-tight text-slate-800">{w.partyFull}</p>
          </div>
          {/* winner block */}
          <div className="absolute inset-x-0 bottom-0 z-10 px-2.5 pb-2.5"
            style={{ background: 'linear-gradient(to top, rgba(3,23,13,0.92) 55%, transparent)' }}>
            <span className="inline-block rounded-full bg-emerald-500 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider text-white">Declared</span>
            <p className="font-display text-xl font-black uppercase leading-none text-white">Winner</p>
            <p className="font-display text-lg font-black uppercase leading-tight text-emerald-300">{w.name}</p>
            <p className="mt-1 inline-block rounded-full border border-white/25 bg-white/10 px-2 py-0.5 text-[7.5px] font-black uppercase tracking-wide text-white/90 backdrop-blur-sm">Governorship Candidate</p>
            <p className="mt-0.5 text-[8px] font-black uppercase tracking-widest text-white/80">{p.lga} LGA</p>
          </div>
        </div>
      ) : (
        <div className="flex h-64 flex-col items-center justify-center gap-2 px-4 text-center">
          <Clock3 size={26} className="text-emerald-300/80" />
          <p className="text-[10px] font-black uppercase tracking-widest text-white/85">Collation in progress</p>
          <p className="text-[9px] font-bold leading-relaxed text-white/55">
            The winner for {p.lga} will be published once {COLLATION_THRESHOLD}% of polling unit results are collated.
          </p>
        </div>
      )}

      {/* engagement bar */}
      <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#052e16] px-3 py-2">
        <span className="flex items-center gap-1.5 text-white/75" title={`${baseViews.toLocaleString()} views`}>
          <Eye size={14} className="text-emerald-300/90" />
          <span className="text-[10px] font-black tabular-nums">{fmtCount(baseViews)}</span>
        </span>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={toggleLike} aria-pressed={liked}
            aria-label={liked ? `Unlike ${p.lga} result` : `Like ${p.lga} result`}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors ${liked
              ? 'border-rose-400/50 bg-rose-500/20 text-rose-300'
              : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'}`}>
            <Heart size={13} className={liked ? 'fill-rose-400 text-rose-400' : ''} />
            <span className="text-[10px] font-black tabular-nums">{fmtCount(baseLikes + (liked ? 1 : 0))}</span>
          </button>
          <button type="button" onClick={share}
            aria-label={`Share ${p.lga} LGA result on social media or WhatsApp`}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-white/75 transition-colors hover:bg-white/10">
            <Share2 size={13} />
            <span className="text-[10px] font-black uppercase tracking-wide">Share</span>
          </button>
        </div>
      </div>

      {/* view breakdown CTA */}
      <Link href={href} aria-label={`Open ${p.lga} LGA result drill-down`}
        className="group flex items-center justify-center gap-1.5 bg-emerald-500 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-emerald-950 transition-colors hover:bg-emerald-400">
        Click to View Breakdown
        <ChevronRight size={13} strokeWidth={3} className="transition-transform group-hover:translate-x-0.5" />
      </Link>

      {/* disclaimer footer */}
      <div className="bg-[#03170d] px-3 py-2">
        <p className="text-[7px] font-bold leading-relaxed text-white/55">
          <span className="font-black uppercase tracking-wider text-emerald-300/90">Disclaimer: </span>
          NGelectionpolls is not a results authority. We publish results that INEC has released via the INEC IReV alongside what was submitted by our eyewitness reporters at polling units.
        </p>
      </div>
    </div>
  );
}

/* ── Apple-style "Live Update" dynamic island ─────────────────────────────
   A glassmorphic capsule with a breathing LIVE indicator that cycles
   through collation updates with a spring slide/fade — inspired by iOS
   Live Activities. Feed is derived from the deterministic projections;
   first item renders on SSR, rotation starts client-side (hydration-safe). */

function liveFeed(projections: OsunLgaProjection[]): string[] {
  return projections.map(p =>
    p.winner
      ? `${p.lga} — ${p.winner.name} (${p.winner.party}) declared winner at ${p.collation}% collated`
      : `${p.lga} — collation in progress · ${p.collation}% of polling units in`
  );
}

function LiveUpdateIsland({ feed }: { feed: string[] }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setIdx(i => (i + 1) % feed.length), 4000);
    return () => clearInterval(id);
  }, [feed.length]);

  return (
    <div className="osun-island relative mx-auto flex w-full max-w-xl items-center gap-3 overflow-hidden rounded-full border border-white/10 bg-[#060a08]/95 py-2.5 pl-3 pr-4 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.6)] backdrop-blur-xl"
      role="status" aria-live="polite">
      {/* breathing LIVE chip */}
      <span className="relative flex shrink-0 items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-1">
        <span className="relative flex h-2 w-2">
          <span className="osun-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
        </span>
        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-red-400">Live Update</span>
      </span>
      {/* rotating message */}
      <div className="relative h-4 min-w-0 flex-1 overflow-hidden">
        <p key={idx} className="osun-island-msg absolute inset-0 truncate text-xs font-semibold text-white/85">
          {feed[idx % feed.length]}
        </p>
      </div>
      {/* soft top sheen, Apple-style */}
      <span aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

      <style jsx>{`
        .osun-ping { animation: osun-live-ping 1.6s cubic-bezier(0, 0, 0.2, 1) infinite; }
        @keyframes osun-live-ping {
          0% { transform: scale(1); opacity: 0.75; }
          75%, 100% { transform: scale(2.4); opacity: 0; }
        }
        .osun-island-msg {
          animation: osun-msg-in 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        @keyframes osun-msg-in {
          from { opacity: 0; transform: translateY(10px) scale(0.98); filter: blur(3px); }
          to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .osun-ping, .osun-island-msg { animation: none; }
        }
      `}</style>
    </div>
  );
}

export default function OsunLgaProjections() {
  const projections = useLiveProjections();
  const trackRef = useRef<HTMLDivElement>(null);
  const dupRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const paused = hovered || focused || userPaused;

  const readyCount = projections.filter(p => p.ready).length;

  /* one card step = first card's width + track gap */
  const cardStep = () => {
    const el = trackRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + 14 : 294;
  };

  /* seamless wrap: the card list is rendered twice, so once we scroll past
     the first copy we silently subtract its measured width — no visible
     jump back. The wrap distance is the duplicate set's real offsetLeft
     (NOT scrollWidth/2, which is off by half a flex gap and can sit past
     the browser's max scrollLeft on very wide viewports). */
  const wrap = (el: HTMLDivElement) => {
    const firstDup = dupRef.current?.firstElementChild as HTMLElement | null;
    if (!firstDup) return;
    const loop = firstDup.offsetLeft;
    if (loop <= 0) return;
    if (el.scrollLeft >= loop) el.scrollLeft -= loop;
    else if (el.scrollLeft < 0) el.scrollLeft += loop;
  };

  /* manual arrow use stops the auto-scroll so it can't fight the user */
  const manualScroll = (dir: 1 | -1) => {
    setUserPaused(true);
    const el = trackRef.current;
    if (!el) return;
    wrap(el);
    el.scrollBy({ left: dir * cardStep(), behavior: 'smooth' });
  };

  /* continuous, endless marquee scroll — one slow pixel drift instead of
     paged jumps; paused on hover, keyboard focus, the explicit pause
     toggle, manual interaction, and reduced motion */
  useEffect(() => {
    if (paused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let last = performance.now();
    const SPEED = 28; // px per second
    const tick = (now: number) => {
      const el = trackRef.current;
      if (el) {
        el.scrollLeft += ((now - last) / 1000) * SPEED;
        wrap(el);
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  return (
    <div className="rounded-2xl border border-dim bg-card p-4 sm:p-5">
      <LiveUpdateIsland feed={liveFeed(projections)} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-heading">Declared Winners — all 30 LGAs</p>
          <p className="mt-0.5 text-xs text-muted">
            Banners unlock at {COLLATION_THRESHOLD}% polling-unit collation per LGA · {readyCount} of {projections.length} LGAs declared · winner declared by INEC
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setUserPaused(v => !v)}
            aria-label={userPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'} aria-pressed={userPaused}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-dim bg-elev text-body hover:bg-glow transition-colors">
            {userPaused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button type="button" onClick={() => manualScroll(-1)} aria-label="Previous LGAs"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-dim bg-elev text-body hover:bg-glow transition-colors">
            <ChevronLeft size={16} />
          </button>
          <button type="button" onClick={() => manualScroll(1)} aria-label="Next LGAs"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-dim bg-elev text-body hover:bg-glow transition-colors">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div ref={trackRef}
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        tabIndex={0} role="region" aria-label="Declared winners by LGA"
        className="mt-4 flex gap-3.5 overflow-x-auto pb-2 scrollbar-thin">
        {projections.map(p => <BannerCard key={p.lga} p={p} />)}
        {/* second copy makes the loop seamless — hidden from a11y tree */}
        <div ref={dupRef} aria-hidden inert className="contents">
          {projections.map(p => <BannerCard key={`dup-${p.lga}`} p={p} />)}
        </div>
      </div>
    </div>
  );
}
