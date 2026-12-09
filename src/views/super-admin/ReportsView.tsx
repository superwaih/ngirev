'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Check, ChevronDown, CircleAlert, Clock, Crosshair,
  Eye, FileText, Filter, Image as ImageIcon, MapPin, RefreshCw, Send,
  ShieldCheck, UserRound, X,
} from 'lucide-react';
import {
  Avatar, EmptyState, Modal, PageHeader, SectionCard, StatGrid, type Stat,
} from '@/components/super-admin/ui';

type IncidentStatus = 'pending' | 'approved' | 'rejected';
type Severity = 'low' | 'medium' | 'high';
type Evidence = {
  id: string;
  url: string;
  capturedAt: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
};
type ReviewHistoryItem = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  fromStatus: IncidentStatus;
  toStatus: IncidentStatus;
  reason: string | null;
  createdAt: string;
};
type Incident = {
  id: string;
  category: string;
  severity: Severity;
  title: string;
  description: string;
  status: IncidentStatus;
  election: { id: string; name: string; type: string };
  pollingUnit: { id: string; code: string; name: string; ward: string; lga: string; state: string };
  reporter: { id: string; displayName: string };
  capturedAt: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  evidence: Evidence[];
  reviewReason: string | null;
  reviewHistory: ReviewHistoryItem[];
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const ALL = 'all';
const POLL_MS = 12_000;
const TABS: { key: 'all' | IncidentStatus; label: string }[] = [
  { key: 'all', label: 'All reports' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];
const STATUS_META: Record<IncidentStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-400' },
  approved: { label: 'Approved', cls: 'bg-green-500/12 text-green-700 dark:text-green-400' },
  rejected: { label: 'Rejected', cls: 'bg-red-500/12 text-red-700 dark:text-red-400' },
};
const SEVERITY_META: Record<Severity, { label: string; cls: string }> = {
  low: { label: 'Low', cls: 'text-green-600 dark:text-green-400' },
  medium: { label: 'Medium', cls: 'text-amber-600 dark:text-amber-400' },
  high: { label: 'High', cls: 'text-red-600 dark:text-red-400' },
};

export default function ReportsView() {
  const [reports, setReports] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'all' | IncidentStatus>('pending');
  const [stateF, setStateF] = useState(ALL);
  const [lgaF, setLgaF] = useState(ALL);
  const [wardF, setWardF] = useState(ALL);
  const [puF, setPuF] = useState(ALL);
  const [electionF, setElectionF] = useState(ALL);
  const [categoryF, setCategoryF] = useState(ALL);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const response = await fetch('/api/trusted-results/incidents', { credentials: 'include' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Failed to load incident reports');
      if (!Array.isArray(body.incidents)) throw new Error('Invalid incident response');
      setReports(body.incidents);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Failed to load incident reports');
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const selected = reports.find(report => report.id === openId) ?? null;
  const states = useMemo(() => uniq(reports.map(r => r.pollingUnit.state)), [reports]);
  const lgas = useMemo(() => uniq(reports.filter(r => stateF === ALL || r.pollingUnit.state === stateF).map(r => r.pollingUnit.lga)), [reports, stateF]);
  const wards = useMemo(() => uniq(reports.filter(r => (stateF === ALL || r.pollingUnit.state === stateF) && (lgaF === ALL || r.pollingUnit.lga === lgaF)).map(r => r.pollingUnit.ward)), [reports, stateF, lgaF]);
  const pus = useMemo(() => uniq(reports.filter(r => (stateF === ALL || r.pollingUnit.state === stateF) && (lgaF === ALL || r.pollingUnit.lga === lgaF) && (wardF === ALL || r.pollingUnit.ward === wardF)).map(r => r.pollingUnit.code)), [reports, stateF, lgaF, wardF]);
  const elections = useMemo(() => uniq(reports.map(r => r.election.name)), [reports]);
  const categories = useMemo(() => uniq(reports.map(r => r.category)), [reports]);
  const shown = reports.filter(r =>
    (tab === ALL || r.status === tab) &&
    (stateF === ALL || r.pollingUnit.state === stateF) &&
    (lgaF === ALL || r.pollingUnit.lga === lgaF) &&
    (wardF === ALL || r.pollingUnit.ward === wardF) &&
    (puF === ALL || r.pollingUnit.code === puF) &&
    (electionF === ALL || r.election.name === electionF) &&
    (categoryF === ALL || r.category === categoryF)
  );
  const stats: Stat[] = [
    { icon: Clock, label: 'Awaiting review', value: reports.filter(r => r.status === 'pending').length, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: Check, label: 'Approved', value: reports.filter(r => r.status === 'approved').length, color: 'text-green-600', bg: 'bg-green-500/10' },
    { icon: AlertTriangle, label: 'High severity', value: reports.filter(r => r.severity === 'high').length, color: 'text-red-500', bg: 'bg-red-500/10' },
    { icon: ImageIcon, label: 'Evidence items', value: reports.reduce((sum, r) => sum + r.evidence.length, 0), color: 'text-violet-500', bg: 'bg-violet-500/10' },
  ];
  const filtersActive = [stateF, lgaF, wardF, puF, electionF, categoryF].some(value => value !== ALL);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1320px] mx-auto">
      <PageHeader icon={Eye} title="Incident Review"
        subtitle="Review live, GPS-stamped election incident reports and their evidence." />
      <StatGrid stats={stats} />
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-dim overflow-x-auto">
          {TABS.map(item => <TabBtn key={item.key} active={tab === item.key} onClick={() => setTab(item.key)} label={item.label} count={item.key === ALL ? reports.length : reports.filter(r => r.status === item.key).length} />)}
        </div>
        <button onClick={() => void load()} disabled={loading} className="btn-secondary !py-2 inline-flex items-center gap-1.5">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <SectionCard className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-muted"><Filter size={13} /> Filter reports</div>
          {filtersActive && <button onClick={() => { setStateF(ALL); setLgaF(ALL); setWardF(ALL); setPuF(ALL); setElectionF(ALL); setCategoryF(ALL); }} className="text-xs font-semibold text-accent hover:underline">Clear all</button>}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-2.5">
          <Select label="State" value={stateF} onChange={v => { setStateF(v); setLgaF(ALL); setWardF(ALL); setPuF(ALL); }} options={states} allLabel="All states" />
          <Select label="LGA" value={lgaF} onChange={v => { setLgaF(v); setWardF(ALL); setPuF(ALL); }} options={lgas} allLabel="All LGAs" />
          <Select label="Ward" value={wardF} onChange={v => { setWardF(v); setPuF(ALL); }} options={wards} allLabel="All wards" />
          <Select label="Polling unit" value={puF} onChange={setPuF} options={pus} allLabel="All units" />
          <Select label="Election" value={electionF} onChange={setElectionF} options={elections} allLabel="All elections" />
          <Select label="Category" value={categoryF} onChange={setCategoryF} options={categories} allLabel="All categories" />
        </div>
      </SectionCard>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 p-4 mb-4 flex items-center justify-between gap-3">
          <span className="text-sm">{error}</span>
          <button onClick={() => void load()} className="font-semibold text-sm underline">Retry</button>
        </div>
      )}
      <p className="text-xs text-muted mb-3">Showing <strong className="text-primary">{shown.length}</strong> of {reports.length} reports</p>
      <SectionCard noPad>
        {loading && reports.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted">Loading incident reports…</div>
        ) : shown.length === 0 ? (
          <EmptyState icon={ShieldCheck} title={reports.length ? 'No matching reports' : 'No incident reports'} sub={reports.length ? 'No reports match the current tab and filters.' : 'New field reports will appear here automatically.'} />
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-default text-left"><Th>Report</Th><Th>Location</Th><Th>Election</Th><Th>Reporter</Th><Th>Evidence</Th><Th>Severity</Th><Th>Status</Th><Th /></tr></thead>
                <tbody className="divide-y divide-dim">{shown.map(r => <ReportRow key={r.id} report={r} open={() => setOpenId(r.id)} />)}</tbody>
              </table>
            </div>
            <div className="lg:hidden divide-y divide-dim">
              {shown.map(r => <ReportCard key={r.id} report={r} open={() => setOpenId(r.id)} />)}
            </div>
          </>
        )}
      </SectionCard>
      <EvidenceReview report={selected} onClose={() => setOpenId(null)} onChanged={async () => { await load(true); }} />
    </div>
  );
}

