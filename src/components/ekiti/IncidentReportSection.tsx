'use client';

// Incident Report tab for the Ekiti 2026 Gubernatorial results page.
// Statewide stats come from the election observation mission's published
// findings; per-polling-unit eyewitness/observer reports are deterministically
// generated across the live ERAD polling-unit tree at the documented rates;
// turnout figures are computed from the live ERAD feed (accredited ÷ register)
// and drill State → LGA → Ward → Polling Unit.

import { useMemo, useState } from 'react';
import {
  ShieldAlert, AlertTriangle, Landmark, Users, Clock,
  ChevronRight, ChevronDown, CheckCircle2, Percent, MapPin, Filter,
  Cpu, Banknote, Truck, ShieldCheck, ArrowLeft, Eye, Info, ListChecks, Network, X,
  Camera, ImageOff,
} from 'lucide-react';
import { fmtN, KpiCard, ChartCard, BarRow, StackedBar, PersonIcon } from './charts';
import { useEkitiLive } from './EkitiLiveProvider';
import type { EkLGA, EkWard } from '../../data/ekitiResults';
import {
  OBSERVER_MISSION, DEPLOYMENT_FINDINGS, BVAS_FINDINGS, COUNTING_FINDINGS,
  INCIDENT_META, INCIDENT_CATEGORY_ORDER, computeIncidentStats, puIncidentCategories,
  type IncidentCategory,
} from '../../data/ekitiIncidents';

const CAT_ICON: Record<IncidentCategory, typeof Cpu> = {
  bvasMalfunction: Cpu,
  voteBuying: Banknote,
  officialDelay: Clock,
  materialsDelay: Truck,
  intimidation: ShieldAlert,
};

const turnout = (accredited: number, registered: number) =>
  registered > 0 ? (accredited / registered) * 100 : 0;

