'use client';

/**
 * Osun 2026 — Demographics & Accessibility tab.
 * Mirrors the Ekiti DemographicsSection layout exactly (same shared chart
 * primitives + WardDemographicModal). Data comes from osunAnalytics.ts:
 * REAL official figures from the erad.ng /demographics publication (register,
 * gender, age, wards, PWD, occupations); only PVC collection is modelled.
 */
import { useState, useEffect } from 'react';
import {
  Users, Building2, MapPin, Vote, VenetianMask, BarChart3,
  Briefcase, Accessibility, PieChart, Info, ChevronDown, ShieldAlert,
  Network,
} from 'lucide-react';
import {
  OSUN_ANALYTICS_LGAS, OSUN_DEMO_TOTALS, OSUN_OCCUPATIONS, OSUN_PWD_BY_TYPE,
  OSUN_PWD_TOTAL, OSUN_ANALYTICS_AS_OF,
} from '../../data/osunAnalytics';
import { AGE_BANDS } from '../../data/ekitiAnalytics';
import {
  fmtN, PALETTE, KpiCard, ChartCard, Donut, BarRow, StackedBar, Legend,
  FemaleIcon, MaleIcon, PersonIcon,
} from '../ekiti/charts';
import WardDemographicModal from '../ekiti/WardDemographicModal';

const DEMO_TOTALS = OSUN_DEMO_TOTALS;
const FEMALE = '#ec4899';
const MALE = '#3b82f6';
const AGE_COLORS = ['#16a34a', '#3b82f6', '#f59e0b'];
const pctOf = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(1) : '0.0');