function ReportRow({ report: r, open }: { report: Incident; open: () => void }) {
  const status = STATUS_META[r.status];
  const severity = SEVERITY_META[r.severity];
  return (
    <tr onClick={open} className="hover:bg-dim/40 align-top cursor-pointer">
      <td className="px-4 py-3.5 max-w-[280px]"><Category value={r.category} /><p className="font-semibold text-primary mt-1.5">{r.title}</p><p className="text-[11px] text-muted line-clamp-1">{r.description}</p></td>
      <td className="px-4 py-3.5"><p className="font-medium text-primary">{r.pollingUnit.state}</p><p className="text-[11px] text-muted">{r.pollingUnit.lga} · {r.pollingUnit.ward}</p><p className="text-[11px] font-data text-muted">{r.pollingUnit.code} · {r.pollingUnit.name}</p></td>
      <td className="px-4 py-3.5 text-xs text-primary">{r.election.name}<p className="text-[10px] text-muted">{r.election.type}</p></td>
      <td className="px-4 py-3.5"><div className="flex items-center gap-2"><Avatar name={r.reporter.displayName} size={30} /><span className="text-xs font-semibold text-primary">{r.reporter.displayName}</span></div></td>
      <td className="px-4 py-3.5 text-xs text-violet-600"><ImageIcon size={12} className="inline mr-1" />{r.evidence.length} {r.evidence.length === 1 ? 'photo' : 'photos'}<p className="text-[10px] text-muted mt-1">{formatDate(r.createdAt)}</p></td>
      <td className={`px-4 py-3.5 text-xs font-bold ${severity.cls}`}><CircleAlert size={12} className="inline mr-1" />{severity.label}</td>
      <td className="px-4 py-3.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.cls}`}>{status.label}</span></td>
      <td className="px-4 py-3.5 text-right"><button className="btn-secondary !py-1.5 !px-3 text-xs">{r.status === 'pending' ? 'Review' : 'View'}</button></td>
    </tr>
  );
}

