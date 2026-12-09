'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin, BarChart3, Eye, AlertTriangle, CheckCircle2, Clock,
  Megaphone, LifeBuoy, ArrowUpRight, Activity,
} from 'lucide-react';
import { PageHeader, StatGrid, SectionCard, Pill, type Stat } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { puStatus } from '@/views/super-admin/ResultsView';
import { ASSIGNED_PUS, ASSIGNED_PU_CODES, CURRENT_ADMINISTRATOR } from '@/data/administratorAssignments';

const QUICK = [
  { icon: BarChart3, label: 'Review Results',   to: '/administrator/results',  color: 'bg-blue-500' },
  { icon: Eye,       label: 'Review Reports',   to: '/administrator/reports',  color: 'bg-violet-500' },
  { icon: Megaphone, label: 'Open Messages',    to: '/administrator/messages', color: 'bg-accent' },
  { icon: LifeBuoy,  label: 'Support Center',   to: '/administrator/support',  color: 'bg-amber-500' },
];

export default function AdministratorDashboardView() {
  const router = useRouter();
  const { puResults } = useSuperAdmin();
  const [incidentReports, setIncidentReports] = useState<Array<{ status: 'pending' | 'approved' | 'rejected' }>>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch('/api/trusted-results/incidents', { credentials: 'include' });
        const body = await response.json().catch(() => ({}));
        if (!response.ok || !Array.isArray(body.incidents)) return;
        if (!cancelled) setIncidentReports(body.incidents);
      } catch {
        // Keep the last successful live count during a transient refresh failure.
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 12_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const myResults = puResults.filter(p => ASSIGNED_PU_CODES.has(p.puCode));

  const pendingResults = myResults.filter(p => puStatus(p) === 'pending').length;
  const verifiedResults = myResults.filter(p => puStatus(p) !== 'pending').length;
  const discrepancies = myResults.filter(p => p.discrepancy && puStatus(p) !== 'published').length;
  const pendingReports = incidentReports.filter(r => r.status === 'pending').length;
  const totalSubmissions = myResults.reduce((a, p) => a + p.submissions.length, 0);

  const stats: Stat[] = [
    { icon: MapPin,      label: 'Assigned Polling Units', value: `${ASSIGNED_PUS.length}`, sub: `${new Set(ASSIGNED_PUS.map(p => p.state)).size} states covered`, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: BarChart3,   label: 'Results Pending Review', value: `${pendingResults}`, sub: `${totalSubmissions} eyewitness submissions in`, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: AlertTriangle,label: 'Discrepancies Flagged', value: `${discrepancies}`, sub: 'Mismatch vs official IReV EC8A', color: 'text-red-500', bg: 'bg-red-500/10' },
    { icon: Eye,         label: 'Reports Awaiting Review', value: `${pendingReports}`, sub: `${incidentReports.length} live reports total`, color: 'text-violet-500', bg: 'bg-violet-500/10' },
  ];

  const latest = [...myResults]
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    .slice(0, 6);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1400px] mx-auto pb-safe">
      <PageHeader
        title="Administrator Dashboard"
        subtitle={`Result & report review desk — ${CURRENT_ADMINISTRATOR.name} · ${CURRENT_ADMINISTRATOR.roleId}`}
        actions={
          <div className="hidden sm:flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1.5 min-h-[40px]">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-bold text-green-600 dark:text-green-400">Election Active</span>
          </div>
        }
      />

      {/* Action-required alerts */}
      {(pendingResults + pendingReports + discrepancies > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <AlertTile icon={BarChart3} tone="blue" count={pendingResults} label="polling-unit results waiting for your review" to="/administrator/results" cta="Review results" />
          <AlertTile icon={AlertTriangle} tone="red" count={discrepancies} label="discrepancies against official IReV EC8A forms" to="/administrator/results" cta="Investigate" />
          <AlertTile icon={Eye} tone="violet" count={pendingReports} label="eyewitness reports pending moderation" to="/administrator/reports" cta="Review reports" />
        </div>
      )}

      <StatGrid stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left column */}
        <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5">
          {/* Latest updates from assigned PUs */}
          <SectionCard title="Latest Result Updates" subtitle="Most recent activity across your assigned polling units" noPad
            actions={
              <button onClick={() => router.push('/administrator/results')}
                className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 min-h-[40px] px-2">
                Open Results <ArrowUpRight size={12} />
              </button>
            }>
            <ul className="divide-y divide-dim">
              {latest.map(p => {
                const done = puStatus(p) !== 'pending';
                return (
                  <li key={p.id}>
                    <button onClick={() => router.push('/administrator/results')}
                      className="flex items-start gap-3 w-full px-4 sm:px-5 py-3 text-left hover:bg-dim transition-colors">
                      <div className={`w-10 h-10 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5
                        ${p.discrepancy ? 'bg-red-500/10' : done ? 'bg-green-500/10' : 'bg-blue-500/10'}`}>
                        {p.discrepancy
                          ? <AlertTriangle size={15} className="text-red-500" />
                          : done
                            ? <CheckCircle2 size={15} className="text-green-500" />
                            : <Clock size={15} className="text-blue-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-primary leading-snug truncate">
                          {p.puCode} · {p.puName}
                        </p>
                        <p className="text-xs text-muted mt-0.5 truncate">
                          {p.state} › {p.lga} › {p.ward} · {p.submissions.length} submission{p.submissions.length === 1 ? '' : 's'} · {p.lastUpdated}
                        </p>
                      </div>
                      <Pill cls={p.discrepancy
                        ? 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25'
                        : done
                          ? 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25'
                          : 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25'}>
                        {p.discrepancy ? 'Discrepancy' : done ? 'Verified' : 'Pending'}
                      </Pill>
                    </button>
                  </li>
                );
              })}
            </ul>
          </SectionCard>

          {/* Review progress */}
          <SectionCard title="Review Progress" subtitle="Verification status across your assigned polling units"
            actions={<div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 dark:text-green-400 min-h-[40px]"><Activity size={12} className="animate-pulse" />Live</div>}>
            <div className="space-y-4">
              {[
                { label: 'Results verified', done: verifiedResults, total: myResults.length, color: 'bg-green-500' },
                { label: 'Results pending', done: pendingResults, total: myResults.length, color: 'bg-blue-500' },
                { label: 'Reports resolved', done: incidentReports.length - pendingReports, total: incidentReports.length, color: 'bg-violet-500' },
              ].map(({ label, done, total, color }) => (
                <div key={label}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-muted">{label}</span>
                    <span className="font-data font-bold text-primary">{done} / {total}</span>
                  </div>
                  <div className="h-2 rounded-full bg-dim overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: total ? `${(done / total) * 100}%` : '0%' }} />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4 sm:gap-5">
          <SectionCard title="Quick Actions">
            <div className="grid grid-cols-2 gap-2.5">
              {QUICK.map(({ icon: Icon, label, to, color }) => (
                <button key={label} onClick={() => router.push(to)}
                  className="flex flex-col items-start gap-2.5 p-3.5 rounded-xl border border-default hover:bg-dim transition-all hover:-translate-y-0.5 text-left min-h-[40px]">
                  <div className={`w-10 h-10 sm:w-8 sm:h-8 rounded-xl ${color} flex items-center justify-center shadow-sm`}>
                    <Icon size={18} className="text-white" />
                  </div>
                  <span className="text-xs font-semibold text-primary leading-tight">{label}</span>
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Your Assigned Units" subtitle="Grouped by state" noPad
            actions={
              <button onClick={() => router.push('/administrator/settings')}
                className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 min-h-[40px] px-2">
                View all <ArrowUpRight size={12} />
              </button>
            }>
            <ul className="divide-y divide-dim">
              {Object.entries(
                ASSIGNED_PUS.reduce<Record<string, number>>((acc, p) => {
                  acc[p.state] = (acc[p.state] ?? 0) + 1;
                  return acc;
                }, {})
              ).map(([state, count]) => (
                <li key={state} className="flex items-center justify-between px-4 sm:px-5 py-3">
                  <span className="flex items-center gap-2 text-sm text-primary"><MapPin size={14} className="text-accent" />{state}</span>
                  <span className="font-data text-sm font-bold text-primary">{count} PU{count === 1 ? '' : 's'}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function AlertTile({ icon: Icon, tone, count, label, to, cta }: {
  icon: React.ElementType; tone: 'blue' | 'red' | 'violet'; count: number; label: string; to: string; cta: string;
}) {
  const router = useRouter();
  const toneCls = tone === 'blue' ? 'text-blue-500 bg-blue-500/10' : tone === 'red' ? 'text-red-500 bg-red-500/10' : 'text-violet-500 bg-violet-500/10';
  if (count === 0) return null;
  return (
    <button onClick={() => router.push(to)}
      className="card card-hover p-4 flex items-start gap-3 text-left">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${toneCls}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="font-display text-lg font-bold text-primary leading-none">{count}</p>
        <p className="text-xs text-muted mt-1 leading-snug">{label}</p>
        <p className="text-xs font-semibold text-accent mt-1.5">{cta} →</p>
      </div>
    </button>
  );
}
