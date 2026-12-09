'use client';

import { useState } from 'react';
import {
  Radar, Users, CheckCircle2, AlertTriangle, ShieldCheck, Clock,
  FileText, Download, CalendarCheck, Activity, MapPin, Send,
} from 'lucide-react';
import { getSRRole, type SRRoleId } from './roles';
import { getSRParty, type SRPartyId } from './party';

/* ── demo data (deterministic, per role) ──────────────────────────────────── */

type CoordRoleId = Exclude<SRRoleId, 'pu-agent'>;

interface CoverageRow { name: string; assigned: number; needed: number }
interface PhaseTask { label: string; done: boolean }

const COVERAGE: Record<CoordRoleId, { title: string; sub: string; rows: CoverageRow[] }[]> = {
  national: [
    {
      title: 'State Coordinators', sub: 'One command lead per state + FCT',
      rows: [
        { name: 'North-West zone', assigned: 7, needed: 7 },
        { name: 'North-East zone', assigned: 6, needed: 6 },
        { name: 'North-Central zone', assigned: 6, needed: 7 },
        { name: 'South-West zone', assigned: 6, needed: 6 },
        { name: 'South-East zone', assigned: 5, needed: 5 },
        { name: 'South-South zone', assigned: 6, needed: 6 },
      ],
    },
    {
      title: 'LGA Coordinators', sub: 'Coverage across all 774 LGAs',
      rows: [
        { name: 'Lagos', assigned: 20, needed: 20 },
        { name: 'Kano', assigned: 41, needed: 44 },
        { name: 'Rivers', assigned: 19, needed: 23 },
        { name: 'Osun', assigned: 30, needed: 30 },
        { name: 'FCT Abuja', assigned: 6, needed: 6 },
      ],
    },
    {
      title: 'Ward Coordinators & PU Agents', sub: 'Frontline coverage nationwide',
      rows: [
        { name: 'Ward coordinators', assigned: 8_106, needed: 8_809 },
        { name: 'Polling unit agents', assigned: 148_212, needed: 176_846 },
        { name: 'Reserve agents on standby', assigned: 11_408, needed: 17_600 },
      ],
    },
  ],
  state: [
    {
      title: 'LGA Coordinators', sub: 'All 30 LGAs in Osun State',
      rows: [
        { name: 'Osogbo', assigned: 1, needed: 1 },
        { name: 'Ife Central', assigned: 1, needed: 1 },
        { name: 'Ilesa East', assigned: 1, needed: 1 },
        { name: 'Ede North', assigned: 0, needed: 1 },
        { name: 'Iwo', assigned: 1, needed: 1 },
        { name: 'Ejigbo', assigned: 1, needed: 1 },
      ],
    },
    {
      title: 'Ward Coordinators', sub: '332 wards across the state',
      rows: [
        { name: 'Osogbo LGA wards', assigned: 15, needed: 15 },
        { name: 'Ife Central wards', assigned: 10, needed: 11 },
        { name: 'Ilesa East wards', assigned: 11, needed: 11 },
        { name: 'Ede North wards', assigned: 8, needed: 11 },
      ],
    },
    {
      title: 'PU Agents', sub: '3,763 polling units statewide',
      rows: [
        { name: 'Agents recruited', assigned: 3_512, needed: 3_763 },
        { name: 'Agents trained & verified', assigned: 3_218, needed: 3_763 },
        { name: 'Reserve agents', assigned: 305, needed: 380 },
      ],
    },
  ],
  lga: [
    {
      title: 'Ward Coordinators', sub: 'All 15 wards in Osogbo LGA',
      rows: [
        { name: 'Ataoja A', assigned: 1, needed: 1 },
        { name: 'Ataoja B', assigned: 1, needed: 1 },
        { name: 'Baba Kekere', assigned: 1, needed: 1 },
        { name: 'Otun Jagun A', assigned: 0, needed: 1 },
        { name: 'Jagun Olu Ode', assigned: 1, needed: 1 },
        { name: 'Are Ago', assigned: 1, needed: 1 },
      ],
    },
    {
      title: 'PU Agents', sub: '158 polling units across the LGA',
      rows: [
        { name: 'Agents recruited', assigned: 151, needed: 158 },
        { name: 'Agents trained & verified', assigned: 142, needed: 158 },
        { name: 'Reserve agents', assigned: 12, needed: 16 },
      ],
    },
  ],
  ward: [
    {
      title: 'PU Agents', sub: 'All 12 polling units in Ataoja A ward',
      rows: [
        { name: 'PU 001 — Central Mosque I', assigned: 1, needed: 1 },
        { name: 'PU 003 — Township Hall', assigned: 1, needed: 1 },
        { name: 'PU 005 — Ansar-U-Deen Sch.', assigned: 1, needed: 1 },
        { name: 'PU 008 — St. Charles Pry Sch.', assigned: 1, needed: 1 },
        { name: 'PU 010 — Open Space, Oke Baale', assigned: 0, needed: 1 },
        { name: 'PU 012 — Community Hall', assigned: 1, needed: 1 },
      ],
    },
    {
      title: 'Reserve & logistics', sub: 'Backup coverage for election day',
      rows: [
        { name: 'Reserve agents on standby', assigned: 2, needed: 2 },
        { name: 'Transport arrangements', assigned: 3, needed: 3 },
        { name: 'Comms devices distributed', assigned: 11, needed: 12 },
      ],
    },
  ],
};

