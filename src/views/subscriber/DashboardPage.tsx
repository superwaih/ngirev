'use client';

import { useState, useEffect } from 'react';
import {
  Bell, Clock, MapPin, CheckCircle2, FileText,
  Users, ShieldCheck, Calendar,
  AlertTriangle, Activity, BarChart3, Eye, Radio, Flag,
  ArrowUpRight, MoreHorizontal, ClipboardList, Heart,
  Plus, Star
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { WATCHLIST_KEY, readWatchlist, watchedUnits, type WatchPU } from '@/data/watchlist';
import { getRecentDonations, onCommunityChange, type DonationRecord } from '@/data/communityLedger';
import DonateComposer, { type Allocation } from '@/components/donations/DonateComposer';

const STATS = [
  {
    icon: ClipboardList,
    label: 'Units Followed',
    value: '12',
    sub: '+3 this week',
    trend: 'up',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },
  {
    icon: CheckCircle2,
    label: 'Verified Results',
    value: '38',
    sub: '+6 today',
    trend: 'up',
    color: 'text-accent',
    bg: 'bg-accent/10',
  },
  {
    icon: Flag,
    label: 'Flags Submitted',
    value: '2',
    sub: '1 under review',
    trend: 'neutral',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Calendar,
    label: 'Election Countdown',
    value: '14d',
    sub: 'Feb 15 · Governorship',
    trend: 'neutral',
    color: 'text-green-600',
    bg: 'bg-green-500/10',
  },
];

const RECENT_RESULTS = [
  {
    id: 'PU 003',
    type: 'Ikeja Ward 5',
    description: 'Presidential — LP 412 · APC 298 · PDP 187 · NNPP 41',
    time: '12m ago',
    status: 'verified',
  },
  {
    id: 'PU 011',
    type: 'Ikeja Ward 5',
    description: 'Governorship — APC 356 · LP 301 · PDP 144',
    time: '38m ago',
    status: 'verified',
  },
  {
    id: 'PU 007',
    type: 'Ikeja Ward 4',
    description: 'Result sheet under collation review by LGA desk',
    time: '1h ago',
    status: 'pending',
  },
  {
    id: 'PU 014',
    type: 'Ikeja Ward 6',
    description: 'Vote tally mismatch flagged against EC8A sheet',
    time: '2h ago',
    status: 'flagged',
  },
];

const ACTIVITY_FEED = [
  {
    icon: Radio,
    text: 'Lagos State Desk broadcast: 18 of 20 wards in Ikeja LGA have reported.',
    time: '20m ago',
    type: 'broadcast',
  },
  {
    icon: CheckCircle2,
    text: 'PU 003 presidential result has been verified and published.',
    time: '1h ago',
    type: 'success',
  },
  {
    icon: AlertTriangle,
    text: 'Inconsistency flagged at PU 011 — collation mismatch under review.',
    time: '2h ago',
    type: 'warning',
  },
  {
    icon: Users,
    text: '4 eyewitnesses are now reporting from units you follow.',
    time: '3h ago',
    type: 'info',
  },
];

const QUICK_ACTIONS = [
  { icon: BarChart3,     label: 'View Results', to: '/subscriber/election-results', color: 'bg-accent' },
  { icon: Flag,          label: 'Flag Inconsistency', to: '/subscriber/incidents', color: 'bg-amber-500' },
  { icon: ClipboardList, label: 'Polling Units', to: '/subscriber/polling-units', color: 'bg-blue-500' },
  { icon: Eye,           label: 'Eyewitness Reports', to: '/subscriber/reports', color: 'bg-purple-500' },
];

const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  verified: { label: 'Verified',  cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20' },
  pending:  { label: 'Pending',   cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20' },
  flagged:  { label: 'Flagged',   cls: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20' },
};

const FEED_COLORS: Record<string, string> = {
  broadcast: 'bg-blue-500/10 text-blue-500',
  success:   'bg-green-500/10 text-green-600',
  warning:   'bg-amber-500/10 text-amber-600',
  info:      'bg-accent/10 text-accent',
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const ALLOCATIONS: Allocation[] = ['stipend', 'platform', 'verification', 'most'];

const ALLOC_LABELS: Record<string, string> = {
  stipend: 'Reporter Stipends',
  platform: 'Platform & Tech',
  verification: 'Verification',
  most: 'Where needed most',
};

export default function SubscriberDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [greeting, setGreeting] = useState('Welcome');
  useEffect(() => { setGreeting(getGreeting()); }, []);
  const [dismissedAlert, setDismissedAlert] = useState(false);

  /* Donation flow — subscribers arriving from a public "Donate" CTA land here
     with ?intent=donate (+ optional amount/allocation) to complete the gift. */
  const donateIntent = searchParams.get('intent') === 'donate';
  const donateAmountRaw = searchParams.get('amount');
  const donateAmount = donateAmountRaw ? Number(donateAmountRaw.replace(/\D/g, '')) || undefined : undefined;
  const allocParam = searchParams.get('allocation');
  const donateAllocation = allocParam && ALLOCATIONS.includes(allocParam as Allocation)
    ? (allocParam as Allocation)
    : undefined;
  useEffect(() => {
    if (donateIntent) {
      document.getElementById('subscriber-donate')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [donateIntent]);

  /* Most recent donations — read on mount (hydration-safe) and kept in sync
     whenever a donation is completed anywhere in the app. */
  const [recentDonations, setRecentDonations] = useState<DonationRecord[]>([]);
  useEffect(() => {
    setRecentDonations(getRecentDonations(10));
    return onCommunityChange(() => setRecentDonations(getRecentDonations(10)));
  }, []);

  /* Live watchlist — read on mount (hydration-safe) and kept in sync when the
     subscriber edits it in Settings → Followed Area (storage event fires across
     tabs; we also re-read when the window regains focus for same-tab edits). */
  const [watched, setWatched] = useState<WatchPU[]>([]);
  useEffect(() => {
    const sync = () => setWatched(watchedUnits(readWatchlist()));
    sync();
    const onStorage = (e: StorageEvent) => { if (e.key === WATCHLIST_KEY) sync(); };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', sync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const watchStates = Array.from(new Set(watched.map(p => p.state)));
  const watchLgas = Array.from(new Set(watched.map(p => p.lga)));
  const watchWards = Array.from(new Set(watched.map(p => p.ward)));
  const followSummary = (items: string[], one: (v: string) => string, many: (n: number) => string) =>
    watched.length === 0 ? 'None yet' : items.length === 1 ? one(items[0]) : many(items.length);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] mx-auto">

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 mb-4 sm:mb-6 mt-1 sm:mt-0">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-bold text-primary leading-tight">
            {greeting}, Ngozi 👋
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1 flex items-center gap-1.5">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">Following · Ikeja Ward 5 · Lagos State</span>
          </p>
        </div>

        {/* Desktop header actions */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-bold text-green-600 dark:text-green-400">Election Active</span>
          </div>
          <button onClick={() => router.push('/subscriber/messages')} className="nav-icon-btn relative">
            <Bell size={19} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center font-bold text-white text-sm shadow-sm cursor-pointer"
            onClick={() => router.push('/subscriber/settings')}>
            NA
          </div>
        </div>
      </div>

      {/* ── Alert Banner ── */}
      {!dismissedAlert && (
        <div className="flex items-start gap-3 rounded-xl sm:rounded-2xl p-3 sm:p-4 mb-4 sm:mb-6 border shadow-sm"
          style={{ background: 'var(--accent-glow)', borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)' }}>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-accent/20 flex items-center justify-center shrink-0 mt-0.5">
            <Activity size={14} className="sm:w-[15px] sm:h-[15px]" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] sm:text-sm font-semibold text-primary leading-snug">
              Live collation in progress — 18 of 20 wards reported in Ikeja LGA
            </p>
            <p className="text-[11px] sm:text-xs text-muted mt-1 leading-snug">
              Verified results are updating in real time. Review the latest figures as they come in.
            </p>
            <div className="mt-2.5 w-full rounded-full h-1.5 bg-black/10">
              <div className="h-1.5 rounded-full bg-accent" style={{ width: '90%' }} />
            </div>
            <p className="text-[10px] sm:text-xs text-muted mt-1.5 font-medium">18 of 20 wards reported</p>
          </div>
          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
            <button onClick={() => setDismissedAlert(true)} className="nav-icon-btn w-6 h-6 sm:w-8 sm:h-8">
              <MoreHorizontal size={14} className="sm:w-4 sm:h-4" />
            </button>
            <button onClick={() => router.push('/subscriber/election-results')}
              className="hidden sm:flex btn-primary text-xs px-3 py-1.5 shrink-0">
              View Results →
            </button>
          </div>
        </div>
      )}

      {/* ── Stats Cards ── */}
      {/* Mobile: horizontal scroll snap area. Desktop: grid */}
      <div className="flex overflow-x-auto lg:grid lg:grid-cols-4 gap-3 sm:gap-4 mb-5 sm:mb-6 snap-x snap-mandatory scrollbar-hide pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:pb-0">
        {STATS.map(({ icon: Icon, label, value, sub, color, bg }) => (
          <div key={label} className="card p-3 sm:p-5 min-w-[140px] sm:min-w-0 flex-shrink-0 snap-center">
            <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl ${bg} flex items-center justify-center mb-2.5 sm:mb-3`}>
              <Icon size={15} className={`sm:w-[17px] sm:h-[17px] ${color}`} />
            </div>
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-muted mb-0.5 sm:mb-1 truncate">{label}</p>
            <p className={`font-display text-lg sm:text-2xl font-bold ${color} leading-none`}>{value}</p>
            <p className="text-[10px] sm:text-xs text-muted mt-1 sm:mt-1.5 truncate">{sub}</p>
          </div>
        ))}
      </div>

      {/* ── Complete a Donation ── */}
      <div id="subscriber-donate" className="scroll-mt-24 mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          <div className="lg:col-span-2 card p-5 flex flex-col justify-center">
            <span className="badge-green text-[10px] w-fit flex items-center gap-1 mb-3">
              <Heart size={11} /> {donateIntent ? 'Complete your donation' : 'Support the mission'}
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-primary leading-tight">
              {donateIntent
                ? 'You’re one step away from sponsoring a reporter'
                : 'Keep eyewitness reporters on the ground'}
            </h2>
            <p className="text-sm text-secondary mt-2 leading-relaxed max-w-lg">
              Your donation is completed right here on your dashboard. Every naira is tracked in
              real time — down to the polling unit — so you always know exactly where it goes.
            </p>
            {recentDonations.length > 0 && (
              <div className="mt-4 rounded-xl border border-default bg-dim p-4 w-full">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Your recent donations</p>
                <div className="divide-y divide-dim">
                  {recentDonations.map(d => (
                    <div key={d.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                        <Heart size={13} className="text-accent" />
                      </div>
                      <p className="text-xs text-muted min-w-0 flex-1 truncate">
                        {ALLOC_LABELS[d.allocation ?? ''] ?? 'General support'} · {d.date}
                      </p>
                      <p className="font-display text-sm font-bold text-primary shrink-0 text-right">
                        ₦{d.amount.toLocaleString('en-NG')}
                      </p>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => router.push('/subscriber/polling-units?tab=history')}
                  className="mt-3 pt-3 border-t border-default w-full text-xs font-semibold text-accent hover:underline flex items-center justify-end gap-1">
                  View More <ArrowUpRight size={12} />
                </button>
              </div>
            )}
          </div>
          <DonateComposer
            stipend={5000}
            mode="complete"
            initialAmount={donateAmount}
            initialAllocation={donateAllocation}
          />
        </div>
      </div>

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">

        {/* Left: Results + Activity */}
        <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5">

          {/* Latest Verified Results */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-default">
              <div>
                <h2 className="font-display text-base font-bold text-primary">Latest Verified Results</h2>
                <p className="text-xs text-muted mt-0.5">Updated 12 minutes ago</p>
              </div>
              <button onClick={() => router.push('/subscriber/election-results')}
                className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
                View all <ArrowUpRight size={12} />
              </button>
            </div>

            <div className="divide-y divide-dim">
              {RECENT_RESULTS.map(r => (
                <div key={r.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-dim transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                    <FileText size={14} style={{ color: 'var(--accent)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-muted">{r.id}</span>
                      <span className="text-xs font-semibold text-primary">{r.type}</span>
                    </div>
                    <p className="text-sm text-secondary mt-0.5 leading-snug line-clamp-1">{r.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_CONFIG[r.status].cls}`}>
                      {STATUS_CONFIG[r.status].label}
                    </span>
                    <span className="text-[10px] text-muted flex items-center gap-1">
                      <Clock size={10} /> {r.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3 border-t border-default">
              <button onClick={() => router.push('/subscriber/polling-units')}
                className="btn-secondary w-full text-sm py-2 justify-center">
                Browse Polling Units
              </button>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-default">
              <div>
                <h2 className="font-display text-base font-bold text-primary">Live Activity Feed</h2>
                <p className="text-xs text-muted mt-0.5">Updates from units you follow</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 dark:text-green-400">
                <Activity size={12} className="animate-pulse" />
                Live
              </div>
            </div>
            <ul className="divide-y divide-dim">
              {ACTIVITY_FEED.map((item, i) => (
                <li key={i} className="flex items-start gap-3 px-5 py-3.5">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${FEED_COLORS[item.type]}`}>
                    <item.icon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-secondary leading-snug">{item.text}</p>
                    <p className="text-[11px] text-muted mt-1 flex items-center gap-1">
                      <Clock size={10} /> {item.time}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Following + Quick Actions + Watchlist */}
        <div className="flex flex-col gap-4 sm:gap-5">

          {/* Following */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Heart size={16} style={{ color: 'var(--accent)' }} />
              <h2 className="font-display text-base font-bold text-primary">Following</h2>
            </div>
            <div className="space-y-3">
              {[
                ['Units Followed', watched.length === 0 ? 'None yet' : `${watched.length}`],
                ['Wards', followSummary(watchWards, v => v.replace(/\s*–.*$/, ''), n => `${n} wards`)],
                ['LGAs', followSummary(watchLgas, v => v, n => `${n} LGAs`)],
                ['States', followSummary(watchStates, v => v, n => `${n} states`)],
                ['Eyewitnesses', '4 active'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between items-center text-sm">
                  <span className="text-muted font-medium">{k}</span>
                  <span className="text-primary font-semibold text-right max-w-[55%] leading-tight">{v}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-default flex items-center justify-between">
              {watched.length > 0 ? (
                <div className="flex items-center gap-1.5 text-xs font-bold text-green-600 dark:text-green-400">
                  <ShieldCheck size={13} />
                  Live updates on
                </div>
              ) : (
                <button onClick={() => router.push('/subscriber/settings?tab=coverage')}
                  className="flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
                  <Plus size={13} />
                  Add units to follow
                </button>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card p-5">
            <h2 className="font-display text-base font-bold text-primary mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {QUICK_ACTIONS.map(({ icon: Icon, label, to, color }) => (
                <button key={label} onClick={() => router.push(to)}
                  className="flex flex-col items-start gap-2.5 p-3.5 rounded-xl border border-default hover:bg-dim transition-all duration-200 group hover:-translate-y-0.5 text-left">
                  <div className={`w-8 h-8 rounded-xl ${color} flex items-center justify-center shadow-sm`}>
                    <Icon size={15} className="text-white" />
                  </div>
                  <span className="text-xs font-semibold text-primary leading-tight">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Your Watchlist */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-primary">Your Watchlist</h2>
              <span className="text-xs font-bold text-accent">
                {watched.length} {watched.length === 1 ? 'unit' : 'units'}
              </span>
            </div>

            {watched.length === 0 ? (
              <div className="text-center py-6">
                <div className="w-10 h-10 rounded-xl bg-dim flex items-center justify-center mx-auto mb-3">
                  <Star size={18} className="text-muted" />
                </div>
                <p className="text-sm text-muted leading-snug">
                  No polling units on your watchlist yet. Add the units you want prioritised real-time updates for.
                </p>
                <button onClick={() => router.push('/subscriber/settings?tab=coverage')}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
                  <Plus size={13} />
                  Add polling units
                </button>
              </div>
            ) : (
              <>
                <ul className="space-y-2.5">
                  {watched.map((p) => (
                    <li key={p.id} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 bg-accent/10">
                        <Star size={11} className="text-accent" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm leading-snug text-primary font-medium truncate">{p.name}</p>
                        <p className="text-xs text-muted leading-snug truncate">
                          {p.id} · {p.ward.replace(/\s*–.*$/, '')} · {p.lga}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 pt-3 border-t border-default">
                  <button onClick={() => router.push('/subscriber/settings?tab=coverage')}
                    className="flex items-center justify-between w-full text-xs font-bold text-accent hover:underline">
                    <span>Manage watchlist</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