function ReportCard({ report: r, open }: { report: Incident; open: () => void }) {
  return (
    <button onClick={open} className="p-4 w-full text-left">
      <div className="flex justify-between gap-3"><div><Category value={r.category} /><p className="text-sm font-semibold text-primary mt-1.5">{r.title}</p></div><span className={`h-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_META[r.status].cls}`}>{STATUS_META[r.status].label}</span></div>
      <div className="flex justify-between mt-3 p-3 rounded-xl bg-dim/30 text-xs text-secondary"><span><MapPin size={12} className="inline mr-1" />{r.pollingUnit.state} · {r.pollingUnit.lga}</span><span><ImageIcon size={12} className="inline mr-1" />{r.evidence.length} photos</span></div>
    </button>
  );
}

function EvidenceReview({ report, onClose, onChanged }: { report: Incident | null; onClose: () => void; onChanged: () => Promise<void> }) {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setActive(0); setReason(''); setActionError('');
    setSeen(report?.evidence[0] ? new Set([report.evidence[0].id]) : new Set());
  }, [report?.id]);
  if (!report) return null;
  const current = report.evidence[active];
  const allReviewed = report.evidence.every(item => seen.has(item.id));
  const reviewHistory = [...report.reviewHistory].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  async function decide(status: IncidentStatus) {
    if (saving) return;
    if (status === 'rejected' && reason.trim().length < 3) {
      setActionError('Enter a rejection reason of at least 3 characters.');
      return;
    }
    setSaving(true); setActionError('');
    try {
      const response = await fetch(`/api/trusted-results/incidents/${report!.id}/review`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...(status === 'rejected' ? { rejectionReason: reason.trim() } : {}) }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Failed to review incident');
      await onChanged();
      onClose();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to review incident');
    } finally {
      setSaving(false);
    }
  }

  const footer = report.status === 'pending' ? (
    <div className="w-full">
      <label className="block mb-3"><span className="text-xs font-semibold text-primary">Rejection reason</span><textarea aria-label="Rejection reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} placeholder="Required when rejecting" className="input-field mt-1 min-h-16 resize-y" /></label>
      {actionError && <p role="alert" className="text-xs text-red-600 mb-2">{actionError}</p>}
      <div className="flex justify-between gap-3"><span className="text-[11px] text-muted">{allReviewed ? 'All evidence reviewed' : `Review all ${report.evidence.length} photos to decide`}</span><div className="flex gap-2"><button onClick={() => void decide('rejected')} disabled={!allReviewed || saving} className="rounded-lg px-3 py-2 border border-red-500/30 text-red-600 disabled:opacity-40"><X size={15} className="inline mr-1" />Reject</button><button onClick={() => void decide('approved')} disabled={!allReviewed || saving} className="rounded-lg px-3 py-2 bg-accent text-white disabled:opacity-40"><Send size={15} className="inline mr-1" />Approve</button></div></div>
    </div>
  ) : (
    <div className="w-full flex items-center justify-between gap-3"><div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_META[report.status].cls}`}>{STATUS_META[report.status].label}</span>{actionError && <p role="alert" className="text-xs text-red-600 mt-2">{actionError}</p>}</div><button onClick={() => void decide('pending')} disabled={saving} className="btn-secondary !py-2">Reopen for review</button></div>
  );

  return (
    <Modal open onClose={onClose} wide title={`Evidence Review — ${report.id}`} footer={footer}>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5">
        <div>
          <div className="rounded-xl border border-default overflow-hidden bg-dim/40">
            {current ? <><img src={current.url} alt={`Evidence for ${report.title}`} className="w-full max-h-[46vh] object-contain" /><div className="p-3 border-t border-default text-xs text-muted"><Clock size={11} className="inline mr-1" />Captured {formatDate(current.capturedAt)}<p className="mt-1"><Crosshair size={11} className="inline mr-1" />{coordinates(current.latitude, current.longitude)} · {accuracy(current.accuracy)}</p></div></> : <div className="h-48 flex items-center justify-center text-muted text-sm"><ImageIcon size={18} className="mr-2" />No evidence attached</div>}
          </div>
          {report.evidence.length > 1 && <div className="flex gap-2 mt-3 flex-wrap">{report.evidence.map((item, index) => <button key={item.id} aria-label={`View evidence ${index + 1}`} onClick={() => { setActive(index); setSeen(previous => new Set(previous).add(item.id)); }} className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${index === active ? 'border-accent' : 'border-default'}`}><img src={item.url} alt="" className="w-full h-full object-cover" /></button>)}</div>}
          <div className="mt-3 rounded-xl border border-default p-3.5"><p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2"><MapPin size={13} className="inline mr-1" />Report GPS</p><p className="text-xs font-data text-primary">{coordinates(report.latitude, report.longitude)}</p><p className="text-[11px] text-muted mt-1">{accuracy(report.accuracy)} · captured {formatDate(report.capturedAt)}</p></div>
        </div>
        <div className="flex flex-col gap-4">
          <div><Category value={report.category} /><h3 className="font-display font-bold text-primary mt-2">{report.title}</h3><p className="text-xs text-secondary mt-1">{report.description}</p></div>
          <Block icon={UserRound} title="Reporter"><div className="flex items-center gap-2"><Avatar name={report.reporter.displayName} size={34} /><p className="text-sm font-semibold text-primary">{report.reporter.displayName}</p></div></Block>
          <Block icon={FileText} title="Assignment context"><Row label="Election" value={report.election.name} /><Row label="Type" value={report.election.type} /><Row label="Polling unit" value={`${report.pollingUnit.code} · ${report.pollingUnit.name}`} /><Row label="Ward / LGA" value={`${report.pollingUnit.ward}, ${report.pollingUnit.lga}`} /><Row label="State" value={report.pollingUnit.state} /><Row label="Severity" value={SEVERITY_META[report.severity].label} /></Block>
          {report.reviewReason && <Block icon={CircleAlert} title="Rejection reason"><p className="text-xs text-secondary">{report.reviewReason}</p></Block>}
          {reviewHistory.length > 0 && (
            <Block icon={Clock} title="Review history">
              <ol className="space-y-3">
                {reviewHistory.map(item => (
                  <li key={item.id} className="border-l-2 border-accent/30 pl-3">
                    <p className="text-xs font-semibold text-primary">
                      {statusLabel(item.fromStatus)} → {statusLabel(item.toStatus)}
                    </p>
                    <p className="text-[11px] text-muted mt-0.5">
                      {item.actorName || 'Administrator'} · {formatDate(item.createdAt)}
                    </p>
                    {item.reason && <p className="text-xs text-secondary mt-1">{item.reason}</p>}
                  </li>
                ))}
              </ol>
            </Block>
          )}
        </div>
      </div>
    </Modal>
  );
}