const PHASES: Record<CoordRoleId, { pre: PhaseTask[]; day: PhaseTask[] }> = {
  national: {
    pre: [
      { label: 'All 37 state coordinators appointed & briefed', done: true },
      { label: 'LGA coordinator coverage above 95%', done: false },
      { label: 'National agent training completed', done: true },
      { label: 'Escalation & legal response channels tested', done: true },
      { label: 'Reserve agent pool activated in weak states', done: false },
    ],
    day: [
      { label: 'Morning check-in from all state commands', done: true },
      { label: 'Mid-day SITREP collated (1:00 PM)', done: true },
      { label: 'Close-of-polls confirmation from all states', done: false },
      { label: 'EC8A collation tracking live', done: false },
    ],
  },
  state: {
    pre: [
      { label: 'All 30 LGA coordinators appointed', done: false },
      { label: 'Ward coordinator coverage above 95%', done: true },
      { label: 'PU agent training completed statewide', done: false },
      { label: 'State escalation channel tested', done: true },
    ],
    day: [
      { label: 'Morning check-in from all LGA commands', done: true },
      { label: 'Mid-day SITREP submitted to National', done: true },
      { label: 'Close-of-polls confirmation from all LGAs', done: false },
      { label: 'LGA collation centre coverage confirmed', done: false },
    ],
  },
  lga: {
    pre: [
      { label: 'All 15 ward coordinators appointed', done: false },
      { label: 'PU agent recruitment at 100%', done: false },
      { label: 'Agent training & verification completed', done: true },
      { label: 'LGA collation centre logistics confirmed', done: true },
    ],
    day: [
      { label: 'Morning check-in from all wards', done: true },
      { label: 'Mid-day SITREP submitted to State', done: true },
      { label: 'Close-of-polls confirmation from all wards', done: false },
      { label: 'Ward collation results received', done: false },
    ],
  },
  ward: {
    pre: [
      { label: 'All 12 PU agents recruited & verified', done: false },
      { label: 'Agents briefed on EC8A photo protocol', done: true },
      { label: 'Comms devices tested with every agent', done: true },
      { label: 'Reserve agents confirmed available', done: true },
    ],
    day: [
      { label: 'All agents checked in by 7:30 AM', done: false },
      { label: 'Accreditation opening reported at every PU', done: true },
      { label: 'Mid-day turnout reports collected', done: true },
      { label: 'EC8A photos received from every PU', done: false },
    ],
  },
};

/* ── helpers ──────────────────────────────────────────────────────────────── */

function pct(a: number, b: number) { return b === 0 ? 0 : Math.round((a / b) * 100); }

function barColor(p: number) {
  if (p >= 95) return 'bg-emerald-500';
  if (p >= 75) return 'bg-amber-500';
  return 'bg-rose-500';
}

/* ── page ─────────────────────────────────────────────────────────────────── */

