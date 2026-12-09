'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  PieChart, Download, FileText, AlertTriangle, FileCheck2, Filter,
  Users, MapPin, Globe2, HeartHandshake, HandCoins, CreditCard, Megaphone, Activity, FileSpreadsheet, FileJson,
} from 'lucide-react';
import { PageHeader, SectionCard, Pill, StatGrid, FilterChips, DemoNote, type Stat } from '@/components/super-admin/ui';
import {
  BarList, Donut, Legend, CHART_COLORS,
  groupSum, groupCount, rowsToCsv, seriesToCsv, downloadCsv, downloadJson, downloadText, type Datum,
} from '@/components/super-admin/analytics';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import {
  PLATFORM_USERS, DONATIONS, ADOPTIONS, PAYMENT_GATEWAYS,
  ELECTIONS, TRAINEES, electionPhase,
  DASHBOARD_STATS as D, naira,
} from '@/data/superAdminMock';

type Tab = 'overview' | 'users' | 'reports' | 'donations' | 'adoptions' | 'export';

const TABS: { key: Tab; label: string; icon: typeof Users }[] = [
  { key: 'overview',  label: 'Overview',      icon: Activity },
  { key: 'users',     label: 'Users',         icon: Users },
  { key: 'reports',   label: 'Eyewitness Reports', icon: FileText },
  { key: 'donations', label: 'Donations',     icon: HandCoins },
  { key: 'adoptions', label: 'Adoptions',     icon: HeartHandshake },
  { key: 'export',    label: 'Generate Reports', icon: Download },
];

const stateOf = (loc: string) => loc.split('·')[0].trim();

/* small labelled metric list used by the pre/post-election performance cards */
function PerfList({ items, accent, footer }: { items: Datum[]; accent: string; footer?: string }) {
  return (
    <div>
      <ul className="space-y-2.5">
        {items.map(it => (
          <li key={it.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-sm text-secondary">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: accent }} />{it.label}
            </span>
            <span className="font-display text-lg font-bold text-primary leading-none">{it.value.toLocaleString()}</span>
          </li>
        ))}
      </ul>
      {footer && <p className="text-[11px] text-muted mt-3 pt-3 border-t border-dim">{footer}</p>}
    </div>
  );
}

interface LiveIncident {
  id: string;
  category: string;
  severity: string;
  status: 'pending' | 'approved' | 'rejected';
  election: { name: string; type: string };
  pollingUnit: { state: string; lga: string };
  reporter?: { displayName?: string };
  createdAt: string;
}

function dailyTrend(incidents: LiveIncident[]): Datum[] {
  const counts = new Map<string, number>();
  incidents.forEach(incident => {
    const date = new Date(incident.createdAt);
    if (!Number.isNaN(date.getTime())) {
      const day = date.toISOString().slice(0, 10);
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }
  });
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => ({ label, value }));
}