export default function OsunDemographicsSection() {
  const [lgaId, setLgaId] = useState(OSUN_ANALYTICS_LGAS[0].id);
  const [wardModalOpen, setWardModalOpen] = useState(false);
  const selected = OSUN_ANALYTICS_LGAS.find(l => l.id === lgaId)!;

  // close the ward modal whenever the inspected LGA changes (no render-phase setState)
  useEffect(() => { setWardModalOpen(false); }, [lgaId]);

  const byReg = [...OSUN_ANALYTICS_LGAS].sort((a, b) => b.registered - a.registered);
  const occMax = OSUN_OCCUPATIONS[0]?.count ?? 1;
  const pwdMax = OSUN_PWD_BY_TYPE[0]?.count ?? 1;

  // dynamic "largest bloc" age band
  const topBand = AGE_BANDS.reduce((a, b) =>
    DEMO_TOTALS.age[b.key] > DEMO_TOTALS.age[a.key] ? b : a);

  const kpis = [
    { icon: Users, label: 'Registered Voters', value: fmtN(DEMO_TOTALS.registered), sub: 'On the INEC register', tint: '#16a34a' },
    { icon: Building2, label: 'Local Govt Areas', value: String(DEMO_TOTALS.lgas), sub: 'Administrative LGAs', tint: '#3b82f6' },
    { icon: MapPin, label: 'Wards', value: String(DEMO_TOTALS.wards), sub: 'Registration areas', tint: '#f59e0b' },
    { icon: Vote, label: 'Polling Units', value: fmtN(DEMO_TOTALS.pus), sub: 'Voting locations', tint: '#8b5cf6' },
  ];

  return (
    <div className="space-y-5">
      {/* header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
            <PieChart size={20} className="text-accent" /> Demographics &amp; Accessibility
          </h2>
          <p className="text-sm text-muted mt-1">State-level voter statistics — gender, age, occupation &amp; accessibility profile.</p>
        </div>
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 self-start sm:self-auto shrink-0">
          <Info size={11} /> Official LGA &amp; ward register
        </span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* gender + age profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard icon={VenetianMask} title="Gender Distribution" subtitle="Statewide ratio overview">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <Donut
              segments={[{ value: DEMO_TOTALS.female, color: FEMALE }, { value: DEMO_TOTALS.male, color: MALE }]}
              centerLabel={`${pctOf(DEMO_TOTALS.female, DEMO_TOTALS.registered)}%`}
              centerSub="Female"
            />
            <div className="flex-1 w-full space-y-3">
              {[
                { label: 'Female Voters', value: DEMO_TOTALS.female, color: FEMALE, Icon: FemaleIcon },
                { label: 'Male Voters', value: DEMO_TOTALS.male, color: MALE, Icon: MaleIcon },
              ].map(g => (
                <div key={g.label} className="flex items-center gap-3 rounded-xl border border-dim p-3">
                  <div className="w-12 h-12 rounded-full grid place-items-center shrink-0" style={{ background: `${g.color}1a` }}>
                    <g.Icon className="w-7 h-7" style={{ color: g.color }} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-black font-data leading-none" style={{ color: g.color }}>
                        {pctOf(g.value, DEMO_TOTALS.registered)}%
                      </span>
                      <span className="text-xs font-semibold text-secondary">{g.label}</span>
                    </div>
                    <p className="text-[11px] text-muted mt-1">{fmtN(g.value)} on the register</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>

        <ChartCard icon={BarChart3} title="Age Profile" subtitle="Statewide voter age distribution">
          <div className="space-y-4">
            {AGE_BANDS.map((band, i) => {
              const v = DEMO_TOTALS.age[band.key];
              const pct = pctOf(v, DEMO_TOTALS.registered);
              return (
                <div key={band.key} className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full grid place-items-center shrink-0" style={{ background: `${AGE_COLORS[i]}1a` }}>
                    <PersonIcon className="w-6 h-6" style={{ color: AGE_COLORS[i] }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-semibold text-secondary">{band.label}</span>
                      <span className="font-data text-[11px] shrink-0">
                        <span className="font-display text-base font-black" style={{ color: AGE_COLORS[i] }}>{pct}%</span>
                        <span className="text-muted ml-1.5">{fmtN(v)}</span>
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden bg-dim">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, background: AGE_COLORS[i] }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-glow border border-dim p-3">
            <Info size={13} className="text-accent shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed text-muted">
              <span className="font-bold text-primary">{topBand.label}</span> voters form the single largest bloc at{' '}
              <span className="font-bold text-primary">{pctOf(DEMO_TOTALS.age[topBand.key], DEMO_TOTALS.registered)}%</span> of the register.
            </p>
          </div>
        </ChartCard>
      </div>

      {/* gender by LGA — human infographic */}
      <ChartCard icon={Users} title="Gender Breakdown by LGA" subtitle="Female vs male registration per LGA"
        action={<Legend items={[{ label: 'Female', color: FEMALE }, { label: 'Male', color: MALE }]} />}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1 -mr-1">
          {byReg.map(l => {
            const fPct = pctOf(l.female, l.registered);
            const mPct = pctOf(l.male, l.registered);
            return (
              <div key={l.id} className="rounded-2xl border border-dim bg-card p-3.5 hover:border-accent/40 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-sm font-bold text-primary truncate">{l.name}</span>
                  <span className="text-[11px] text-muted font-data shrink-0">{fmtN(l.registered)} reg.</span>
                </div>
                <div className="flex items-center gap-3">
                  {/* female figure */}
                  <div className="flex flex-col items-center gap-1 w-14 shrink-0">
                    <div className="w-11 h-11 rounded-full grid place-items-center" style={{ background: `${FEMALE}1a` }}>
                      <FemaleIcon className="w-6 h-6" style={{ color: FEMALE }} />
                    </div>
                    <span className="font-display text-base font-black font-data leading-none" style={{ color: FEMALE }}>{fPct}%</span>
                  </div>
                  {/* proportional split */}
                  <div className="flex-1 min-w-0">
                    <StackedBar height={14}
                      segments={[{ value: l.female, color: FEMALE, label: 'Female' }, { value: l.male, color: MALE, label: 'Male' }]} />
                    <div className="flex items-center justify-between mt-2 text-[11px] font-semibold font-data">
                      <span className="flex items-center gap-1" style={{ color: FEMALE }}>
                        <FemaleIcon className="w-3 h-3" style={{ color: FEMALE }} />{fmtN(l.female)}
                      </span>
                      <span className="flex items-center gap-1" style={{ color: MALE }}>
                        {fmtN(l.male)}<MaleIcon className="w-3 h-3" style={{ color: MALE }} />
                      </span>
                    </div>
                  </div>
                  {/* male figure */}
                  <div className="flex flex-col items-center gap-1 w-14 shrink-0">
                    <div className="w-11 h-11 rounded-full grid place-items-center" style={{ background: `${MALE}1a` }}>
                      <MaleIcon className="w-6 h-6" style={{ color: MALE }} />
                    </div>
                    <span className="font-display text-base font-black font-data leading-none" style={{ color: MALE }}>{mPct}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </ChartCard>

      {/* age by LGA — human infographic */}
      <ChartCard icon={Users} title="Age Groups by LGA" subtitle="Age-band composition per LGA"
        action={<Legend items={AGE_BANDS.map((b, i) => ({ label: b.label, color: AGE_COLORS[i] }))} />}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1 -mr-1">
          {byReg.map(l => (
            <div key={l.id} className="rounded-2xl border border-dim bg-card p-3.5 hover:border-accent/40 transition-colors">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-sm font-bold text-primary truncate">{l.name}</span>
                <span className="text-[11px] text-muted font-data shrink-0">{fmtN(l.registered)} reg.</span>
              </div>
              <StackedBar height={14}
                segments={AGE_BANDS.map((b, i) => ({ value: l.age[b.key], color: AGE_COLORS[i], label: b.label }))} />
              <div className="grid grid-cols-3 gap-2 mt-3">
                {AGE_BANDS.map((b, i) => (
                  <div key={b.key} className="flex items-center gap-2 rounded-xl border border-dim p-2">
                    <div className="w-8 h-8 rounded-full grid place-items-center shrink-0" style={{ background: `${AGE_COLORS[i]}1a` }}>
                      <PersonIcon className="w-4 h-4" style={{ color: AGE_COLORS[i] }} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-black font-data leading-none" style={{ color: AGE_COLORS[i] }}>
                        {pctOf(l.age[b.key], l.registered)}%
                      </p>
                      <p className="text-[10px] text-muted truncate leading-tight mt-0.5">{b.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ChartCard>

      {/* occupation + PWD */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard icon={Briefcase} title="Voter Registrations by Occupation" subtitle="Ranking of registrant occupations">
          <div className="space-y-3">
            {OSUN_OCCUPATIONS.map((o, i) => (
              <BarRow key={o.label} label={o.label} value={o.count} max={occMax}
                color={PALETTE[i % PALETTE.length]} suffix={`· ${pctOf(o.count, DEMO_TOTALS.registered)}%`} />
            ))}
          </div>
        </ChartCard>

        <ChartCard icon={Accessibility} title="PWD Registrants by Disability Type"
          subtitle="Registered persons with disabilities"
          action={<span className="text-[11px] font-bold text-accent font-data">{fmtN(OSUN_PWD_TOTAL)} total</span>}>
          <div className="space-y-3">
            {OSUN_PWD_BY_TYPE.map((p, i) => (
              <BarRow key={p.label} label={p.label} value={p.count} max={pwdMax}
                color={PALETTE[(i + 3) % PALETTE.length]} suffix={`· ${pctOf(p.count, OSUN_PWD_TOTAL)}%`} />
            ))}
          </div>
        </ChartCard>
      </div>

      {/* LGA drilldown */}
      <ChartCard icon={MapPin} title="LGA Detailed Drilldown" subtitle="Inspect localised demographics"
        action={
          <div className="relative">
            <select value={lgaId} onChange={e => setLgaId(e.target.value)}
              className="input-field text-xs py-2 pr-8 pl-3 appearance-none cursor-pointer font-semibold">
              {OSUN_ANALYTICS_LGAS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          </div>
        }>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* identity + stats */}
          <div className="rounded-xl border border-dim p-4 bg-glow">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">LGA</p>
            <p className="font-display text-lg font-black text-primary mb-3">{selected.name}</p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Registered', value: fmtN(selected.registered) },
                { label: 'Wards', value: String(selected.wards) },
                { label: 'Polling Units', value: String(selected.pus) },
                { label: 'PWD Voters', value: fmtN(selected.pwd) },
              ].map(s => (
                <div key={s.label}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
                  <p className="text-sm font-black text-primary font-data mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* gender ratio */}
          <div className="rounded-xl border border-dim p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Local Gender Ratio</p>
            <StackedBar segments={[{ value: selected.female, color: FEMALE }, { value: selected.male, color: MALE }]} height={12} />
            <div className="mt-4 space-y-2.5">
              {[
                { label: 'Female', value: selected.female, color: FEMALE, Icon: FemaleIcon },
                { label: 'Male', value: selected.male, color: MALE, Icon: MaleIcon },
              ].map(g => (
                <div key={g.label} className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: `${g.color}1a` }}>
                    <g.Icon className="w-5 h-5" style={{ color: g.color }} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-lg font-black font-data leading-none" style={{ color: g.color }}>
                        {pctOf(g.value, selected.registered)}%
                      </span>
                      <span className="text-[11px] font-semibold text-secondary">{g.label}</span>
                    </div>
                    <p className="text-[10px] text-muted font-data mt-0.5">{fmtN(g.value)} voters</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* age composition */}
          <div className="rounded-xl border border-dim p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Age Composition</p>
            <div className="space-y-3">
              {AGE_BANDS.map((b, i) => {
                const apct = pctOf(selected.age[b.key], selected.registered);
                return (
                  <div key={b.key} className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: `${AGE_COLORS[i]}1a` }}>
                      <PersonIcon className="w-5 h-5" style={{ color: AGE_COLORS[i] }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-semibold text-secondary truncate">{b.label}</span>
                        <span className="font-data text-[11px] shrink-0">
                          <span className="font-display text-sm font-black" style={{ color: AGE_COLORS[i] }}>{apct}%</span>
                        </span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden bg-dim">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${apct}%`, background: AGE_COLORS[i] }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ward drilldown trigger */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-dim bg-glow p-4">
          <div className="flex items-start gap-2.5">
            <Network size={16} className="text-accent shrink-0 mt-0.5" />
            <p className="text-xs text-muted leading-relaxed">
              Go deeper into <span className="font-bold text-primary">{selected.name}</span> — see the registered voters, PVC collection
              and age split for each of its <span className="font-bold text-primary">{selected.wards}</span> wards.
            </p>
          </div>
          <button type="button" onClick={() => setWardModalOpen(true)}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
            <Network size={14} /> View Ward Demographic Analysis
          </button>
        </div>
      </ChartCard>

      {/* about these results */}
      <div className="rounded-2xl border border-dim bg-card p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-glow">
          <Info size={17} className="text-accent" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-0.5">About these results</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
            Final declared results for the 2026 Osun State Governorship election. Collation is complete and the winner
            has been declared by INEC. LGA, ward and polling-unit figures are drawn from the Election Result Analysis
            dashboard&apos;s verified result sheets. Drill all the way down from state to individual polling unit.
          </p>
        </div>
      </div>

      {/* disclaimer */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-500/15">
          <ShieldAlert size={17} className="text-amber-600 dark:text-amber-400" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-1">Disclaimer</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
            Collation for the 2026 Osun State Governorship election is complete and the result has been officially declared
            by INEC. The figures shown here are the final declared totals, reconciled against polling-unit sheets uploaded to
            the INEC IReV portal. NGelectionpolls is not a results authority. We publish results that INEC has released
            alongside what was submitted by our eyewitness reporters and monitors at polling units. If results are tampered
            with, our system is built to detect it and flag what changed — giving you a way to cross-check that the final
            numbers INEC announced match what was actually counted at the polling units.
          </p>
        </div>
      </div>

      <WardDemographicModal
        open={wardModalOpen}
        onClose={() => setWardModalOpen(false)}
        lga={selected}
        sourceNote="Source: official Osun demography publication on ERAD (erad.ng). Ward registered voters and age splits are real published figures; PVC collection is a modelled estimate (ERAD publishes PVC data for Ekiti only)."
      />
    </div>
  );
}