export default function SituationRoomMonitoringPage({ roleId, partyId = 'ok', partyName = 'OK Movement' }: { roleId: CoordRoleId; partyId?: SRPartyId; partyName?: string }) {
  const role = getSRRole(roleId);
  const party = getSRParty(partyId);
  const groups = COVERAGE[roleId];
  const phases = PHASES[roleId];
  const [tab, setTab] = useState<'pre' | 'day' | 'post'>('pre');
  const [generated, setGenerated] = useState(false);

  const totals = groups.flatMap(g => g.rows);
  const totalAssigned = totals.reduce((s, r) => s + r.assigned, 0);
  const totalNeeded = totals.reduce((s, r) => s + r.needed, 0);
  const overallPct = pct(totalAssigned, totalNeeded);
  const gaps = totals.filter(r => r.assigned < r.needed).length;

  const TABS = [
    { id: 'pre' as const,  label: 'Pre-Election',  icon: CalendarCheck },
    { id: 'day' as const,  label: 'Election Day',  icon: Activity },
    { id: 'post' as const, label: 'Post-Election', icon: FileText },
  ];

  return (
    <div className="bg-page">
      <main className="section-wrapper py-6 sm:py-8 space-y-6">
        {/* header */}
        <div>
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-muted mb-2">
            <span className="w-8 h-px bg-accent inline-block" /> {role.scopeLabel}
          </p>
          <h1 className="font-display text-xl sm:text-3xl font-black text-primary tracking-tight flex items-center gap-2.5">
            {party.logoSrc && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={party.logoSrc} alt={`${party.short} logo`} className="w-8 h-8 rounded-lg object-contain bg-white ring-1 ring-black/10 shrink-0" />
            )}
            <Radar size={24} className="text-accent shrink-0" /> Election Coverage Monitoring
          </h1>
          <p className="text-sm text-secondary mt-1.5 flex items-center gap-1.5">
            <MapPin size={14} className="text-accent shrink-0" />
            <span className="truncate">Command: <span className="font-bold text-primary">{role.scopeName}</span></span>
          </p>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Overall coverage', value: `${overallPct}%`, icon: ShieldCheck },
            { label: 'Positions filled', value: `${totalAssigned.toLocaleString()}`, icon: Users },
            { label: 'Positions needed', value: `${totalNeeded.toLocaleString()}`, icon: Clock },
            { label: 'Coverage gaps', value: String(gaps), icon: AlertTriangle },
          ].map(k => (
            <div key={k.label} className="card rounded-2xl p-4 sm:p-5">
              <k.icon size={16} className="text-accent mb-2" />
              <p className="font-data text-xl sm:text-2xl font-black text-primary leading-none">{k.value}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{k.label}</p>
            </div>
          ))}
        </div>

        {/* phase tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors
                ${tab === t.id ? 'border-accent bg-accent/10 text-accent' : 'border-default text-secondary hover:text-primary hover:border-accent/50'}`}>
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>

        {tab === 'pre' && (
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            {/* coverage boards */}
            <div className="lg:col-span-2 space-y-6">
              {groups.map(g => (
                <section key={g.title} className="card rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-default">
                    <h2 className="text-sm font-bold text-primary">{g.title}</h2>
                    <p className="text-[11px] text-muted mt-0.5">{g.sub}</p>
                  </div>
                  <div className="divide-y divide-[var(--border-dim)]">
                    {g.rows.map(r => {
                      const p = pct(r.assigned, r.needed);
                      return (
                        <div key={r.name} className="px-5 py-3.5 flex items-center gap-3 sm:gap-4">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-primary truncate">{r.name}</p>
                            <div className="mt-1.5 h-1.5 rounded-full bg-dim overflow-hidden max-w-[260px]">
                              <div className={`h-full rounded-full ${barColor(p)}`} style={{ width: `${p}%` }} />
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-data text-xs font-bold text-primary">{r.assigned.toLocaleString()} / {r.needed.toLocaleString()}</p>
                            <p className={`text-[10px] font-bold ${p >= 95 ? 'text-emerald-500' : p >= 75 ? 'text-amber-500' : 'text-rose-500'}`}>{p}%</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* readiness checklist */}
            <section className="card rounded-2xl p-5" aria-label="Pre-election readiness">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <CalendarCheck size={15} className="text-accent" /> Readiness checklist
              </h2>
              <ul className="space-y-3">
                {phases.pre.map(t => (
                  <li key={t.label} className="flex items-start gap-2.5">
                    {t.done
                      ? <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                      : <Clock size={16} className="text-amber-500 shrink-0 mt-0.5" />}
                    <p className={`text-xs leading-relaxed ${t.done ? 'text-secondary' : 'text-primary font-semibold'}`}>{t.label}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {tab === 'day' && (
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            <section className="lg:col-span-2 card rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-default flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-primary">Live election-day coverage</h2>
                  <p className="text-[11px] text-muted mt-0.5">Check-in and reporting status across your command</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-accent inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent animate-pulse" /> Live
                </span>
              </div>
              <div className="divide-y divide-[var(--border-dim)]">
                {groups[groups.length - 1].rows.map(r => {
                  const p = pct(r.assigned, r.needed);
                  return (
                    <div key={r.name} className="px-5 py-3.5 flex items-center gap-3 sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-primary truncate">{r.name}</p>
                        <div className="mt-1.5 h-1.5 rounded-full bg-dim overflow-hidden max-w-[260px]">
                          <div className={`h-full rounded-full ${barColor(p)}`} style={{ width: `${p}%` }} />
                        </div>
                      </div>
                      <span className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold
                        ${p >= 95
                          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                          : p >= 75
                            ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25'
                            : 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25'}`}>
                        {p}% active
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card rounded-2xl p-5" aria-label="Election day milestones">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <Activity size={15} className="text-accent" /> Today&apos;s milestones
              </h2>
              <ul className="space-y-3">
                {phases.day.map(t => (
                  <li key={t.label} className="flex items-start gap-2.5">
                    {t.done
                      ? <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                      : <Clock size={16} className="text-amber-500 shrink-0 mt-0.5" />}
                    <p className={`text-xs leading-relaxed ${t.done ? 'text-secondary' : 'text-primary font-semibold'}`}>{t.label}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {tab === 'post' && (
          <div className="grid lg:grid-cols-3 gap-6 items-start">
            <section className="lg:col-span-2 card rounded-2xl p-5 sm:p-6">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-1.5">
                <FileText size={15} className="text-accent" /> Post-election situation report
              </h2>
              <p className="text-xs text-muted leading-relaxed mb-5">
                Generate the official {partyName} situation room report for <span className="font-semibold text-primary">{role.scopeName}</span>.
                It compiles coverage, incidents, reporting rates and result verification into one document.
              </p>

              {!generated ? (
                <button onClick={() => setGenerated(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.99]">
                  <Send size={14} /> Generate SITREP
                </button>
              ) : (
                <div className="rounded-2xl border border-default bg-surface p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-500" />
                    <p className="text-sm font-bold text-primary">SITREP generated — {role.scopeName}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Coverage achieved', value: `${overallPct}%` },
                      { label: 'Reporting rate', value: `${role.reportingPct}%` },
                      { label: 'Incidents logged', value: String(role.incidentsOpen) },
                      { label: 'Results verified', value: `${Math.max(overallPct - 4, 0)}%` },
                    ].map(s => (
                      <div key={s.label}>
                        <p className="font-data text-lg font-black text-primary leading-none">{s.value}</p>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">{s.label}</p>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-secondary leading-relaxed">
                    Field coverage held at {overallPct}% across the command. {gaps > 0
                      ? `${gaps} coverage gap${gaps > 1 ? 's were' : ' was'} flagged and covered from the reserve list.`
                      : 'No coverage gaps were recorded.'} All escalated incidents were routed to the appropriate coordinator in real time.
                  </p>
                  <button onClick={() => setGenerated(false)}
                    className="inline-flex items-center gap-2 rounded-xl border border-default px-4 py-2 text-xs font-bold text-secondary hover:text-primary hover:border-accent transition-colors">
                    <Download size={13} /> Download report (PDF) — simulated
                  </button>
                </div>
              )}
            </section>

            <section className="card rounded-2xl p-5" aria-label="Report contents">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <ShieldCheck size={15} className="text-accent" /> Report includes
              </h2>
              <ul className="space-y-3">
                {[
                  'Coverage summary by unit',
                  'Agent check-in & attrition log',
                  'Incident register with escalation trail',
                  'Result verification status (EC8A)',
                  'Recommendations for future elections',
                ].map(x => (
                  <li key={x} className="flex items-start gap-2.5">
                    <CheckCircle2 size={15} className="text-accent shrink-0 mt-0.5" />
                    <p className="text-xs text-secondary leading-relaxed">{x}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
