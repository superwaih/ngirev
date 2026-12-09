'use client';

import { useRouter } from 'next/navigation';
import {
  Users, Eye, BadgeCheck, Wallet, BarChart3, ShieldCheck, KeyRound,
  HandCoins, LifeBuoy, Activity, ArrowUpRight, AlertTriangle, FileCheck2, Flag,
} from 'lucide-react';
import { PageHeader, StatGrid, SectionCard, Pill, type Stat } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import {
  DASHBOARD_STATS as D, STATE_ACTIVITY, naira,
} from '@/data/superAdminMock';
import { ROLES, ACCESS_META } from '@/data/superAdminRbac';

const QUICK = [
  { icon: Eye,        label: 'Review Reports',     to: '/super-admin/reports',             color: 'bg-violet-500' },
  { icon: BarChart3,  label: 'Publish Results',    to: '/super-admin/results',             color: 'bg-blue-500' },
  { icon: Wallet,     label: 'Approve Payouts',    to: '/super-admin/payouts',             color: 'bg-accent' },
  { icon: KeyRound,   label: 'Access Requests',    to: '/super-admin/permission-requests', color: 'bg-amber-500' },
  { icon: BadgeCheck, label: 'Verify KYC',         to: '/super-admin/kyc',                 color: 'bg-emerald-500' },
  { icon: ShieldCheck,label: 'Manage Roles',       to: '/super-admin/roles',               color: 'bg-rose-500' },
];

export default function DashboardView() {
  const router = useRouter();
  const { audit, payouts, requests, results } = useSuperAdmin();

  const pendingPayouts = payouts.filter(p => p.status === 'requested').length;
  const pendingRequests = requests.filter(r => r.status === 'pending').length;
  const pendingPublish = results.filter(r => r.status === 'pending-publish').length;

  const stats: Stat[] = [
    { icon: Users,      label: 'Total Users',      value: D.totalUsers.toLocaleString(), sub: `${D.activeEyewitnesses.toLocaleString()} active eyewitnesses`, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Eye,        label: 'Reports Today',    value: D.reportsToday.toLocaleString(), sub: `${D.pendingReports} awaiting review`, color: 'text-violet-500', bg: 'bg-violet-500/10' },
    { icon: HandCoins,  label: 'Donations Today',  value: naira(D.donationsToday), sub: 'Across all channels', color: 'text-accent', bg: 'bg-accent/10' },
    { icon: ShieldCheck,label: 'Admin Roles',      value: D.adminCount, sub: `${ROLES.length} role types defined`, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  ];

  const maxTrend = Math.max(...STATE_ACTIVITY.map(s => s.reports));

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1400px] mx-auto pb-safe">
      <PageHeader
        title="Super Admin Dashboard"
        subtitle="Platform governance, integrity & oversight — Feb 15 election cycle"
        actions={
          <div className="hidden sm:flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1.5 min-h-[40px]">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-bold text-green-600 dark:text-green-400">Election Active</span>
          </div>
        }
      />

      {/* Action-required alerts */}
      {(pendingPayouts + pendingRequests + pendingPublish > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <AlertTile icon={Wallet} tone="accent" count={pendingPayouts} label="payouts awaiting your second key" to="/super-admin/payouts" cta="Review payouts" />
          <AlertTile icon={KeyRound} tone="amber" count={pendingRequests} label="permission requests to decide" to="/super-admin/permission-requests" cta="Review access" />
          <AlertTile icon={BarChart3} tone="blue" count={pendingPublish} label="result batches pending publish" to="/super-admin/results" cta="Review results" />
        </div>
      )}

      <StatGrid stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left column */}
        <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5">
          {/* Reports trend */}
          <SectionCard title="Reports Volume by State" subtitle="Live submissions received per state"
            actions={<div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 dark:text-green-400 min-h-[40px]"><Activity size={12} className="animate-pulse" />Live</div>}>
            <div className="flex items-end justify-between gap-1 sm:gap-3 h-44 overflow-x-auto scrollbar-hide pb-2">
              {STATE_ACTIVITY.map(s => (
                <div key={s.state} className="flex-1 flex flex-col items-center gap-2 h-full justify-end min-w-[30px] sm:min-w-0">
                  <span className="text-[10px] font-bold text-muted font-data">{s.reports.toLocaleString()}</span>
                  <div className="w-full rounded-t-lg bg-accent/80 hover:bg-accent transition-all"
                    style={{ height: `${(s.reports / maxTrend) * 100}%` }} />
                  <span className="text-[9px] sm:text-[10px] font-semibold text-muted truncate w-full text-center"><span className="sm:hidden">{s.state.slice(0,3).toUpperCase()}</span><span className="hidden sm:inline">{s.state}</span></span>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Audit log */}
          <SectionCard title="Audit Log" subtitle="Immutable record of privileged actions" noPad
            actions={<button onClick={() => router.push('/super-admin/analytics')} className="text-xs font-semibold text-accent hover:underline flex items-center gap-1 min-h-[40px] px-2">Open <ArrowUpRight size={12} /></button>}>
            <ul className="divide-y divide-dim">
              {audit.slice(0, 6).map(e => (
                <li key={e.id} className="flex items-start gap-3 px-4 sm:px-5 py-3">
                  <div className={`w-10 h-10 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${e.flagged ? 'bg-red-500/10' : 'bg-accent/10'}`}>
                    {e.flagged ? <AlertTriangle size={14} className="text-red-500" /> : <FileCheck2 size={14} className="text-accent" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-primary leading-snug">
                      <span className="font-semibold">{e.actor}</span>{' '}
                      <span className="font-data text-xs text-accent">{e.action}</span>
                    </p>
                    <p className="text-xs text-muted mt-0.5 truncate">{e.target} · {e.time}</p>
                  </div>
                  {e.flagged && <Pill cls="bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25 hidden sm:inline-flex">Flagged</Pill>}
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-4 sm:gap-5">
          {/* Quick actions */}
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

          {/* System health */}
          <SectionCard title="Integrity Snapshot">
            <div className="space-y-3 text-sm">
              {[
                { icon: BadgeCheck, k: 'KYC pending', v: `${D.kycPending}`, c: 'text-amber-500' },
                { icon: LifeBuoy, k: 'Open tickets', v: `${D.openTickets}`, c: 'text-blue-500' },
                { icon: Flag, k: 'Two-key pending', v: `${D.twoKeyPending}`, c: 'text-violet-500' },
                { icon: ShieldCheck, k: 'Verified domains', v: `${Object.keys(ACCESS_META).length - 1}`, c: 'text-accent' },
              ].map(({ icon: Icon, k, v, c }) => (
                <div key={k} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted"><Icon size={15} className={c} />{k}</span>
                  <span className="font-data font-bold text-primary">{v}</span>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function AlertTile({ icon: Icon, tone, count, label, to, cta }: {
  icon: React.ElementType; tone: 'accent' | 'amber' | 'blue'; count: number; label: string; to: string; cta: string;
}) {
  const router = useRouter();
  const toneCls = tone === 'accent' ? 'text-accent bg-accent/10' : tone === 'amber' ? 'text-amber-500 bg-amber-500/10' : 'text-blue-500 bg-blue-500/10';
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
