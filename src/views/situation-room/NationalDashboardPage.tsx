'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Users, Activity, AlertTriangle, ShieldCheck,
  CheckCircle2, ArrowUpRight, BarChart3, Globe2, AlertCircle, FileText,
  Clock, Megaphone, Send
} from 'lucide-react';
import { getSRRole } from './roles';
import { getSRParty, type SRPartyId } from './party';

const NATIONAL_KPI = {
  agentsTotal: 176846,
  agentsActive: 148212,
  reportingPct: 82.4,
  incidentsOpen: 214,
};

const COVERAGE = [
  { label: 'States (36 + FCT)', count: 37, total: 37, pct: 100, color: 'bg-emerald-500' },
  { label: 'LGAs', count: 774, total: 774, pct: 100, color: 'bg-emerald-500' },
  { label: 'Wards', count: 8645, total: 8809, pct: 98.1, color: 'bg-emerald-500' },
  { label: 'Polling Units', count: 145022, total: 176846, pct: 82.0, color: 'bg-amber-500' },
];

const ATTENTION_AREAS = [
  { type: 'State', name: 'Rivers', issue: 'BVAS delays & connectivity issues', severity: 'critical' },
  { type: 'State', name: 'Kano', issue: 'Agent deficit in 4 LGAs', severity: 'warning' },
  { type: 'LGA', name: 'Ede North, Osun', issue: 'Sub-60% reporting rate', severity: 'warning' },
  { type: 'Ward', name: 'Otun Jagun A', issue: 'Coordinator unreachable', severity: 'critical' },
];

const RECENT_UPDATES = [
  { time: '2 min ago', text: 'Rivers command reports BVAS delays across 3 LGAs — escalated to legal team.', type: 'alert' },
  { time: '11 min ago', text: 'Ekiti command: 97% of PU agents checked in — best in federation.', type: 'success' },
  { time: '24 min ago', text: 'Broadcast sent to all 37 state coordinators: mid-day SITREP due 1:00 PM.', type: 'info' },
  { time: '40 min ago', text: 'Kano command flags agent shortfall in 2 LGAs; reserve list activated.', type: 'warning' },
  { time: '1 hr ago', text: 'National Command Center officially open and all regional desks active.', type: 'info' },
];

