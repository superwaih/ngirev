'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Users, Activity, AlertTriangle, CheckCircle2,
  Megaphone, ClipboardList, ArrowUpRight, Clock, ShieldCheck, Send,
} from 'lucide-react';
import { getSRRole, type SRRoleId } from './roles';
import { getSRParty, type SRPartyId } from './party';

/* ── demo data builders (deterministic, per role) ─────────────────────────── */

const UNIT_ROWS: Record<SRRoleId, { name: string; reporting: number; agents: string; status: 'ok' | 'warn' | 'alert' }[]> = {
  national: [
    { name: 'Lagos', reporting: 91, agents: '12,480 / 13,325', status: 'ok' },
    { name: 'Kano', reporting: 84, agents: '9,120 / 11,222', status: 'warn' },
    { name: 'Rivers', reporting: 62, agents: '4,306 / 6,866', status: 'alert' },
    { name: 'Osun', reporting: 79, agents: '3,010 / 3,763', status: 'warn' },
    { name: 'Ekiti', reporting: 97, agents: '2,190 / 2,258', status: 'ok' },
    { name: 'FCT Abuja', reporting: 88, agents: '2,411 / 2,734', status: 'ok' },
  ],
  state: [
    { name: 'Osogbo', reporting: 87, agents: '142 / 158', status: 'ok' },
    { name: 'Ife Central', reporting: 74, agents: '119 / 151', status: 'warn' },
    { name: 'Ilesa East', reporting: 92, agents: '96 / 104', status: 'ok' },
    { name: 'Ede North', reporting: 58, agents: '61 / 98', status: 'alert' },
    { name: 'Iwo', reporting: 81, agents: '104 / 127', status: 'ok' },
    { name: 'Ejigbo', reporting: 77, agents: '84 / 109', status: 'warn' },
  ],
  lga: [
    { name: 'Ataoja A', reporting: 92, agents: '11 / 12', status: 'ok' },
    { name: 'Ataoja B', reporting: 85, agents: '10 / 12', status: 'ok' },
    { name: 'Baba Kekere', reporting: 70, agents: '7 / 10', status: 'warn' },
    { name: 'Otun Jagun A', reporting: 55, agents: '6 / 11', status: 'alert' },
    { name: 'Jagun Olu Ode', reporting: 90, agents: '9 / 10', status: 'ok' },
    { name: 'Are Ago', reporting: 88, agents: '8 / 9', status: 'ok' },
  ],
  ward: [
    { name: 'PU 001 — Central Mosque I', reporting: 100, agents: '1 / 1', status: 'ok' },
    { name: 'PU 003 — Township Hall', reporting: 100, agents: '1 / 1', status: 'ok' },
    { name: 'PU 005 — Ansar-U-Deen Sch.', reporting: 100, agents: '1 / 1', status: 'ok' },
    { name: 'PU 008 — St. Charles Pry Sch.', reporting: 100, agents: '1 / 1', status: 'ok' },
    { name: 'PU 010 — Open Space, Oke Baale', reporting: 0, agents: '0 / 1', status: 'alert' },
    { name: 'PU 012 — Community Hall', reporting: 100, agents: '1 / 1', status: 'ok' },
  ],
  'pu-agent': [
    { name: 'Arrive PU by 7:30 AM & confirm materials', reporting: 100, agents: 'Done', status: 'ok' },
    { name: 'Verify BVAS setup & INEC officials present', reporting: 100, agents: 'Done', status: 'ok' },
    { name: 'Report accreditation opening (8:30 AM)', reporting: 100, agents: 'Done', status: 'ok' },
    { name: 'Mid-day turnout situation report', reporting: 100, agents: 'Done', status: 'ok' },
    { name: 'Report close of voting & sorting', reporting: 0, agents: 'Pending', status: 'warn' },
    { name: 'Photograph & upload Form EC8A result', reporting: 0, agents: 'Pending', status: 'alert' },
  ],
};