/* ── derive every distribution from platform and live incident datasets ─── */
function computeAnalytics(incidents: LiveIncident[]) {
    const localUsers = PLATFORM_USERS.filter(u => u.locale === 'Local');
    const diasporaUsers = PLATFORM_USERS.filter(u => u.locale === 'Diaspora');

    const donationsTotal = DONATIONS.reduce((s, d) => s + d.amount, 0);
    const adoptionsTotal = ADOPTIONS.reduce((s, d) => s + d.amount, 0);

    // payment-method usage across BOTH donations and adoptions
    const methodTxns = groupCount([...DONATIONS, ...ADOPTIONS], r => r.method);
    const methodValue = groupSum([...DONATIONS, ...ADOPTIONS], r => r.method, r => r.amount);

    // ── pre- vs post-election performance ──────────────────────────────────
    const phaseLabel: Record<string, string> = { upcoming: 'Upcoming', ongoing: 'Active / collation', past: 'Concluded' };
    const electionsByPhase = groupCount(ELECTIONS, e => phaseLabel[electionPhase(e.status)]);
    const eduFunds = DONATIONS.filter(d => d.purpose === 'Voter Education Campaign').reduce((s, d) => s + d.amount, 0);
    const prePerformance: Datum[] = [
      { label: 'Eyewitnesses onboarded', value: PLATFORM_USERS.filter(u => u.type === 'Eyewitness').length },
      { label: 'Trainees certified', value: TRAINEES.filter(t => t.status === 'certified').length },
      { label: 'Reporters mobilised', value: ADOPTIONS.length },
      { label: 'Upcoming elections', value: ELECTIONS.filter(e => electionPhase(e.status) === 'upcoming').length },
    ];
    const postPerformance: Datum[] = [
      { label: 'Reports submitted', value: incidents.length },
      { label: 'Reports approved', value: incidents.filter(r => r.status === 'approved').length },
      { label: 'High-severity reports', value: incidents.filter(r => r.severity === 'high').length },
      { label: 'Concluded elections', value: ELECTIONS.filter(e => electionPhase(e.status) === 'past').length },
    ];

    return {
      localUsers, diasporaUsers,
      usersByType: groupCount(PLATFORM_USERS, u => u.type),
      usersByState: groupCount(localUsers, u => u.state),
      usersByCountry: groupCount(diasporaUsers, u => u.country),
      usersLocaleSplit: [
        { label: 'Local (Nigeria)', value: localUsers.length },
        { label: 'Diaspora', value: diasporaUsers.length },
      ] as Datum[],

      donationsTotal,
      donationsByState: groupSum(DONATIONS.filter(d => d.locale === 'Local'), d => d.state, d => d.amount),
      donationsByCountry: groupSum(DONATIONS.filter(d => d.locale === 'Diaspora'), d => d.country, d => d.amount),
      donationsByMethod: groupSum(DONATIONS, d => d.method, d => d.amount),
      donationsByPurpose: groupSum(DONATIONS, d => d.purpose, d => d.amount),
      donationsLocaleSplit: [
        { label: 'Local (Nigeria)', value: DONATIONS.filter(d => d.locale === 'Local').reduce((s, d) => s + d.amount, 0) },
        { label: 'Diaspora', value: DONATIONS.filter(d => d.locale === 'Diaspora').reduce((s, d) => s + d.amount, 0) },
      ] as Datum[],

      reportsByState: groupCount(incidents, r => r.pollingUnit?.state || 'Unknown'),
      reportsByRole: groupCount(incidents, r => r.reporter?.displayName || 'Eyewitness'),
      reportsByCategory: groupCount(incidents, r => r.category),
      reportsBySeverity: groupCount(incidents, r => r.severity),
      reportsByElection: groupCount(incidents, r => r.election?.type || r.election?.name || 'Unknown'),
      reportsByStatus: groupCount(incidents, r => r.status),
      reportsTrend: dailyTrend(incidents),

      adoptionsTotal,
      adoptionsByState: groupCount(ADOPTIONS, ad => stateOf(ad.reporterLocation)),
      adoptionsValueByState: groupSum(ADOPTIONS, ad => stateOf(ad.reporterLocation), ad => ad.amount),
      adoptionsByMethod: groupSum(ADOPTIONS, ad => ad.method, ad => ad.amount),
      adoptionsByElection: groupCount(ADOPTIONS, ad => ad.electionType),
      adoptionsByStatus: groupCount(ADOPTIONS, ad => ad.status),

      methodTxns, methodValue,
      electionsByPhase, prePerformance, postPerformance, eduFunds,
    };
}

type Analytics = ReturnType<typeof computeAnalytics>;