export default function NationalDashboardPage({ partyId = 'ok' }: { partyId?: SRPartyId } = {}) {
  const role = getSRRole('national');
  const party = getSRParty(partyId);
  const isAdc = party.id === 'adc';
  const hasPartyMark = party.id !== 'ok';
  const [broadcast, setBroadcast] = useState('');
  const [sent, setSent] = useState(false);

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcast.trim()) return;
    setBroadcast('');
    setSent(true);
    setTimeout(() => setSent(false), 2500);
  };

  return (
    <div className="bg-page">
      <main className="section-wrapper py-6 sm:py-8 space-y-6 sm:space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-2">
              <span className="w-8 h-px bg-amber-500 inline-block" /> Federation-wide
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight flex items-center gap-2.5">
              {hasPartyMark && party.logoSrc && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={party.logoSrc} alt={`${party.short} logo`} className="w-8 h-8 rounded-lg object-contain bg-white ring-1 ring-black/10 shrink-0" />
              )}
              {party.id === 'adc' ? 'ADC National Command Center' : party.id === 'jdpc' ? 'JDPC National Coordination Centre' : 'National Command Center'}
            </h1>
            <p className="text-sm text-secondary mt-1.5 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-amber-500" /> Overseeing: <span className="font-bold text-primary">36 States + FCT</span>
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 self-start sm:self-auto"
            style={isAdc ? { borderColor: `${party.secondary}55` } : undefined}>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" style={isAdc ? { background: party.secondary } : undefined} />
            Election Day Operations — LIVE
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="card rounded-2xl p-4 sm:p-5 border-l-4 border-l-amber-500">
            <div className="flex items-center justify-between mb-2">
              <Users size={16} className="text-amber-500" />
            </div>
            <p className="font-data text-2xl font-black text-primary leading-none">{NATIONAL_KPI.agentsActive.toLocaleString()}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">Active Agents</p>
            <p className="text-xs text-secondary mt-1 mt-1">out of {NATIONAL_KPI.agentsTotal.toLocaleString()}</p>
          </div>
          <div className="card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-2">
              <Activity size={16} className="text-emerald-500" />
            </div>
            <p className="font-data text-2xl font-black text-primary leading-none">{NATIONAL_KPI.reportingPct}%</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">Reporting Rate</p>
            <div className="w-full bg-dim h-1.5 mt-2 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${NATIONAL_KPI.reportingPct}%` }} />
            </div>
          </div>
          <div className="card rounded-2xl p-4 sm:p-5 border-l-4 border-l-rose-500">
            <div className="flex items-center justify-between mb-2">
              <AlertTriangle size={16} className="text-rose-500" />
            </div>
            <p className="font-data text-2xl font-black text-primary leading-none">{NATIONAL_KPI.incidentsOpen}</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">Open Incidents</p>
            <p className="text-xs text-rose-500 mt-1 font-medium">+14 in last hour</p>
          </div>
          <div className="card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between mb-2">
              <Globe2 size={16} className="text-blue-500" />
            </div>
            <p className="font-data text-2xl font-black text-primary leading-none">37 / 37</p>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">States Online</p>
            <p className="text-xs text-emerald-500 mt-1 font-medium flex items-center gap-1"><CheckCircle2 size={12}/> All states checked in</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content Column */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Coverage Progress */}
            <section className="card rounded-2xl p-5">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <BarChart3 size={15} className="text-amber-500" /> Deployment Coverage
              </h2>
              <div className="space-y-5">
                {COVERAGE.map((c) => (
                  <div key={c.label}>
                    <div className="flex justify-between items-end mb-1.5">
                      <p className="text-sm font-bold text-primary">{c.label}</p>
                      <p className="font-data text-xs font-semibold text-secondary">
                        {c.count.toLocaleString()} / {c.total.toLocaleString()} <span className="text-muted ml-1">({c.pct}%)</span>
                      </p>
                    </div>
                    <div className="h-2 rounded-full bg-dim overflow-hidden">
                      <div className={`h-full rounded-full ${c.color}`} style={{ width: `${c.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Areas Requiring Attention */}
            <section className="card rounded-2xl p-0 overflow-hidden border border-rose-500/20">
              <div className="px-5 py-4 border-b border-default bg-rose-500/5">
                <h2 className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <AlertCircle size={16} /> Areas Requiring Attention
                </h2>
              </div>
              <div className="divide-y divide-dim">
                {ATTENTION_AREAS.map((area, idx) => (
                  <div key={idx} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-dim/50 transition">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted bg-surface px-1.5 py-0.5 rounded border border-default">
                          {area.type}
                        </span>
                        <p className="text-sm font-bold text-primary">{area.name}</p>
                      </div>
                      <p className="text-xs text-secondary">{area.issue}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-3">
                      <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                        area.severity === 'critical' ? 'text-rose-600 bg-rose-500/10 border-rose-500/30' : 'text-amber-600 bg-amber-500/10 border-amber-500/30'
                      }`}>
                        {area.severity}
                      </span>
                      <button className="text-xs font-semibold text-amber-500 hover:text-amber-600 hover:underline">View details</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            
            {/* Quick Actions */}
            <section className="card rounded-2xl p-5">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-3">
                <Megaphone size={15} className="text-amber-500" /> Command Broadcast
              </h2>
              <p className="text-xs text-muted mb-4">Send a high-priority push notification to all State and LGA coordinators.</p>
              <form onSubmit={handleBroadcast} className="space-y-3">
                <textarea
                  value={broadcast} onChange={e => setBroadcast(e.target.value)} rows={3}
                  placeholder="Type an urgent instruction or update..."
                  className="w-full rounded-xl bg-surface border border-default text-sm text-primary placeholder:text-muted p-3 focus:outline-none focus:ring-2 focus:ring-amber-500/40 resize-none" />
                <button type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.99]">
                  <Send size={14} /> {sent ? 'Broadcast Sent ✓' : 'Send to All Coordinators'}
                </button>
              </form>
            </section>

            {/* Recent Updates */}
            <section className="card rounded-2xl p-5 flex flex-col h-full max-h-[400px]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-primary flex items-center gap-2">
                  <Clock size={15} className="text-amber-500" /> Live Feed
                </h2>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              </div>
              <ol className="space-y-4 overflow-y-auto pr-2" style={{ scrollbarWidth: 'thin' }}>
                {RECENT_UPDATES.map((u, i) => {
                  const getDot = (type: string) => {
                    switch(type) {
                      case 'alert': return 'bg-rose-500';
                      case 'warning': return 'bg-amber-500';
                      case 'success': return 'bg-emerald-500';
                      default: return 'bg-blue-500';
                    }
                  };
                  return (
                    <li key={i} className="flex gap-3">
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${getDot(u.type)}`} />
                      <div>
                        <p className="text-xs text-secondary leading-relaxed">{u.text}</p>
                        <p className="text-[10px] text-muted font-data mt-0.5">{u.time}</p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>

            <Link href="/results"
              className="card rounded-2xl p-5 flex items-center justify-between gap-3 group hover:border-amber-500 transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl grid place-items-center bg-amber-500/10 text-amber-500 shrink-0"><FileText size={16} /></span>
                <div>
                  <p className="text-sm font-bold text-primary">Live Result Portal</p>
                  <p className="text-[11px] text-muted">Verify incoming tallies</p>
                </div>
              </div>
              <ArrowUpRight size={16} className="text-muted group-hover:text-amber-500 transition-colors" />
            </Link>

          </div>
        </div>
      </main>
    </div>
  );
}