const FEED: Record<SRRoleId, { time: string; text: string; kind: 'info' | 'warn' | 'ok' }[]> = {
  national: [
    { time: '2 min ago', text: 'Rivers command reports BVAS delays across 3 LGAs — escalated to legal team.', kind: 'warn' },
    { time: '11 min ago', text: 'Ekiti command: 97% of PU agents checked in — best in federation.', kind: 'ok' },
    { time: '24 min ago', text: 'Broadcast sent to all 37 state coordinators: mid-day SITREP due 1:00 PM.', kind: 'info' },
    { time: '40 min ago', text: 'Kano command flags agent shortfall in 2 LGAs; reserve list activated.', kind: 'warn' },
  ],
  state: [
    { time: '4 min ago', text: 'Ede North LGA below 60% reporting — reserve agents dispatched.', kind: 'warn' },
    { time: '16 min ago', text: 'Ilesa East LGA: all wards confirmed BVAS functional.', kind: 'ok' },
    { time: '31 min ago', text: 'SITREP #3 submitted to National Situation Room.', kind: 'info' },
    { time: '55 min ago', text: 'Iwo LGA reports peaceful accreditation, strong turnout.', kind: 'ok' },
  ],
  lga: [
    { time: '3 min ago', text: 'Otun Jagun A ward coordinator unreachable — backup contacted.', kind: 'warn' },
    { time: '19 min ago', text: 'Ataoja A ward: all 12 PUs opened on time.', kind: 'ok' },
    { time: '35 min ago', text: 'Ward coordinators briefed on result-collation protocol.', kind: 'info' },
    { time: '58 min ago', text: 'Materials confirmed complete across 14 of 15 wards.', kind: 'ok' },
  ],
  ward: [
    { time: '6 min ago', text: 'PU 010 agent not checked in — replacement en route from reserve list.', kind: 'warn' },
    { time: '22 min ago', text: 'PU 008 reports strong, orderly queue; no incidents.', kind: 'ok' },
    { time: '43 min ago', text: 'Reminder sent to all agents: EC8A photo required before leaving PU.', kind: 'info' },
    { time: '1 hr ago', text: 'All PU agents completed morning check-in except PU 010.', kind: 'ok' },
  ],
  'pu-agent': [
    { time: '9 min ago', text: 'Ward coordinator: submit close-of-voting report as soon as sorting starts.', kind: 'info' },
    { time: '28 min ago', text: 'Your mid-day turnout report was received and verified.', kind: 'ok' },
    { time: '1 hr ago', text: 'Reminder: stay within the PU until Form EC8A is signed and photographed.', kind: 'info' },
    { time: '2 hr ago', text: 'Morning check-in confirmed — you are on duty at PU 008.', kind: 'ok' },
  ],
};

