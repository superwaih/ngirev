'use client';

import { useState, useEffect } from 'react';
import {
  Bell, Clock, MapPin, CheckCircle2, FileText,
  Users, ShieldCheck, Calendar,
  AlertTriangle, Activity, BarChart3, BookOpen, Zap, Eye, Radio,
  ArrowUpRight, MoreHorizontal, ClipboardList, Target
} from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

const STATS = [
  {
    icon: FileText,
    label: 'Reports Filed',
    value: '4',
    sub: '+2 today',
    trend: 'up',
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
  },
  {
    icon: CheckCircle2,
    label: 'Verified Reports',
    value: '3',
    sub: '75% acceptance',
    trend: 'up',
    color: 'text-accent',
    bg: 'bg-accent/10',
  },
  {
    icon: ShieldCheck,
    label: 'PU Status',
    value: 'Accredited',
    sub: 'PVC confirmed',
    trend: 'neutral',
    color: 'text-green-600',
    bg: 'bg-green-500/10',
  },
  {
    icon: Calendar,
    label: 'Election Countdown',
    value: '14d',
    sub: 'Feb 15 · Governorship',
    trend: 'neutral',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10',
  },
];

const RECENT_REPORTS = [
  {
    id: 'RPT-0041',
    type: 'PU Opening',
    description: 'Polling unit opened at 08:32 AM, INEC officials present',
    time: '2h ago',
    status: 'verified',
  },
  {
    id: 'RPT-0039',
    type: 'Voter Turnout',
    description: 'Approx. 120 voters accredited as of 10 AM',
    time: '4h ago',
    status: 'verified',
  },
  {
    id: 'RPT-0037',
    type: 'Incident',
    description: 'Minor disruption at gate — resolved by security',
    time: '5h ago',
    status: 'flagged',
  },
  {
    id: 'RPT-0035',
    type: 'Materials Check',
    description: 'All election materials confirmed present at 07:45 AM',
    time: '7h ago',
    status: 'pending',
  },
];

const ACTIVITY_FEED = [
  {
    icon: Radio,
    text: 'Coordinator broadcast: Remain at your polling units until close of polls.',
    time: '30m ago',
    type: 'broadcast',
  },
  {
    icon: CheckCircle2,
    text: 'Your report RPT-0039 has been verified by the LGA coordinator.',
    time: '1h ago',
    type: 'success',
  },
  {
    icon: AlertTriangle,
    text: 'Alert: Incident reported at PU 007 nearby. Stay vigilant.',
    time: '2h ago',
    type: 'warning',
  },
  {
    icon: Users,
    text: '3 new eyewitnesses deployed to Ikeja Ward 5.',
    time: '3h ago',
    type: 'info',
  },
];

const TASKS = [
  { label: 'Submit accreditation confirmation', done: true },
  { label: 'Record PU opening time & officials', done: true },
  { label: 'Submit mid-day voter count', done: true },
  { label: 'Record PU closing time', done: false },
  { label: 'Submit final ballot count results', done: false },
];

const QUICK_ACTIONS = [
  { icon: ClipboardList, label: 'Submit PU Results', to: 'pu-results', color: 'bg-accent' },
  { icon: AlertTriangle, label: 'Report Incident', to: 'incidents', color: 'bg-amber-500' },
  { icon: BarChart3,    label: 'View Results', to: 'election-results', color: 'bg-blue-500' },
  { icon: BookOpen,     label: 'Training', to: 'settings', color: 'bg-purple-500' },
];

const ESCALATE_TARGETS = ['Ward Coordinator', 'LGA Coordinator', 'State Coordinator'] as const;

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