export default function AnalyticsView() {
  const { audit, log } = useSuperAdmin();
  const [tab, setTab] = useState<Tab>('overview');
  const [auditFilter, setAuditFilter] = useState('all');
  const [incidents, setIncidents] = useState<LiveIncident[]>([]);
  const [incidentsLoading, setIncidentsLoading] = useState(true);
  const [incidentsError, setIncidentsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/trusted-results/incidents', { credentials: 'include' })
      .then(async response => {
        if (!response.ok) throw new Error('Unable to fetch incident reports');
        const payload = await response.json() as { incidents?: LiveIncident[] };
        if (!Array.isArray(payload.incidents)) throw new Error('Invalid incident response');
        if (!cancelled) setIncidents(payload.incidents);
      })
      .catch(() => { if (!cancelled) setIncidentsError(true); })
      .finally(() => { if (!cancelled) setIncidentsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const a = useMemo(() => computeAnalytics(incidents), [incidents]);

  /* lowest-coverage states for adoption mobilisation (states with reporters but few adoptions) */
  const mobilisationTargets = useMemo(() => {
    const reportStates = a.reportsByState;
    const adoptedStates = new Set(a.adoptionsByState.map(s => s.label));
    return reportStates
      .filter(s => !adoptedStates.has(s.label))
      .map(s => s.label);
  }, [a.reportsByState, a.adoptionsByState]);

  const reportsToday = incidents.filter(incident => {
    const date = new Date(incident.createdAt);
    return !Number.isNaN(date.getTime()) && date.toDateString() === new Date().toDateString();
  }).length;

  const shownAudit = audit.filter(e => auditFilter === 'all' || (auditFilter === 'flagged' ? e.flagged : !e.flagged));

  const overviewStats: Stat[] = [
    { icon: Users, label: 'Platform Users', value: D.totalUsers.toLocaleString(), sub: `${a.diasporaUsers.length} diaspora in sample`, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: FileText, label: 'Reports Today', value: incidentsLoading ? 'Loading…' : reportsToday.toLocaleString(), sub: incidentsError ? 'Incident data unavailable' : `${a.reportsByStatus.find(s => s.label === 'pending')?.value ?? 0} pending review`, color: 'text-violet-500', bg: 'bg-violet-500/10' },
    { icon: HandCoins, label: 'Donations Raised', value: naira(a.donationsTotal), sub: `${DONATIONS.length} transactions`, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: HeartHandshake, label: 'Adoption Value', value: naira(a.adoptionsTotal), sub: `${ADOPTIONS.length} reporters sponsored`, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  ];

  const topMethod = a.methodValue[0];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1300px] mx-auto pb-safe">
      <PageHeader icon={PieChart} title="Analytics & Data" subtitle="Platform-wide dashboards, distributions, performance & downloadable reports" />

      {/* tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 mb-4 sm:mb-5 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-hide">
        {TABS.map(t => {
          const active = tab === t.key;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-3.5 py-2.5 sm:py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all min-h-[40px] ${active ? 'bg-accent text-white shadow-sm' : 'text-secondary hover:bg-dim'}`}>
              <t.icon size={15} />{t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <>
          <StatGrid stats={overviewStats} />
          <div className="mb-5">
            <SectionCard title="Reports Volume by State" subtitle="Live eyewitness reports received per state">
              <BarList items={a.reportsByState} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} />
            </SectionCard>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Users: Local vs Diaspora" subtitle="Registered accounts">
              <div className="flex flex-col items-center gap-4">
                <Donut items={a.usersLocaleSplit} centerLabel="Users" centerValue={PLATFORM_USERS.length.toLocaleString()} />
                <Legend items={a.usersLocaleSplit} />
              </div>
            </SectionCard>
            <SectionCard title="Most-used Payment Method" subtitle="Across donations & adoptions, by value">
              <div className="flex flex-col items-center gap-4">
                <Donut items={a.methodValue.slice(0, 6)} centerLabel={topMethod?.label} centerValue={topMethod ? naira(topMethod.value) : '—'} />
                <Legend items={a.methodValue.slice(0, 6)} format={naira} />
              </div>
            </SectionCard>
          </div>

          {/* pre- vs post-election performance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Election Lifecycle" subtitle="Where the calendar stands">
              <div className="flex flex-col items-center gap-4">
                <Donut items={a.electionsByPhase} centerLabel="Elections" centerValue={ELECTIONS.length.toString()} />
                <Legend items={a.electionsByPhase} />
              </div>
            </SectionCard>
            <SectionCard title="Pre-election Performance" subtitle="Readiness & mobilisation">
              <PerfList items={a.prePerformance} accent="#3b82f6" footer={`Voter-education funding raised: ${naira(a.eduFunds)}`} />
            </SectionCard>
            <SectionCard title="Post-election Performance" subtitle="Field reporting & verification">
              <PerfList items={a.postPerformance} accent="#22c55e"
                footer={`Verification rate: ${Math.round((a.postPerformance[1].value / Math.max(1, a.postPerformance[0].value)) * 100)}%`} />
            </SectionCard>
          </div>

          <DemoNote>Incident reporting metrics are drawn from live incident records. Other platform distributions use the current platform dataset.</DemoNote>
        </>
      )}

      {tab === 'users' && (
        <>
          <StatGrid cols={4} stats={[
            { icon: Users, label: 'Total Users', value: PLATFORM_USERS.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { icon: MapPin, label: 'Local (Nigeria)', value: a.localUsers.length, color: 'text-accent', bg: 'bg-accent/10' },
            { icon: Globe2, label: 'Diaspora', value: a.diasporaUsers.length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
            { icon: MapPin, label: 'States Covered', value: a.usersByState.length, color: 'text-orange-500', bg: 'bg-orange-500/10' },
          ]} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Users by Role" subtitle="Eyewitnesses, volunteers, coordinators, donors & subscribers">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <Donut items={a.usersByType} centerLabel="Users" centerValue={PLATFORM_USERS.length.toString()} />
                <div className="flex-1 w-full"><Legend items={a.usersByType} /></div>
              </div>
            </SectionCard>
            <SectionCard title="Local vs Diaspora" subtitle="Account origin">
              <div className="flex flex-col items-center gap-4">
                <Donut items={a.usersLocaleSplit} centerLabel="Users" centerValue={PLATFORM_USERS.length.toString()} />
                <Legend items={a.usersLocaleSplit} />
              </div>
            </SectionCard>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Users by State" subtitle="Local accounts, by Nigerian state">
              <BarList items={a.usersByState} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} />
            </SectionCard>
            <SectionCard title="Diaspora by Country" subtitle="Overseas accounts">
              <BarList items={a.usersByCountry} colorAt={i => CHART_COLORS[(i + 3) % CHART_COLORS.length]} />
            </SectionCard>
          </div>
        </>
      )}

      {tab === 'reports' && (
        <>
          <StatGrid cols={4} stats={[
            { icon: FileText, label: 'Reports Submitted', value: incidentsLoading ? 'Loading…' : incidents.length, sub: incidentsError ? 'Unavailable' : undefined, color: 'text-violet-500', bg: 'bg-violet-500/10' },
            { icon: FileCheck2, label: 'Approved', value: a.reportsByStatus.find(s => s.label === 'approved')?.value ?? 0, color: 'text-accent', bg: 'bg-accent/10' },
            { icon: AlertTriangle, label: 'High Severity', value: a.reportsBySeverity.find(s => s.label === 'high')?.value ?? 0, color: 'text-red-500', bg: 'bg-red-500/10' },
            { icon: MapPin, label: 'States Reporting', value: a.reportsByState.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          ]} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Real-time Reports by State" subtitle="Submitted on election day">
              <BarList items={a.reportsByState} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} />
            </SectionCard>
              <SectionCard title="Reports by Reporter" subtitle="Live incident reporters">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <Donut items={a.reportsByRole} centerLabel="Reports" centerValue={incidents.length.toString()} />
                <div className="flex-1 w-full"><Legend items={a.reportsByRole} /></div>
              </div>
            </SectionCard>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 mb-5">
            <SectionCard title="By Category"><BarList items={a.reportsByCategory} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} /></SectionCard>
            <SectionCard title="By Severity"><BarList items={a.reportsBySeverity} colorAt={i => ['#ef4444', '#f59e0b', '#22c55e'][i] ?? '#3b82f6'} /></SectionCard>
            <SectionCard title="By Election Type"><BarList items={a.reportsByElection} colorAt={i => CHART_COLORS[(i + 2) % CHART_COLORS.length]} /></SectionCard>
          </div>
          <SectionCard title="Reports Volume Trend" subtitle="Daily live incident submissions" className="mb-5">
            <BarList items={a.reportsTrend} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} />
          </SectionCard>
        </>
      )}

      {tab === 'donations' && (
        <>
          <StatGrid cols={4} stats={[
            { icon: HandCoins, label: 'Total Raised', value: naira(a.donationsTotal), color: 'text-accent', bg: 'bg-accent/10' },
            { icon: CreditCard, label: 'Top Method', value: a.donationsByMethod[0]?.label ?? '—', sub: a.donationsByMethod[0] ? naira(a.donationsByMethod[0].value) : '', color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { icon: MapPin, label: 'From States', value: a.donationsByState.length, color: 'text-orange-500', bg: 'bg-orange-500/10' },
            { icon: Globe2, label: 'From Diaspora', value: naira(a.donationsLocaleSplit[1]?.value ?? 0), color: 'text-violet-500', bg: 'bg-violet-500/10' },
          ]} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Most-used Payment Method" subtitle="By total donation value">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <Donut items={a.donationsByMethod} centerLabel={a.donationsByMethod[0]?.label} centerValue={a.donationsByMethod[0] ? naira(a.donationsByMethod[0].value) : '—'} />
                <div className="flex-1 w-full"><Legend items={a.donationsByMethod} format={naira} /></div>
              </div>
            </SectionCard>
            <SectionCard title="Local vs Diaspora Giving" subtitle="Where donations originate">
              <div className="flex flex-col items-center gap-4">
                <Donut items={a.donationsLocaleSplit} centerLabel="Raised" centerValue={naira(a.donationsTotal)} />
                <Legend items={a.donationsLocaleSplit} format={naira} />
              </div>
            </SectionCard>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Donations by State" subtitle="Local donors"><BarList items={a.donationsByState} format={naira} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} /></SectionCard>
            <SectionCard title="Donations by Diaspora Country" subtitle="Overseas donors"><BarList items={a.donationsByCountry} format={naira} colorAt={i => CHART_COLORS[(i + 4) % CHART_COLORS.length]} /></SectionCard>
          </div>
          <SectionCard title="Donations by Purpose" subtitle="What donors are funding" className="mb-5">
            <BarList items={a.donationsByPurpose} format={naira} colorAt={i => CHART_COLORS[(i + 1) % CHART_COLORS.length]} />
          </SectionCard>
        </>
      )}

      {tab === 'adoptions' && (
        <>
          <StatGrid cols={4} stats={[
            { icon: HeartHandshake, label: 'Adoption Value', value: naira(a.adoptionsTotal), color: 'text-pink-500', bg: 'bg-pink-500/10' },
            { icon: Users, label: 'Reporters Sponsored', value: ADOPTIONS.length, color: 'text-accent', bg: 'bg-accent/10' },
            { icon: MapPin, label: 'States with Adoptions', value: a.adoptionsByState.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { icon: Megaphone, label: 'Mobilisation Gaps', value: mobilisationTargets.length, sub: 'reporting states, no adoptions', color: 'text-orange-500', bg: 'bg-orange-500/10' },
          ]} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Adoptions by State" subtitle="Where reporters are being sponsored">
              <BarList items={a.adoptionsByState} colorAt={i => CHART_COLORS[i % CHART_COLORS.length]} />
            </SectionCard>
            <SectionCard title="Adoption Value by State" subtitle="Sponsorship volume (₦)">
              <BarList items={a.adoptionsValueByState} format={naira} colorAt={i => CHART_COLORS[(i + 2) % CHART_COLORS.length]} />
            </SectionCard>
          </div>
          <SectionCard title="States Needing More Mobilisation" subtitle="Active reporting states with no sponsorships yet — prioritise outreach" className="mb-5">
            {mobilisationTargets.length === 0
              ? <p className="text-sm text-muted py-2">Every reporting state currently has at least one adoption. 🎉</p>
              : (
                <div className="flex flex-wrap gap-2">
                  {mobilisationTargets.map(s => (
                    <span key={s} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/25">
                      <MapPin size={12} />{s}
                    </span>
                  ))}
                </div>
              )}
          </SectionCard>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
            <SectionCard title="Adoptions by Election Type"><BarList items={a.adoptionsByElection} colorAt={i => CHART_COLORS[(i + 1) % CHART_COLORS.length]} /></SectionCard>
            <SectionCard title="Adoption Payment Methods" subtitle="By value">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <Donut items={a.adoptionsByMethod} centerLabel={a.adoptionsByMethod[0]?.label} centerValue={a.adoptionsByMethod[0] ? naira(a.adoptionsByMethod[0].value) : '—'} />
                <div className="flex-1 w-full"><Legend items={a.adoptionsByMethod} format={naira} /></div>
              </div>
            </SectionCard>
          </div>
        </>
      )}

      {tab === 'export' && (
        <ExportTab a={a} incidents={incidents} log={log} mobilisationTargets={mobilisationTargets} />
      )}

      {/* audit trail — always shown beneath the active tab */}
      <SectionCard title="Audit Trail" subtitle="Immutable record of privileged actions" noPad className="mt-1"
        actions={<div className="hidden sm:block"><FilterChips options={[{ key: 'all', label: 'All' }, { key: 'flagged', label: 'Flagged' }, { key: 'normal', label: 'Normal' }]} value={auditFilter} onChange={setAuditFilter} /></div>}>
        <div className="sm:hidden px-4 pt-3"><FilterChips options={[{ key: 'all', label: 'All' }, { key: 'flagged', label: 'Flagged' }, { key: 'normal', label: 'Normal' }]} value={auditFilter} onChange={setAuditFilter} /></div>
        <ul className="divide-y divide-dim">
          {shownAudit.length === 0 && <li className="px-5 py-10 text-center text-sm text-muted flex flex-col items-center gap-2"><Filter size={20} />No matching entries</li>}
          {shownAudit.map(e => (
            <li key={e.id} className="flex items-start gap-3 px-5 py-3">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${e.flagged ? 'bg-red-500/10' : 'bg-accent/10'}`}>
                {e.flagged ? <AlertTriangle size={14} className="text-red-500" /> : <FileCheck2 size={14} className="text-accent" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-primary leading-snug"><span className="font-semibold">{e.actor}</span> <span className="font-data text-xs text-accent">{e.action}</span></p>
                <p className="text-xs text-muted mt-0.5 truncate">{e.target} · {e.time}</p>
              </div>
              {e.flagged && <Pill cls="bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25">Flagged</Pill>}
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}

/* ─── Generate Reports tab ──────────────────────────────────────────────── */
interface ExportDef {
  name: string;
  desc: string;
  rows: string;
  csv: () => string;
}

function ExportTab({ a, incidents, log, mobilisationTargets }: {
  a: Analytics;
  incidents: LiveIncident[];
  log: (action: string, target: string) => void;
  mobilisationTargets: string[];
}) {
  const reports: ExportDef[] = [
    { name: 'All platform users', desc: 'Every account with role, origin & status', rows: `${PLATFORM_USERS.length} rows`,
      csv: () => rowsToCsv(PLATFORM_USERS.map(u => ({ ID: u.id, Name: u.name, Role: u.type, Origin: u.locale, State: u.state ?? '', Country: u.country ?? '', Status: u.status, Reports: u.reports }))) },
    { name: 'Users by role', desc: 'Eyewitnesses, volunteers, coordinators, donors & subscribers', rows: `${a.usersByType.length} roles`,
      csv: () => seriesToCsv(a.usersByType, 'Users') },
    { name: 'Users local vs diaspora', desc: 'Account origin split', rows: `${a.usersLocaleSplit.length} segments`,
      csv: () => seriesToCsv(a.usersLocaleSplit, 'Users') },
    { name: 'Users by state', desc: 'Local account counts per state', rows: `${a.usersByState.length} states`,
      csv: () => seriesToCsv(a.usersByState, 'Users') },
    { name: 'Diaspora users by country', desc: 'Overseas account counts', rows: `${a.usersByCountry.length} countries`,
      csv: () => seriesToCsv(a.usersByCountry, 'Users') },
    { name: 'Eyewitness reports (full)', desc: 'Live incident reports with location and status', rows: `${incidents.length} rows`,
      csv: () => rowsToCsv(incidents.map(r => ({ ID: r.id, Category: r.category, Severity: r.severity, Election: r.election?.name ?? '', ElectionType: r.election?.type ?? '', State: r.pollingUnit?.state ?? '', LGA: r.pollingUnit?.lga ?? '', Reporter: r.reporter?.displayName || 'Eyewitness', Status: r.status, CreatedAt: r.createdAt }))) },
    { name: 'Reports by state', desc: 'Real-time report counts per state', rows: `${a.reportsByState.length} states`,
      csv: () => seriesToCsv(a.reportsByState, 'Reports') },
    { name: 'Reports volume trend', desc: 'Daily live incident submissions', rows: `${a.reportsTrend.length} days`,
      csv: () => rowsToCsv(a.reportsTrend.map(d => ({ Day: d.label, Reports: d.value }))) },
    { name: 'Reports by reporter', desc: 'Live incident report submitters', rows: `${a.reportsByRole.length} reporters`,
      csv: () => seriesToCsv(a.reportsByRole, 'Reports') },
    { name: 'Reports by category', desc: 'Incident, violence, logistics, collation…', rows: `${a.reportsByCategory.length} categories`,
      csv: () => seriesToCsv(a.reportsByCategory, 'Reports') },
    { name: 'Reports by severity & election', desc: 'Severity and election-type breakdowns', rows: `${a.reportsBySeverity.length + a.reportsByElection.length} series`,
      csv: () => rowsToCsv([
        ...a.reportsBySeverity.map(s => ({ Dimension: 'Severity', Label: s.label, Reports: s.value })),
        ...a.reportsByElection.map(s => ({ Dimension: 'Election', Label: s.label, Reports: s.value })),
      ]) },
    { name: 'Donations ledger (full)', desc: 'Every donation with origin, method & status', rows: `${DONATIONS.length} rows`,
      csv: () => rowsToCsv(DONATIONS.map(d => ({ ID: d.id, Donor: d.donor, Type: d.donorType, Amount: d.amount, Method: d.method, Purpose: d.purpose, Origin: d.locale, State: d.state ?? '', Country: d.country ?? '', Status: d.status, Date: d.date }))) },
    { name: 'Donations local vs diaspora', desc: 'Giving totals (₦) by origin', rows: `${a.donationsLocaleSplit.length} segments`,
      csv: () => seriesToCsv(a.donationsLocaleSplit, 'Amount') },
    { name: 'Donations by state', desc: 'Local giving totals (₦) per state', rows: `${a.donationsByState.length} states`,
      csv: () => seriesToCsv(a.donationsByState, 'Amount') },
    { name: 'Donations by diaspora country', desc: 'Overseas giving totals (₦)', rows: `${a.donationsByCountry.length} countries`,
      csv: () => seriesToCsv(a.donationsByCountry, 'Amount') },
    { name: 'Donations by payment method', desc: 'Total value per gateway', rows: `${a.donationsByMethod.length} methods`,
      csv: () => seriesToCsv(a.donationsByMethod, 'Amount') },
    { name: 'Payment method usage (combined)', desc: 'Donations + adoptions: transactions & value (₦) per method', rows: `${a.methodValue.length} methods`,
      csv: () => rowsToCsv(a.methodValue.map(m => ({ Method: m.label, Transactions: a.methodTxns.find(t => t.label === m.label)?.value ?? 0, Value: m.value }))) },
    { name: 'Donations by purpose', desc: 'What donors are funding (₦)', rows: `${a.donationsByPurpose.length} purposes`,
      csv: () => seriesToCsv(a.donationsByPurpose, 'Amount') },
    { name: 'Adoptions ledger (full)', desc: 'Reporter sponsorships with state, election & method', rows: `${ADOPTIONS.length} rows`,
      csv: () => rowsToCsv(ADOPTIONS.map(ad => ({ ID: ad.id, Subscriber: ad.subscriber, Reporter: ad.reporter, Location: ad.reporterLocation, Election: ad.electionType, Amount: ad.amount, Method: ad.method, Status: ad.status, Date: ad.date }))) },
    { name: 'Adoptions by state', desc: 'Sponsorship counts per state', rows: `${a.adoptionsByState.length} states`,
      csv: () => seriesToCsv(a.adoptionsByState, 'Adoptions') },
    { name: 'Adoption value & election by state', desc: 'Sponsorship value (₦) and election-type spread', rows: `${a.adoptionsValueByState.length + a.adoptionsByElection.length} series`,
      csv: () => rowsToCsv([
        ...a.adoptionsValueByState.map(s => ({ Dimension: 'Value by state', Label: s.label, Value: s.value })),
        ...a.adoptionsByElection.map(s => ({ Dimension: 'Election type', Label: s.label, Value: s.value })),
        ...a.adoptionsByMethod.map(s => ({ Dimension: 'Method (value)', Label: s.label, Value: s.value })),
      ]) },
    { name: 'Mobilisation targets', desc: 'Reporting states with no adoptions yet', rows: `${mobilisationTargets.length} states`,
      csv: () => rowsToCsv(mobilisationTargets.map(s => ({ State: s, Adoptions: 0 }))) },
    { name: 'Pre/Post-election performance', desc: 'Readiness vs field-reporting scorecard', rows: `${a.prePerformance.length + a.postPerformance.length} metrics`,
      csv: () => rowsToCsv([
        ...a.prePerformance.map(m => ({ Phase: 'Pre-election', Metric: m.label, Value: m.value })),
        ...a.postPerformance.map(m => ({ Phase: 'Post-election', Metric: m.label, Value: m.value })),
        { Phase: 'Pre-election', Metric: 'Voter-education funding (₦)', Value: a.eduFunds },
      ]) },
    { name: 'Elections by lifecycle', desc: 'Upcoming, active/collation & concluded', rows: `${a.electionsByPhase.length} phases`,
      csv: () => seriesToCsv(a.electionsByPhase, 'Elections') },
    { name: 'Payment gateways', desc: 'Volume processed & success rate', rows: `${PAYMENT_GATEWAYS.length} gateways`,
      csv: () => rowsToCsv(PAYMENT_GATEWAYS.map(g => ({ Name: g.name, Kind: g.kind, Scope: g.scope, Status: g.status, FeePercent: g.feePercent, TotalProcessed: g.totalProcessed, SuccessRate: g.successRate }))) },
  ];

  const run = (slug: string, name: string, content: string) => { downloadCsv(slug, content); log('data_export:run', `${name} (CSV)`); };

  const fullJson = () => ({
    generatedFor: 'NGelectionpolls — Analytics & Data',
    users: { total: PLATFORM_USERS.length, byType: a.usersByType, localeSplit: a.usersLocaleSplit, byState: a.usersByState, byCountry: a.usersByCountry },
    reports: { total: incidents.length, incidents, volumeTrend: a.reportsTrend, byState: a.reportsByState, byReporter: a.reportsByRole, byCategory: a.reportsByCategory, bySeverity: a.reportsBySeverity, byElection: a.reportsByElection, byStatus: a.reportsByStatus },
    donations: { total: a.donationsTotal, localeSplit: a.donationsLocaleSplit, byState: a.donationsByState, byCountry: a.donationsByCountry, byMethod: a.donationsByMethod, byPurpose: a.donationsByPurpose },
    adoptions: { total: a.adoptionsTotal, byState: a.adoptionsByState, valueByState: a.adoptionsValueByState, byMethod: a.adoptionsByMethod, byElection: a.adoptionsByElection, byStatus: a.adoptionsByStatus, mobilisationTargets },
    payment: { txnsByMethod: a.methodTxns, valueByMethod: a.methodValue },
    performance: { electionsByPhase: a.electionsByPhase, preElection: a.prePerformance, postElection: a.postPerformance, voterEducationFunds: a.eduFunds },
  });

  const summaryText = () => [
    'NGelectionpolls — Analytics & Data summary',
    '==========================================',
    '',
    `Platform users (sample): ${PLATFORM_USERS.length}  (local ${a.localUsers.length}, diaspora ${a.diasporaUsers.length})`,
    `Eyewitness reports: ${incidents.length} across ${a.reportsByState.length} states`,
    `Donations raised: ${naira(a.donationsTotal)} across ${DONATIONS.length} transactions`,
    `Adoption value: ${naira(a.adoptionsTotal)} across ${ADOPTIONS.length} sponsorships`,
    '',
    `Top reporting state: ${a.reportsByState[0]?.label ?? '—'} (${a.reportsByState[0]?.value ?? 0} reports)`,
    `Most-used payment method (value): ${a.methodValue[0]?.label ?? '—'} (${a.methodValue[0] ? naira(a.methodValue[0].value) : '—'})`,
    `Top donating state: ${a.donationsByState[0]?.label ?? '—'} (${a.donationsByState[0] ? naira(a.donationsByState[0].value) : '—'})`,
    `States needing mobilisation: ${mobilisationTargets.length ? mobilisationTargets.join(', ') : 'none'}`,
    '',
    'Pre- vs post-election performance',
    '---------------------------------',
    `Elections: ${a.electionsByPhase.map(p => `${p.label} ${p.value}`).join(', ')}`,
    ...a.prePerformance.map(m => `  Pre  · ${m.label}: ${m.value}`),
    `  Pre  · Voter-education funding: ${naira(a.eduFunds)}`,
    ...a.postPerformance.map(m => `  Post · ${m.label}: ${m.value}`),
    `  Post · Verification rate: ${Math.round((a.postPerformance[1].value / Math.max(1, a.postPerformance[0].value)) * 100)}%`,
  ].join('\n');

  return (
    <>
      <DemoNote>Generate and download real files from any dataset on this page. Each download is a genuine CSV/JSON/TXT file built in your browser and recorded in the audit trail below.</DemoNote>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
        {reports.map(r => (
          <button key={r.name} onClick={() => run(r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), r.name, r.csv())}
            className="flex items-center gap-3 p-3.5 rounded-xl border border-default hover:bg-dim transition-all text-left">
            <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0"><FileSpreadsheet size={16} className="text-accent" /></div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-primary truncate">{r.name}</p>
              <p className="text-[11px] text-muted truncate">{r.desc}</p>
            </div>
            <span className="text-[10px] font-data text-muted shrink-0">{r.rows}</span>
            <Download size={15} className="text-muted shrink-0" />
          </button>
        ))}
      </div>

      <SectionCard title="Combined reports" subtitle="One file covering everything on this page">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button onClick={() => { downloadJson('ngpolls-analytics-full', fullJson()); log('data_export:run', 'Full analytics (JSON)'); }}
            className="flex items-center gap-3 p-3.5 rounded-xl border border-default hover:bg-dim transition-all text-left">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center shrink-0"><FileJson size={16} className="text-blue-500" /></div>
            <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-primary">Full analytics export</p><p className="text-[11px] text-muted">All distributions · JSON</p></div>
            <Download size={15} className="text-muted shrink-0" />
          </button>
          <button onClick={() => { downloadText('ngpolls-analytics-summary', summaryText()); log('data_export:run', 'Analytics summary (TXT)'); }}
            className="flex items-center gap-3 p-3.5 rounded-xl border border-default hover:bg-dim transition-all text-left">
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center shrink-0"><FileText size={16} className="text-violet-500" /></div>
            <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-primary">Management summary</p><p className="text-[11px] text-muted">Headline figures · TXT</p></div>
            <Download size={15} className="text-muted shrink-0" />
          </button>
        </div>
      </SectionCard>
    </>
  );
}