const STATUS_META = {
  ok:    { label: 'On track', cls: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25' },
  warn:  { label: 'Attention', cls: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25' },
  alert: { label: 'Critical', cls: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25' },
} as const;

const FEED_DOT = { info: 'bg-sky-500', warn: 'bg-amber-500', ok: 'bg-emerald-500' } as const;

/* ── page ──────────────────────────────────────────────────────────────────── */

const ESCALATE_TO = [
  { id: 'ward',  label: 'Ward Coordinator' },
  { id: 'lga',   label: 'LGA Coordinator' },
  { id: 'state', label: 'State Coordinator' },
] as const;

export default function SituationRoomDashboard({ roleId, partyId = 'ok' }: { roleId: SRRoleId; partyId?: SRPartyId }) {
  const role = getSRRole(roleId);
  const party = getSRParty(partyId);
  const isAdc = party.id === 'adc';
  const hasPartyMark = party.id !== 'ok';
  const [broadcast, setBroadcast] = useState('');
  const [sent, setSent] = useState(false);
  const [escalateTo, setEscalateTo] = useState<string>('ward');

  const rows = UNIT_ROWS[roleId];
  const feed = FEED[roleId];
  const isAgent = roleId === 'pu-agent';

  const sendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcast.trim()) return;
    setBroadcast('');
    setSent(true);
    setTimeout(() => setSent(false), 2500);
  };

  const kpis = [
    { label: 'Reporting rate', value: `${role.reportingPct}%`, icon: Activity },
    { label: isAgent ? 'On duty' : 'Agents active', value: isAgent ? 'Yes' : `${role.agentsActive.toLocaleString()}`, icon: Users },
    { label: isAgent ? 'Tasks done' : `${role.unitLabel}`, value: isAgent ? '4 / 6' : String(role.unitCount), icon: ClipboardList },
    { label: 'Open incidents', value: String(role.incidentsOpen), icon: AlertTriangle },
  ];

  return (
    <div className="bg-page">
      <main className="section-wrapper py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* ── command header ── */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-2">
              <span className="w-8 h-px bg-accent inline-block" /> {role.scopeLabel}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight flex items-center gap-2.5">
              {hasPartyMark && party.logoSrc && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={party.logoSrc} alt={`${party.short} logo`} className="w-8 h-8 rounded-lg object-contain bg-white ring-1 ring-black/10 shrink-0" />
              )}
              {role.label} Dashboard
            </h1>
            <p className="text-sm text-secondary mt-1.5 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-accent" /> Assigned command: <span className="font-bold text-primary">{role.scopeName}</span>
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-glow border border-dim px-3.5 py-1.5 text-[11px] font-bold text-accent self-start sm:self-auto"
            style={isAdc ? { borderColor: `${party.secondary}55` } : undefined}>
            <span className="w-2 h-2 rounded-full animate-pulse bg-accent" style={isAdc ? { background: party.secondary } : undefined} />
            {party.id === 'adc' ? 'ADC election day operations — live' : party.id === 'jdpc' ? 'JDPC election coordination — live' : 'Election day operations — live'}
          </div>
        </div>

        {/* ── KPI cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {kpis.map(k => (
            <div key={k.label} className="card rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2">
                <k.icon size={16} className="text-accent" />
              </div>
              <p className="font-data text-2xl font-black text-primary leading-none">{k.value}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{k.label}</p>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* ── unit status table ── */}
          <section className="lg:col-span-2 card rounded-2xl overflow-hidden" aria-label={`${role.unitLabel} status`}>
            <div className="px-5 py-4 border-b border-default flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-primary">{isAgent ? 'Election-day checklist' : `${role.unitLabel} status board`}</h2>
                <p className="text-[11px] text-muted mt-0.5">
                  {isAgent ? 'Your required reports for today' : `Live check-in & reporting across your ${role.unitLabel.toLowerCase()}`}
                </p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted inline-flex items-center gap-1">
                <Clock size={11} /> auto-refreshing
              </span>
            </div>
            <div className="divide-y divide-[var(--border-dim)]">
              {rows.map(r => {
                const meta = STATUS_META[r.status];
                return (
                  <div key={r.name} className="px-5 py-3.5 flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-primary truncate">{r.name}</p>
                      <div className="mt-1.5 h-1.5 rounded-full bg-dim overflow-hidden max-w-[260px]">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${r.reporting}%` }} />
                      </div>
                    </div>
                    <div className="hidden sm:block text-right shrink-0">
                      <p className="font-data text-xs font-bold text-primary">{r.agents}</p>
                      <p className="text-[10px] text-muted uppercase tracking-widest">{isAgent ? 'status' : 'agents'}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.cls}`}>
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── right column ── */}
          <div className="space-y-6">
            {/* broadcast / report */}
            <section className="card rounded-2xl p-5" aria-label={isAgent ? 'Send report' : 'Broadcast'}>
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-3">
                <Megaphone size={15} className="text-accent" />
                {isAgent ? 'Send situation report' : `Broadcast to ${role.unitLabel.toLowerCase()}`}
              </h2>
              <form onSubmit={sendBroadcast} className="space-y-3">
                {isAgent && (
                  <div>
                    <label htmlFor="sr-escalate-to" className="text-[10px] font-bold uppercase tracking-widest text-muted block mb-1.5">
                      Escalate to
                    </label>
                    <div id="sr-escalate-to" className="grid grid-cols-3 gap-1.5" role="group" aria-label="Escalate to">
                      {ESCALATE_TO.map(t => (
                        <button key={t.id} type="button" onClick={() => setEscalateTo(t.id)}
                          className={`rounded-lg border px-1.5 py-2 text-[10px] font-bold leading-tight transition-colors
                            ${escalateTo === t.id
                              ? 'border-accent bg-accent/10 text-accent'
                              : 'border-default text-secondary hover:border-accent/50 hover:text-primary'}`}>
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <textarea
                  value={broadcast} onChange={e => setBroadcast(e.target.value)} rows={3}
                  placeholder={isAgent ? 'Describe the situation at your polling unit…' : 'Type an instruction or update for your team…'}
                  className="w-full rounded-xl bg-surface border border-default text-sm text-primary placeholder:text-muted p-3
                    focus:outline-none focus:ring-2 focus:ring-accent/40 resize-none" />
                <button type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.99]">
                  <Send size={14} /> {sent ? 'Sent ✓' : isAgent ? 'Submit report' : 'Send broadcast'}
                </button>
              </form>
            </section>

            {/* activity feed */}
            <section className="card rounded-2xl p-5" aria-label="Activity feed">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <Activity size={15} className="text-accent" /> Live activity
              </h2>
              <ol className="space-y-4">
                {feed.map((f, i) => (
                  <li key={i} className="flex gap-3">
                    <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${FEED_DOT[f.kind]}`} />
                    <div>
                      <p className="text-xs text-secondary leading-relaxed">{f.text}</p>
                      <p className="text-[10px] text-muted font-data mt-0.5">{f.time}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* quick link */}
            <Link href="/results"
              className="card rounded-2xl p-5 flex items-center justify-between gap-3 group hover:border-accent transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl grid place-items-center bg-glow text-accent shrink-0"><CheckCircle2 size={16} /></span>
                <div>
                  <p className="text-sm font-bold text-primary">Public results portal</p>
                  <p className="text-[11px] text-muted">Cross-check declared figures</p>
                </div>
              </div>
              <ArrowUpRight size={16} className="text-muted group-hover:text-accent transition-colors" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