export default function EyewitnessDashboard({ escalation = false }: { escalation?: boolean }) {
  const router = useRouter();
  const pathname = usePathname() ?? '/eyewitness/dashboard';
  const base = pathname.replace(/\/dashboard$/, '');
  const [greeting, setGreeting] = useState('Welcome');
  useEffect(() => { setGreeting(getGreeting()); }, []);
  const [dismissedAlert, setDismissedAlert] = useState(false);
  const [escalateTo, setEscalateTo] = useState<string>(ESCALATE_TARGETS[0]);
  const [escalateMsg, setEscalateMsg] = useState('');
  const [escalated, setEscalated] = useState(false);

  function sendEscalation(e: React.FormEvent) {
    e.preventDefault();
    if (!escalateMsg.trim()) return;
    setEscalateMsg('');
    setEscalated(true);
    setTimeout(() => setEscalated(false), 2500);
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] mx-auto">

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 mb-4 sm:mb-6 mt-1 sm:mt-0">
        <div>
          <h1 className="font-display text-xl sm:text-3xl font-bold text-primary leading-tight">
            {greeting}, Amara 👋
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1 flex items-center gap-1.5">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">PU 003 · Ikeja Ward 5 · Ikeja LGA, Lagos</span>
          </p>
        </div>

        {/* Desktop header actions */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-bold text-green-600 dark:text-green-400">Election Active</span>
          </div>
          <button onClick={() => router.push(`${base}/messages`)} className="nav-icon-btn relative">
            <Bell size={19} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center font-bold text-white text-sm shadow-sm cursor-pointer"
            onClick={() => router.push(`${base}/settings`)}>
            AO
          </div>
        </div>
      </div>

      {/* ── Alert Banner ── */}
      {!dismissedAlert && (
        <div className="flex items-start gap-3 rounded-xl sm:rounded-2xl p-3 sm:p-4 mb-4 sm:mb-6 border shadow-sm"
          style={{ background: 'var(--accent-glow)', borderColor: 'color-mix(in srgb, var(--accent) 30%, transparent)' }}>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-accent/20 flex items-center justify-center shrink-0 mt-0.5">
            <Zap size={14} className="sm:w-[15px] sm:h-[15px]" style={{ color: 'var(--accent)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] sm:text-sm font-semibold text-primary leading-snug">
              Close of polls approaching — submit your final results by 5:00 PM
            </p>
            <p className="text-[11px] sm:text-xs text-muted mt-1 leading-snug">
              Remember to record the ballot count and all party agents present at your PU.
            </p>
            <div className="mt-2.5 w-full rounded-full h-1.5 bg-black/10">
              <div className="h-1.5 rounded-full bg-accent" style={{ width: '65%' }} />
            </div>
            <p className="text-[10px] sm:text-xs text-muted mt-1.5 font-medium">3 of 5 tasks complete</p>
          </div>
          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
            <button onClick={() => setDismissedAlert(true)} className="nav-icon-btn w-6 h-6 sm:w-8 sm:h-8">
              <MoreHorizontal size={14} className="sm:w-4 sm:h-4" />
            </button>
            <button onClick={() => router.push(`${base}/pu-results`)}
              className="hidden sm:flex btn-primary text-xs px-3 py-1.5 shrink-0">
              Submit Results →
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

      {/* ── Main Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">

        {/* Left: Reports + Activity */}
        <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5">

          {/* Recent Reports */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-default">
              <div>
                <h2 className="font-display text-base font-bold text-primary">Recent Reports</h2>
                <p className="text-xs text-muted mt-0.5">4 reports submitted today</p>
              </div>
              <button onClick={() => router.push(`${base}/incidents`)}
                className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
                View all <ArrowUpRight size={12} />
              </button>
            </div>

            <div className="divide-y divide-dim">
              {RECENT_REPORTS.map(r => (
                <div key={r.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-dim transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Eye size={14} style={{ color: 'var(--accent)' }} />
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
              <button onClick={() => router.push(`${base}/incidents`)}
                className="btn-secondary w-full text-sm py-2 justify-center">
                Submit New Report
              </button>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-default">
              <div>
                <h2 className="font-display text-base font-bold text-primary">Live Activity Feed</h2>
                <p className="text-xs text-muted mt-0.5">Updates from your coordinator</p>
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

        {/* Right: Assignment + Quick Actions + Checklist */}
        <div className="flex flex-col gap-4 sm:gap-5">

          {/* My Assignment */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Target size={16} style={{ color: 'var(--accent)' }} />
              <h2 className="font-display text-base font-bold text-primary">My Assignment</h2>
            </div>
            <div className="space-y-3">
              {[
                ['Polling Unit', 'PU 003 – Ikeja Central School'],
                ['Ward', 'Ward 5 – Ikeja North'],
                ['LGA', 'Ikeja LGA'],
                ['State', 'Lagos State'],
                ['Party Agents', '5 present'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between items-center text-sm">
                  <span className="text-muted font-medium">{k}</span>
                  <span className="text-primary font-semibold text-right max-w-[55%] leading-tight">{v}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-default flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-green-600 dark:text-green-400">
                <ShieldCheck size={13} />
                Accredited
              </div>
            </div>
          </div>

          {/* Escalation (Situation Room only) */}
          {escalation && (
            <div className="card p-5">
              <div className="flex items-center gap-2 mb-1.5">
                <Zap size={16} style={{ color: 'var(--accent)' }} />
                <h2 className="font-display text-base font-bold text-primary">Escalate an Issue</h2>
              </div>
              <p className="text-xs text-muted mb-3.5 leading-snug">
                Send a real-time escalation straight to your coordinators.
              </p>
              <form onSubmit={sendEscalation} className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Escalate to">
                  {ESCALATE_TARGETS.map(t => (
                    <button key={t} type="button" onClick={() => setEscalateTo(t)}
                      className={`rounded-lg border px-1.5 py-2 text-[10px] font-bold leading-tight transition-colors
                        ${escalateTo === t
                          ? 'border-accent bg-accent/10 text-accent'
                          : 'border-default text-secondary hover:border-accent/50 hover:text-primary'}`}>
                      {t}
                    </button>
                  ))}
                </div>
                <textarea
                  value={escalateMsg} onChange={e => setEscalateMsg(e.target.value)} rows={3}
                  placeholder={`Describe the issue for your ${escalateTo.toLowerCase()}…`}
                  className="w-full rounded-xl bg-surface border border-default text-sm text-primary placeholder:text-muted p-3
                    focus:outline-none focus:ring-2 focus:ring-accent/40 resize-none" />
                <button type="submit"
                  className="btn-primary w-full text-sm py-2.5 justify-center">
                  {escalated ? 'Escalated ✓' : `Escalate to ${escalateTo}`}
                </button>
              </form>
            </div>
          )}

          {/* Quick Actions */}
          <div className="card p-5">
            <h2 className="font-display text-base font-bold text-primary mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {QUICK_ACTIONS.map(({ icon: Icon, label, to, color }) => (
                <button key={label} onClick={() => router.push(`${base}/${to}`)}
                  className="flex flex-col items-start gap-2.5 p-3.5 rounded-xl border border-default hover:bg-dim transition-all duration-200 group hover:-translate-y-0.5 text-left">
                  <div className={`w-8 h-8 rounded-xl ${color} flex items-center justify-center shadow-sm`}>
                    <Icon size={15} className="text-white" />
                  </div>
                  <span className="text-xs font-semibold text-primary leading-tight">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Polling Checklist */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-primary">Day Checklist</h2>
              <span className="text-xs font-bold text-accent">3/5 done</span>
            </div>
            <ul className="space-y-2.5">
              {TASKS.map((t, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors
                    ${t.done ? 'bg-accent' : 'border-2 border-default bg-dim'}`}>
                    {t.done && <CheckCircle2 size={12} className="text-white" />}
                  </div>
                  <span className={`text-sm leading-snug ${t.done ? 'line-through text-muted' : 'text-primary'}`}>
                    {t.label}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-3 border-t border-default">
              <div className="flex justify-between text-xs text-muted mb-1.5">
                <span>Progress</span>
                <span>60%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-dim overflow-hidden">
                <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: '60%' }} />
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}