function uniq(values: string[]) { return Array.from(new Set(values.filter(Boolean))).sort(); }
function formatDate(value: string | null) { return value ? new Date(value).toLocaleString() : 'Not provided'; }
function coordinates(lat: number | null, long: number | null) { return lat == null || long == null ? 'Coordinates unavailable' : `${lat.toFixed(6)}, ${long.toFixed(6)}`; }
function accuracy(value: number | null) { return value == null ? 'Accuracy unavailable' : `±${Math.round(value)} m accuracy`; }
function statusLabel(status: IncidentStatus) { return STATUS_META[status].label; }
function Category({ value }: { value: string }) { return <span className="inline-flex text-[10px] font-bold uppercase tracking-wider rounded px-1.5 py-0.5 bg-accent/10 text-accent">{value.replaceAll('_', ' ')}</span>; }
function Th({ children }: { children?: React.ReactNode }) { return <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-muted whitespace-nowrap">{children}</th>; }
function TabBtn({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) { return <button onClick={onClick} className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${active ? 'bg-card text-accent shadow-sm' : 'text-muted'}`}>{label}<span className="text-[10px] rounded-full px-1.5 py-0.5 bg-page">{count}</span></button>; }
function Select({ label, value, onChange, options, allLabel }: { label: string; value: string; onChange: (value: string) => void; options: string[]; allLabel: string }) { return <label className="flex flex-col gap-1"><span className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</span><div className="relative flex items-center h-10 px-3 rounded-xl border border-default bg-page"><select value={value} onChange={e => onChange(e.target.value)} className="appearance-none bg-transparent text-sm text-primary w-full pr-5 outline-none"><option value={ALL}>{allLabel}</option>{options.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={14} className="text-muted pointer-events-none absolute right-3" /></div></label>; }
function Block({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) { return <div className="rounded-xl border border-default bg-card p-3.5"><h4 className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2.5"><Icon size={13} className="inline mr-1.5 text-accent" />{title}</h4>{children}</div>; }
function Row({ label, value }: { label: string; value: string }) { return <div className="flex items-start justify-between gap-3 py-1"><span className="text-[10px] font-bold uppercase tracking-widest text-muted shrink-0">{label}</span><span className="text-xs text-primary text-right">{value}</span></div>; }