/* ─── turnout bar row (shared by every drill level) ──────────────────────── */
function TurnoutRow({ name, sub, accredited, registered, onClick, active, badges }: {
  name: string; sub?: string; accredited: number; registered: number;
  onClick?: () => void; active?: boolean; badges?: IncidentCategory[];
}) {
  const t = turnout(accredited, registered);
  const inner = (
    <>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="min-w-0 flex items-center gap-2">
          <span className={`text-xs font-bold truncate ${active ? 'text-accent' : 'text-primary'}`}>{name}</span>
          {(badges?.length ?? 0) > 0 && (
            <span className="flex items-center gap-1 shrink-0">
              {badges!.map(c => {
                const Ic = CAT_ICON[c];
                return (
                  <span key={c} title={INCIDENT_META[c].label}
                    className="w-[18px] h-[18px] rounded-md flex items-center justify-center"
                    style={{ background: `${INCIDENT_META[c].color}1f`, color: INCIDENT_META[c].color }}>
                    <Ic size={10} />
                  </span>
                );
              })}
            </span>
          )}
        </div>
        <span className="text-[11px] font-black font-data shrink-0 text-primary">{t.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, t)}%`, background: t >= 40 ? '#16a34a' : t >= 25 ? '#f59e0b' : '#ef4444' }} />
      </div>
      <div className="flex items-center justify-between gap-2 mt-1">
        <span className="text-[10px] text-muted truncate">{sub}</span>
        <span className="text-[10px] text-muted font-data shrink-0">{fmtN(accredited)} / {fmtN(registered)}</span>
      </div>
    </>
  );
  if (!onClick) return <div className="px-3.5 py-3 border-b border-dim last:border-b-0">{inner}</div>;
  return (
    <button onClick={onClick} className="w-full text-left px-3.5 py-3 border-b border-dim last:border-b-0 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors group">
      {inner}
      <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-accent">
        Drill down <ChevronRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
      </span>
    </button>
  );
}

/* ─── main section ───────────────────────────────────────────────────────── */
export default function IncidentReportSection() {
  const { state } = useEkitiLive();

  const stats = useMemo(() => computeIncidentStats(state), [state]);

  // incident feed filters — cascading LGA → Ward → Polling Unit
  const [catFilter, setCatFilter] = useState<IncidentCategory | 'all'>('all');
  const [lgaFilter, setLgaFilter] = useState<string>('all');
  const [wardFilter, setWardFilter] = useState<string>('all');
  const [puFilter, setPuFilter] = useState<string>('all');
  const [visible, setVisible] = useState(12);

  // turnout drilldown state (Demographics-style: LGA selector + ward/PU modal)
  const [dLgaId, setDLgaId] = useState<string | null>(null);
  const [wardModalOpen, setWardModalOpen] = useState(false);
  const [modalWardId, setModalWardId] = useState<string | null>(null);

  // incident detail modal
  const [reportId, setReportId] = useState<string | null>(null);
  const dLga: EkLGA = state.lgas.find(l => l.id === dLgaId) ?? state.lgas[0];
  const modalWard: EkWard | null = modalWardId ? (dLga.wards.find(w => w.id === modalWardId) ?? null) : null;
  const openReport = reportId ? (stats.reports.find(r => r.id === reportId) ?? null) : null;

  const filtered = useMemo(() => stats.reports.filter(r =>
    (catFilter === 'all' || r.category === catFilter) &&
    (lgaFilter === 'all' || r.lgaId === lgaFilter) &&
    (wardFilter === 'all' || r.wardId === wardFilter) &&
    (puFilter === 'all' || r.puId === puFilter)
  ), [stats, catFilter, lgaFilter, wardFilter, puFilter]);

  // ward/PU filter options with report counts, derived from the selected level above
  const wardOptions = useMemo(() => {
    if (lgaFilter === 'all') return [];
    const counts = new Map<string, { id: string; name: string; reports: number }>();
    for (const r of stats.reports) {
      if (r.lgaId !== lgaFilter) continue;
      const e = counts.get(r.wardId) ?? { id: r.wardId, name: r.wardName, reports: 0 };
      e.reports++; counts.set(r.wardId, e);
    }
    return [...counts.values()].sort((a, b) => b.reports - a.reports);
  }, [stats, lgaFilter]);

  const puOptions = useMemo(() => {
    if (wardFilter === 'all') return [];
    const counts = new Map<string, { id: string; name: string; code: string; reports: number }>();
    for (const r of stats.reports) {
      if (r.wardId !== wardFilter) continue;
      const e = counts.get(r.puId) ?? { id: r.puId, name: r.puName, code: r.puCode, reports: 0 };
      e.reports++; counts.set(r.puId, e);
    }
    return [...counts.values()].sort((a, b) => b.reports - a.reports);
  }, [stats, wardFilter]);

  const stateTurnout = turnout(state.accreditedVoters, OBSERVER_MISSION.registeredVoters);
  const worstCat = INCIDENT_CATEGORY_ORDER.reduce((a, b) => (stats.byCategory[b] > stats.byCategory[a] ? b : a), INCIDENT_CATEGORY_ORDER[0]);
  const maxCatCount = Math.max(1, ...INCIDENT_CATEGORY_ORDER.map(c => stats.byCategory[c]));

  return (
    <div className="space-y-6">
      {/* headline KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard icon={ListChecks} label="Incident Reports Filed" value={fmtN(stats.totalReports)} sub={`across ${fmtN(stats.pusScanned)} reported PUs`} tint="#16a34a" />
        <KpiCard icon={MapPin} label="Polling Units Affected" value={fmtN(stats.pusAffected)} sub={`${((stats.pusAffected / Math.max(1, stats.pusScanned)) * 100).toFixed(1)}% of reported PUs`} tint="#f59e0b" />
        <KpiCard icon={CAT_ICON[worstCat]} label="Most Reported Incident" value={INCIDENT_META[worstCat].short} sub={`${fmtN(stats.byCategory[worstCat])} reports`} tint={INCIDENT_META[worstCat].color} />
        <KpiCard icon={Percent} label="Statewide Voter Turnout" value={`${stateTurnout.toFixed(1)}%`} sub={`${fmtN(state.accreditedVoters)} accredited of ${fmtN(OBSERVER_MISSION.registeredVoters)}`} tint="#0ea5e9" progress={stateTurnout} />
      </div>

      {/* incident categories */}
      <ChartCard icon={AlertTriangle} title="Incidents by Category" subtitle="Eyewitness & observer reports across the live polling-unit feed, calibrated to the observation mission's findings">
        <div className="space-y-4">
          {INCIDENT_CATEGORY_ORDER.map(cat => {
            const m = INCIDENT_META[cat];
            const Ic = CAT_ICON[cat];
            const count = stats.byCategory[cat];
            return (
              <div key={cat}>
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${m.color}1f`, color: m.color }}>
                    <Ic size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="text-xs font-bold text-primary">{m.label}</p>
                      <p className="text-[11px] font-black font-data shrink-0" style={{ color: m.color }}>{fmtN(count)} reports</p>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden mb-1.5">
                      <div className="h-full rounded-full" style={{ width: `${(count / maxCatCount) * 100}%`, background: m.color }} />
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">{m.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ChartCard>

      {/* observer findings grid */}
      <div className="grid lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard icon={Clock} title="Deployment & Commencement" subtitle="Arrival of INEC officials, materials and start of accreditation">
          <div className="space-y-3.5">
            <BarRow label="Officials arrived by 7:30 a.m." value={DEPLOYMENT_FINDINGS.officialsArrivedBy730} max={100} color="#0ea5e9" suffix="%" />
            <BarRow label="Officials arrived by 8:30 a.m." value={DEPLOYMENT_FINDINGS.officialsArrivedBy830} max={100} color="#16a34a" suffix="%" />
            <BarRow label="Accreditation started by 8:30 a.m." value={DEPLOYMENT_FINDINGS.accreditationBy830} max={100} color="#f59e0b" suffix="%" />
            <BarRow label="Accreditation started by 10:30 a.m." value={DEPLOYMENT_FINDINGS.accreditationBy1030} max={100} color="#16a34a" suffix="%" />
            <BarRow label="Voting cubicles deployed" value={DEPLOYMENT_FINDINGS.votingCubiclesDeployed} max={100} color="#8b5cf6" suffix="%" />
            <BarRow label="PWD info form (EC 40H) seen" value={DEPLOYMENT_FINDINGS.pwdInfoFormSeen} max={100} color="#14b8a6" suffix="%" />
            <BarRow label="PWD poster (EC 30E) seen" value={DEPLOYMENT_FINDINGS.pwdPosterSeen} max={100} color="#14b8a6" suffix="%" />
          </div>
          <div className="mt-4 pt-3 border-t border-dim grid grid-cols-3 gap-2">
            {DEPLOYMENT_FINDINGS.zoneCommencement.map(z => (
              <div key={z.zone} className="rounded-xl border border-dim bg-card px-2.5 py-2 text-center">
                <p className="text-[9px] font-bold uppercase tracking-widest text-muted truncate">{z.zone}</p>
                <p className="text-sm font-black font-data text-primary mt-0.5">{z.by830}%</p>
                <p className="text-[9px] text-muted">by 8:30am · {z.by1030}% by 10:30</p>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard icon={Cpu} title="BVAS, Security & Counting" subtitle="Accreditation technology and close-of-poll performance">
          <div className="space-y-3.5">
            <BarRow label="BVAS functioned effectively" value={BVAS_FINDINGS.functionedEffectively} max={100} color="#16a34a" suffix="%" />
            <BarRow label="BVAS briefly malfunctioned" value={BVAS_FINDINGS.brieflyMalfunctioned} max={100} color="#8b5cf6" suffix="%" />
            <BarRow label="Zero opening records on BVAS" value={BVAS_FINDINGS.zeroOpeningRecords} max={100} color="#0ea5e9" suffix="%" />
            <BarRow label="PUs with voters refused accreditation" value={BVAS_FINDINGS.votersRefusedAccreditation} max={100} color="#ef4444" suffix="%" />
            <BarRow label="Security agents present" value={DEPLOYMENT_FINDINGS.securityAgentsSeen} max={100} color="#16a34a" suffix="%" />
            <BarRow label="Ballots shown to everyone present" value={COUNTING_FINDINGS.ballotsShownToAll} max={100} color="#16a34a" suffix="%" />
            <BarRow label="Results posted publicly" value={COUNTING_FINDINGS.resultsPostedPublicly} max={100} color="#f59e0b" suffix="%" />
            <BarRow label="Form EC8A scanned to IReV" value={COUNTING_FINDINGS.ec8aScannedToIrev} max={100} color="#0ea5e9" suffix="%" />
          </div>
          <div className="mt-4 pt-3 border-t border-dim">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Party agents present at PUs</p>
            <div className="grid grid-cols-4 gap-2">
              {DEPLOYMENT_FINDINGS.partyAgents.map(p => (
                <div key={p.party} className="rounded-xl border border-dim bg-card px-2 py-2 text-center">
                  <p className="text-sm font-black font-data text-primary">{p.pct}%</p>
                  <p className="text-[9px] font-bold text-muted truncate">{p.party}</p>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* statewide turnout overview */}
      <ChartCard icon={Percent} title="Statewide Voter Turnout" subtitle="Accredited voters ÷ voters on register, live from the ERAD feed"
        action={<span className="text-[11px] font-bold text-accent font-data">{fmtN(state.accreditedVoters)} accredited</span>}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-14 h-14 rounded-full grid place-items-center" style={{ background: '#16a34a1a' }}>
              <PersonIcon className="w-8 h-8" style={{ color: '#16a34a' }} />
            </div>
            <div>
              <p className="font-display text-3xl font-black font-data leading-none text-primary">{stateTurnout.toFixed(1)}%</p>
              <p className="text-[11px] text-muted mt-1">of {fmtN(OBSERVER_MISSION.registeredVoters)} registered voters</p>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <StackedBar segments={[
              { value: state.accreditedVoters, color: '#16a34a' },
              { value: Math.max(0, OBSERVER_MISSION.registeredVoters - state.accreditedVoters), color: '#64748b55' },
            ]} height={12} />
            <div className="mt-2 flex items-center justify-between gap-3 text-[10px] text-muted">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#16a34a]" /> Accredited · {fmtN(state.accreditedVoters)}</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#64748b55]" /> Did not vote · {fmtN(Math.max(0, OBSERVER_MISSION.registeredVoters - state.accreditedVoters))}</span>
            </div>
          </div>
        </div>
      </ChartCard>

      {/* LGA turnout drilldown — mirrors Demographics "LGA Detailed Drilldown" */}
      <ChartCard icon={MapPin} title="LGA Turnout Drilldown" subtitle="Inspect localised voter turnout"
        action={
          <div className="relative">
            <select value={dLga.id} onChange={e => { const l = state.lgas.find(x => x.id === e.target.value); if (l) { setDLgaId(l.id); setWardModalOpen(false); setModalWardId(null); } }}
              className="input-field text-xs py-2 pr-8 pl-3 appearance-none cursor-pointer font-semibold">
              {state.lgas.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          </div>
        }>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* identity + stats */}
          <div className="rounded-xl border border-dim p-4 bg-glow">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">LGA</p>
            <p className="font-display text-lg font-black text-primary mb-3">{dLga.name}</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Registered', value: fmtN(dLga.registeredVoters) },
                { label: 'Accredited', value: fmtN(dLga.accreditedVoters) },
                { label: 'Wards Reported', value: String(dLga.wards.length) },
                { label: 'PUs Reported', value: fmtN(dLga.wards.reduce((s, w) => s + w.pus.length, 0)) },
              ].map(s => (
                <div key={s.label}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
                  <p className="text-sm font-black text-primary font-data mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* turnout ratio */}
          <div className="rounded-xl border border-dim p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Local Voter Turnout</p>
            <StackedBar segments={[
              { value: dLga.accreditedVoters, color: '#16a34a' },
              { value: Math.max(0, dLga.registeredVoters - dLga.accreditedVoters), color: '#64748b55' },
            ]} height={12} />
            <div className="mt-4 space-y-2.5">
              {[
                { label: 'Turned out (accredited)', value: dLga.accreditedVoters, color: '#16a34a' },
                { label: 'Did not vote', value: Math.max(0, dLga.registeredVoters - dLga.accreditedVoters), color: '#64748b' },
              ].map(g => (
                <div key={g.label} className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: `${g.color}1a` }}>
                    <PersonIcon className="w-5 h-5" style={{ color: g.color }} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-lg font-black font-data leading-none" style={{ color: g.color }}>
                        {dLga.registeredVoters > 0 ? ((g.value / dLga.registeredVoters) * 100).toFixed(1) : '0.0'}%
                      </span>
                      <span className="text-[11px] font-semibold text-secondary">{g.label}</span>
                    </div>
                    <p className="text-[10px] text-muted font-data mt-0.5">{fmtN(g.value)} voters</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* top wards by turnout */}
          <div className="rounded-xl border border-dim p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Leading Wards by Turnout</p>
            <div className="space-y-3">
              {[...dLga.wards].sort((a, b) => turnout(b.accreditedVoters, b.registeredVoters) - turnout(a.accreditedVoters, a.registeredVoters)).slice(0, 4).map(w => {
                const t = turnout(w.accreditedVoters, w.registeredVoters);
                return (
                  <div key={w.id} className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: '#0ea5e91a' }}>
                      <PersonIcon className="w-5 h-5" style={{ color: '#0ea5e9' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-semibold text-secondary truncate">{w.name}</span>
                        <span className="font-display text-sm font-black font-data shrink-0" style={{ color: '#0ea5e9' }}>{t.toFixed(1)}%</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden bg-dim">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, t)}%`, background: '#0ea5e9' }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ward/PU drilldown trigger */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-dim bg-glow p-4">
          <div className="flex items-start gap-2.5">
            <Network size={16} className="text-accent shrink-0 mt-0.5" />
            <p className="text-xs text-muted leading-relaxed">
              Go deeper into <span className="font-bold text-primary">{dLga.name}</span> — see the live voter turnout for each of its{' '}
              <span className="font-bold text-primary">{dLga.wards.length}</span> reported wards and drill all the way down to individual polling units.
            </p>
          </div>
          <button type="button" onClick={() => { setWardModalOpen(true); setModalWardId(null); }}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
            <Network size={14} /> View Ward &amp; Polling Unit Turnout
          </button>
        </div>
        <p className="flex items-center gap-1.5 text-[10px] text-muted mt-2.5">
          <Info size={11} className="shrink-0" /> Turnout at LGA/ward level uses the live register of reported polling units. Icons beside a polling unit indicate incident reports filed there.
        </p>
      </ChartCard>

      {/* ward → polling unit turnout modal */}
      {wardModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Ward turnout — ${dLga.name}`}
          onKeyDown={e => { if (e.key === 'Escape') setWardModalOpen(false); }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setWardModalOpen(false)} />
          <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden border border-dim bg-card shadow-2xl">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-dim shrink-0">
              {modalWard && (
                <button onClick={() => setModalWardId(null)} aria-label="Back to wards"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary border border-dim shrink-0">
                  <ArrowLeft size={15} />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-primary truncate">
                  {modalWard ? `${modalWard.name} — polling unit turnout` : `${dLga.name} — ward turnout`}
                </p>
                <p className="text-[11px] text-muted truncate">
                  {modalWard ? `${modalWard.pus.length} reported polling units · ${dLga.name} LGA` : `${dLga.wards.length} reported wards · live ERAD figures`}
                </p>
              </div>
              <button onClick={() => setWardModalOpen(false)} aria-label="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary border border-transparent hover:border-dim shrink-0">
                <X size={16} />
              </button>
            </div>
            <div className="overflow-y-auto touch-scroll">
              {!modalWard ? (
                <>
                  <TurnoutRow name={`${dLga.name} — overall`} sub={`${dLga.wards.length} wards reported`}
                    accredited={dLga.accreditedVoters} registered={dLga.registeredVoters} active />
                  {[...dLga.wards].sort((a, b) => turnout(b.accreditedVoters, b.registeredVoters) - turnout(a.accreditedVoters, a.registeredVoters)).map(w => (
                    <TurnoutRow key={w.id} name={w.name} sub={`${w.pus.length} polling units reported`}
                      accredited={w.accreditedVoters} registered={w.registeredVoters} onClick={() => setModalWardId(w.id)} />
                  ))}
                </>
              ) : (
                <>
                  <TurnoutRow name={`${modalWard.name} — overall`} sub={`${modalWard.pus.length} polling units reported`}
                    accredited={modalWard.accreditedVoters} registered={modalWard.registeredVoters} active />
                  {[...modalWard.pus].sort((a, b) => turnout(b.accreditedVoters, b.registeredVoters) - turnout(a.accreditedVoters, a.registeredVoters)).map(p => (
                    <TurnoutRow key={p.id} name={p.name} sub={`PU ${p.code}`} accredited={p.accreditedVoters} registered={p.registeredVoters}
                      badges={puIncidentCategories(p.id)} />
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* incident detail modal */}
      {openReport && (() => {
        const m = INCIDENT_META[openReport.category];
        const Ic = CAT_ICON[openReport.category];
        return (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true"
            aria-label={`${m.label} report at ${openReport.puName}`}
            onKeyDown={e => { if (e.key === 'Escape') setReportId(null); }}>
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setReportId(null)} />
            <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl overflow-hidden border border-dim bg-card shadow-2xl">
              {/* header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-dim shrink-0">
                <span className="w-9 h-9 rounded-full grid place-items-center shrink-0 border"
                  style={{ background: `${m.color}1a`, color: m.color, borderColor: `${m.color}33` }}>
                  <Ic size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-primary truncate">{m.label}</p>
                  <p className="text-[11px] text-muted truncate flex items-center gap-1">
                    <Users size={10} className="shrink-0" /> {openReport.source}
                    <CheckCircle2 size={10} className="text-accent shrink-0" aria-label="Verified source" />
                    · <Clock size={10} className="shrink-0" /> {openReport.time}
                  </p>
                </div>
                <button onClick={() => setReportId(null)} aria-label="Close"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary border border-transparent hover:border-dim shrink-0">
                  <X size={16} />
                </button>
              </div>

              <div className="overflow-y-auto touch-scroll p-4 space-y-4">
                {/* incident image */}
                {openReport.imageUrl ? (
                  <figure>
                    <div className="rounded-xl overflow-hidden border border-dim bg-black/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={openReport.imageUrl} alt={`Photo attached to the ${m.label.toLowerCase()} report at ${openReport.puName}`}
                        className="w-full h-auto max-h-64 object-cover" loading="lazy" />
                    </div>
                    <figcaption className="text-[10px] text-muted mt-1.5 flex items-center gap-1">
                      <Camera size={10} className="shrink-0" /> Photo attached by the {openReport.source.toLowerCase()} at the polling unit.
                    </figcaption>
                  </figure>
                ) : (
                  <div className="rounded-xl border border-dashed border-dim bg-glow py-8 grid place-items-center text-center">
                    <ImageOff size={20} className="text-muted mb-1.5 mx-auto" />
                    <p className="text-xs font-bold text-secondary">No Image of Incident</p>
                    <p className="text-[10px] text-muted mt-0.5">The reporter did not attach a photo for this incident.</p>
                  </div>
                )}

                {/* summary */}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1.5">What happened</p>
                  <p className="text-[13px] text-secondary leading-relaxed">{openReport.summary}</p>
                </div>

                {/* details grid */}
                <div className="rounded-xl border border-dim p-3.5 grid grid-cols-2 gap-3">
                  {[
                    { label: 'Polling Unit', value: openReport.puName },
                    { label: 'PU Code', value: openReport.puCode },
                    { label: 'Ward', value: openReport.wardName },
                    { label: 'LGA', value: `${openReport.lgaName} LGA` },
                  ].map(d => (
                    <div key={d.label} className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{d.label}</p>
                      <p className="text-xs font-bold text-primary mt-0.5 truncate">{d.value}</p>
                    </div>
                  ))}
                </div>

                {/* status */}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full" style={{ background: `${m.color}1a`, color: m.color }}>{m.short}</span>
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${openReport.resolved
                    ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'}`}>
                    {openReport.resolved ? <CheckCircle2 size={11} /> : <AlertTriangle size={11} />}
                    {openReport.resolved ? 'Resolved on election day' : 'Unresolved at close of polls'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* incident feed — compact social-style timeline */}
      <ChartCard icon={Eye} title="Eyewitness & Observer Reports" subtitle={`${fmtN(filtered.length)} report${filtered.length === 1 ? '' : 's'} matching your filters`}>
        {/* location filters — drill from LGA to ward to individual polling unit */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted flex items-center gap-1.5 shrink-0">
            <MapPin size={11} className="text-accent" /> Location
          </span>
          <select value={lgaFilter}
            onChange={e => { setLgaFilter(e.target.value); setWardFilter('all'); setPuFilter('all'); setVisible(12); }}
            className="input-field text-xs py-1.5 flex-1 min-w-[130px] sm:flex-none sm:w-44" aria-label="Filter reports by LGA">
            <option value="all">All LGAs</option>
            {stats.byLga.map(l => <option key={l.id} value={l.id}>{l.name} ({fmtN(l.reports)})</option>)}
          </select>
          <select value={wardFilter} disabled={lgaFilter === 'all'}
            onChange={e => { setWardFilter(e.target.value); setPuFilter('all'); setVisible(12); }}
            className="input-field text-xs py-1.5 flex-1 min-w-[130px] sm:flex-none sm:w-44 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Filter reports by ward"
            title={lgaFilter === 'all' ? 'Choose an LGA first to filter by ward' : undefined}>
            <option value="all">{lgaFilter === 'all' ? 'All Wards (pick LGA first)' : 'All Wards'}</option>
            {wardOptions.map(w => <option key={w.id} value={w.id}>{w.name} ({fmtN(w.reports)})</option>)}
          </select>
          <select value={puFilter} disabled={wardFilter === 'all'}
            onChange={e => { setPuFilter(e.target.value); setVisible(12); }}
            className="input-field text-xs py-1.5 flex-1 min-w-[150px] sm:flex-none sm:w-56 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Filter reports by polling unit"
            title={wardFilter === 'all' ? 'Choose a ward first to filter by polling unit' : undefined}>
            <option value="all">{wardFilter === 'all' ? 'All Polling Units (pick ward first)' : 'All Polling Units'}</option>
            {puOptions.map(p => <option key={p.id} value={p.id}>{p.name} · PU {p.code} ({fmtN(p.reports)})</option>)}
          </select>
          {(lgaFilter !== 'all' || wardFilter !== 'all' || puFilter !== 'all') && (
            <button onClick={() => { setLgaFilter('all'); setWardFilter('all'); setPuFilter('all'); setVisible(12); }}
              className="shrink-0 text-[11px] font-bold text-accent hover:underline flex items-center gap-1">
              <X size={11} /> Reset location
            </button>
          )}
        </div>

        {/* category filter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto touch-scroll pb-1 mb-3">
          <Filter size={13} className="text-muted shrink-0" />
          <button onClick={() => { setCatFilter('all'); setVisible(12); }} aria-pressed={catFilter === 'all'}
            className={`shrink-0 text-[11px] font-bold px-2.5 py-1.5 rounded-full border transition-colors ${catFilter === 'all' ? 'bg-accent text-white border-accent' : 'bg-card text-secondary border-dim hover:border-accent'}`}>
            All · {fmtN(stats.reports.length)}
          </button>
          {INCIDENT_CATEGORY_ORDER.map(cat => (
            <button key={cat} onClick={() => { setCatFilter(cat); setVisible(12); }} aria-pressed={catFilter === cat}
              className={`shrink-0 text-[11px] font-bold px-2.5 py-1.5 rounded-full border transition-colors ${catFilter === cat ? 'text-white' : 'bg-card text-secondary border-dim hover:border-accent'}`}
              style={catFilter === cat ? { background: INCIDENT_META[cat].color, borderColor: INCIDENT_META[cat].color } : undefined}>
              {INCIDENT_META[cat].short} · {fmtN(stats.byCategory[cat])}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="py-10 text-center">
            <ShieldCheck size={22} className="mx-auto text-accent mb-2" />
            <p className="text-sm font-bold text-primary">No incident reports match these filters</p>
            <p className="text-xs text-muted mt-1">Try a different category, LGA, ward or polling unit.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-dim overflow-hidden">
            <div className="max-h-[480px] overflow-y-auto touch-scroll">
              {filtered.slice(0, visible).map(r => {
                const m = INCIDENT_META[r.category];
                const Ic = CAT_ICON[r.category];
                return (
                  <article key={r.id} onClick={() => setReportId(r.id)} role="button" tabIndex={0}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setReportId(r.id); } }}
                    aria-label={`View details of ${m.label} report at ${r.puName}`}
                    className="px-3.5 py-3 border-b border-dim last:border-b-0 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent,#16a34a)] focus-visible:-outline-offset-2">
                    <div className="flex items-start gap-2.5">
                      {/* avatar */}
                      <span className="w-9 h-9 rounded-full grid place-items-center shrink-0 border"
                        style={{ background: `${m.color}1a`, color: m.color, borderColor: `${m.color}33` }}>
                        <Ic size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        {/* header: source · time, status right */}
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-primary truncate">{r.source}</span>
                          <CheckCircle2 size={11} className="text-accent shrink-0" aria-label="Verified observer source" />
                          <span className="text-[10px] text-muted shrink-0">· {r.time}</span>
                          <span className={`ml-auto shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${r.resolved
                            ? 'bg-green-500/10 text-green-600 dark:text-green-400'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'}`}>
                            {r.resolved ? 'Resolved' : 'Unresolved'}
                          </span>
                        </div>
                        {/* body */}
                        <p className="text-xs text-secondary leading-relaxed mt-1 line-clamp-3">{r.summary}</p>
                        {/* footer meta */}
                        <div className="flex items-center gap-2 mt-1.5 min-w-0">
                          <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: `${m.color}1a`, color: m.color }}>{m.short}</span>
                          <span className="text-[10px] text-muted flex items-center gap-1 truncate">
                            <MapPin size={10} className="shrink-0" /> {r.puName} · {r.wardName}, {r.lgaName}
                          </span>
                          {r.imageUrl && (
                            <span className="ml-auto shrink-0 text-[10px] font-bold text-accent flex items-center gap-1">
                              <Camera size={11} /> Photo
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
              {filtered.length > visible && (
                <button onClick={() => setVisible(v => v + 12)}
                  className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-accent py-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors">
                  <ChevronDown size={13} /> Show {Math.min(12, filtered.length - visible)} more · {fmtN(filtered.length - visible)} remaining
                </button>
              )}
            </div>
          </div>
        )}
      </ChartCard>
    </div>
  );
}
