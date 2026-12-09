'use client';

import { useState } from 'react';
import {
  UploadCloud, Database, Download, Hourglass, CircleCheck,
  BarChart3, ListChecks, Info, TrendingUp, ChevronRight,
  FileWarning, FileX2, AlertTriangle, Scale, ShieldAlert,
} from 'lucide-react';
import { fmtN, KpiCard, ChartCard, ColumnChart, ProgressRow } from './charts';
import { EKITI_META } from '../../data/ekitiResults';
import type { QualityFlagKey, EkFlaggedPU, EkPendingPU } from '../../data/ekitiResults';
import { useEkitiLive } from './EkitiLiveProvider';
import FlaggedPUModal from './FlaggedPUModal';
import PendingPUModal from './PendingPUModal';

export default function UploadMonitoringSection({ onNavigateToPU, onNavigateToPendingPU }: {
  onNavigateToPU?: (pu: EkFlaggedPU) => boolean;
  onNavigateToPendingPU?: (pu: EkPendingPU) => boolean;
}) {
  const { uploads: u, uploadsStatus } = useEkitiLive();
  const isError = uploadsStatus === 'error';
  const [openFlag, setOpenFlag] = useState<QualityFlagKey | null>(null);
  const [openPending, setOpenPending] = useState(false);
  const pendingClickable = u.pendingPUs.length > 0;

  const wardsTotal = u.lgas.reduce((s, l) => s + l.wards, 0);
  const pendingRegistered = u.pendingPUs.reduce((s, p) => s + p.registered, 0);
  const peak = u.byHour.reduce((m, h) => Math.max(m, h.count), 0);
  const hours = u.byHour.map(h => ({ label: h.hour, value: h.count, highlight: h.count === peak }));

  const q = u.quality;
  const pct = (n: number) => (q.sampled > 0 ? `${((n / q.sampled) * 100).toFixed(1)}% of sheets read` : '—');
  const flags: { key: QualityFlagKey; icon: typeof FileWarning; label: string; value: string; sub: string; tint: string }[] = [
    { key: 'unreadable', icon: FileWarning, label: 'Unreadable Sheets', value: fmtN(q.unreadable), sub: pct(q.unreadable), tint: '#f59e0b' },
    { key: 'incorrect', icon: FileX2, label: 'Incorrect Uploads', value: fmtN(q.incorrect), sub: 'Missing stamp or signature', tint: '#ef4444' },
    { key: 'overVoting', icon: AlertTriangle, label: 'Over-voting Flags', value: fmtN(q.overVoting), sub: 'Ballots used exceed accreditation', tint: '#ec4899' },
    { key: 'reconciliation', icon: Scale, label: 'Reconciliation Errors', value: fmtN(q.reconciliation), sub: 'Ballot accounting mismatch', tint: '#8b5cf6' },
  ];

  const kpis = [
    { icon: Database, label: 'Total PUs Expected', value: fmtN(u.expected), sub: `${wardsTotal} wards · ${u.lgas.length} LGAs`, tint: '#3b82f6' },
    { icon: Download, label: 'Results Downloaded', value: fmtN(u.downloaded), sub: `${u.progressPct}% of total`, tint: '#16a34a' },
    { icon: Hourglass, label: 'Pending Download', value: fmtN(u.pending), sub: pendingRegistered > 0 ? `${fmtN(pendingRegistered)} registered voters affected` : `${(100 - u.progressPct).toFixed(1)}% not yet downloaded`, tint: '#f59e0b' },
    { icon: CircleCheck, label: 'Download Progress', value: `${u.progressPct}%`, sub: `Avg ${fmtN(u.avgRate)}/hr · Peak ${fmtN(u.peakRate)}/hr`, tint: '#8b5cf6', progress: u.progressPct },
  ];

  return (
    <div className="space-y-5">
      {/* header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-black text-primary flex items-center gap-2">
            <UploadCloud size={20} className="text-accent" /> Election Result Via INEC IReV
          </h2>
          <p className="text-sm text-muted mt-1">Result-sheet upload &amp; verification analytics for Ekiti State.</p>
        </div>
        {isError ? (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25 self-start sm:self-auto shrink-0">
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
            Cached snapshot
          </span>
        ) : (
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25 self-start sm:self-auto shrink-0">
            <CircleCheck size={12} />
            Collation complete · INEC IReV
          </span>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map(k => k.label === 'Pending Download' && pendingClickable ? (
          <button key={k.label} type="button" onClick={() => setOpenPending(true)}
            className="group relative text-left rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-transform hover:-translate-y-0.5"
            aria-label="View polling units pending download">
            <KpiCard {...k} />
            <span className="absolute top-3 right-3 flex items-center gap-0.5 text-[10px] font-bold text-muted group-hover:text-primary transition-colors">
              View <ChevronRight size={11} />
            </span>
          </button>
        ) : <KpiCard key={k.label} {...k} />)}
      </div>

      <PendingPUModal open={openPending} pus={u.pendingPUs}
        onClose={() => setOpenPending(false)} onNavigateToPU={onNavigateToPendingPU} />

      {/* result-sheet quality flags */}
      <ChartCard icon={ShieldAlert} title="Result-Sheet Quality Flags"
        subtitle={`Anomalies detected across ${fmtN(q.sampled)} verified result sheets · tap a flag to see affected polling units`}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {flags.map(({ key, ...f }) => (
            <button key={f.label} type="button" onClick={() => setOpenFlag(key)}
              className="group relative text-left rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-transform hover:-translate-y-0.5"
              aria-label={`View polling units flagged for ${f.label}`}>
              <KpiCard {...f} />
              <span className="absolute top-3 right-3 flex items-center gap-0.5 text-[10px] font-bold text-muted group-hover:text-primary transition-colors">
                View <ChevronRight size={11} />
              </span>
            </button>
          ))}
        </div>
      </ChartCard>

      <FlaggedPUModal flag={openFlag} pus={openFlag ? q.flagged[openFlag] : []}
        onClose={() => setOpenFlag(null)} onNavigateToPU={onNavigateToPU} />

      {/* hourly rate + completion by LGA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard icon={BarChart3} title="Download Rate Per Hour" subtitle="Result sheets received per processing hour"
          action={<span className="flex items-center gap-1.5 text-[11px] font-bold text-accent"><TrendingUp size={12} /> {fmtN(u.peakRate)}/hr peak</span>}>
          <ColumnChart data={hours} />
        </ChartCard>

        <ChartCard icon={ListChecks} title="Upload Completion by LGA" subtitle="Sheets downloaded vs polling units">
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 -mr-1">
            {u.lgas.map(l => (
              <ProgressRow key={l.id} label={l.name} done={l.downloaded} total={l.expected} color={EKITI_META.accentColor} />
            ))}
          </div>
        </ChartCard>
      </div>

      {/* per-LGA detail table */}
      <ChartCard icon={Database} title="Per-LGA Upload Ledger" subtitle="Expected, downloaded &amp; pending by LGA">
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="text-[10px] font-bold uppercase tracking-widest text-muted border-b border-dim">
                <th className="py-2.5 pr-3">LGA</th>
                <th className="py-2.5 px-2 text-center">Wards</th>
                <th className="py-2.5 px-2 text-right">Expected</th>
                <th className="py-2.5 px-2 text-right">Downloaded</th>
                <th className="py-2.5 px-2 text-right">Pending</th>
                <th className="py-2.5 pl-3 text-right">Completion</th>
              </tr>
            </thead>
            <tbody>
              {u.lgas.map(l => (
                <tr key={l.id} className="border-b border-dim/70 hover:bg-glow transition-colors">
                  <td className="py-2.5 pr-3 text-xs font-semibold text-primary">{l.name}</td>
                  <td className="py-2.5 px-2 text-center text-xs text-muted font-data">{l.wards}</td>
                  <td className="py-2.5 px-2 text-right text-xs text-secondary font-data">{fmtN(l.expected)}</td>
                  <td className="py-2.5 px-2 text-right text-xs font-bold text-primary font-data">{fmtN(l.downloaded)}</td>
                  <td className="py-2.5 px-2 text-right text-xs font-data" style={{ color: l.pending > 0 ? '#f59e0b' : 'var(--text-muted)' }}>{l.pending > 0 ? fmtN(l.pending) : '—'}</td>
                  <td className="py-2.5 pl-3">
                    <div className="flex items-center justify-end gap-2">
                      <div className="h-1.5 w-16 rounded-full bg-dim overflow-hidden hidden sm:block">
                        <div className="h-full rounded-full" style={{ width: `${l.pct}%`, background: EKITI_META.accentColor }} />
                      </div>
                      <span className="text-xs font-bold font-data" style={{ color: l.pct >= 100 ? EKITI_META.accentColor : 'var(--text-primary)' }}>{l.pct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="text-xs font-bold text-primary">
                <td className="py-2.5 pr-3">Ekiti State</td>
                <td className="py-2.5 px-2 text-center font-data">{wardsTotal}</td>
                <td className="py-2.5 px-2 text-right font-data">{fmtN(u.expected)}</td>
                <td className="py-2.5 px-2 text-right font-data">{fmtN(u.downloaded)}</td>
                <td className="py-2.5 px-2 text-right font-data text-amber-600 dark:text-amber-400">{fmtN(u.pending)}</td>
                <td className="py-2.5 pl-3 text-right font-data text-accent">{u.progressPct}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ChartCard>

      {/* ward note */}
      <div className="rounded-2xl border border-dim bg-card p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-glow">
          <Info size={17} className="text-accent" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-0.5">Upload completion by ward</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
            Ward-level upload is tracked through the polling-unit delimiter system. Each of the{' '}
            <span className="font-bold text-primary">{wardsTotal} wards</span> across Ekiti State is associated with a set of polling-unit codes.
            A ward is complete once all its assigned polling units have a result sheet uploaded to IReV. The current dataset holds{' '}
            <span className="font-bold text-primary">{fmtN(u.downloaded)} result sheets</span> downloaded from the INEC IReV out of an expected{' '}
            <span className="font-bold text-primary">{fmtN(u.expected)}</span> ({u.progressPct}% upload completion).
          </p>
        </div>
      </div>
    </div>
  );
}
