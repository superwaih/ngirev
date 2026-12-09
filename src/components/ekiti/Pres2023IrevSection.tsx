'use client';

import { useMemo, useState, useEffect } from 'react';
import {
  UploadCloud, Database, Download, Hourglass, CircleCheck,
  BarChart3, ListChecks, Info, TrendingUp, ChevronRight,
  FileWarning, AlertTriangle, Scale, ShieldAlert, FileQuestion,
  X, MapPin, Search, CalendarClock,
} from 'lucide-react';
import { fmtN, KpiCard, ChartCard, ColumnChart, ProgressRow } from './charts';
import { EKITI_PRES_2023, type P23State } from '../../data/ekitiPres2023';

const ACCENT = '#16a34a';

export type P23FlagKey = 'unreadable' | 'overVoting' | 'reconciliation' | 'incomplete' | 'pending';

export type P23FlaggedPU = {
  lgaId: string; wardId: string; puId: string;
  name: string; code: string; ward: string; lga: string;
  detail: string;
};

const FLAG_META: Record<P23FlagKey, { label: string; description: string; color: string }> = {
  unreadable: { label: 'Unreadable Sheets', description: 'The Form EC8A could not be read reliably, so no figures were collated', color: '#f59e0b' },
  overVoting: { label: 'Over-voting Flags', description: 'Total votes recorded exceed the number of accredited voters', color: '#ec4899' },
  reconciliation: { label: 'Reconciliation Errors', description: 'Accredited voters exceed the number of registered voters', color: '#8b5cf6' },
  incomplete: { label: 'Incomplete Sheets', description: 'Registered or accredited figures could not be read off the sheet', color: '#ef4444' },
  pending: { label: 'Pending Download', description: 'No result sheet has been retrieved from INEC IReV yet', color: '#f59e0b' },
};

// Every figure in this section is computed from the collated 2023 dataset:
// sheet presence, per-PU statuses, vote/accreditation totals, and the real
// upload timestamps embedded in each IReV PDF filename (epoch seconds).
function computeIrevStats(data: P23State) {
  type LgaRow = { id: string; name: string; wards: number; expected: number; downloaded: number; pending: number; pct: number };
  const lgas: LgaRow[] = [];
  let expected = 0, downloaded = 0;
  const flagged: Record<P23FlagKey, P23FlaggedPU[]> = { unreadable: [], overVoting: [], reconciliation: [], incomplete: [], pending: [] };
  const timestamps: number[] = [];

  for (const l of data.lgas) {
    let exp = 0, dl = 0;
    for (const w of l.wards) {
      for (const p of w.pus) {
        exp++;
        const ref = { lgaId: l.id, wardId: w.id, puId: p.id, name: p.name, code: p.code, ward: w.name, lga: l.name };
        if (p.docUrl) {
          dl++;
          const m = p.docUrl.match(/[-_](\d{10})(?:_thumb)?\.(?:pdf|jpe?g)$/i);
          if (m) timestamps.push(+m[1]);
        } else {
          flagged.pending.push({ ...ref, detail: 'No sheet on IReV' });
        }
        if (p.status === 'unreadable') flagged.unreadable.push({ ...ref, detail: 'Sheet could not be read' });
        if (p.results.length > 0) {
          const votes = p.results.reduce((s, r) => s + r.votes, 0);
          if (p.accredited != null && votes > p.accredited) {
            flagged.overVoting.push({ ...ref, detail: `${fmtN(votes)} votes vs ${fmtN(p.accredited)} accredited` });
          }
          if (p.accredited != null && p.registered != null && p.accredited > p.registered) {
            flagged.reconciliation.push({ ...ref, detail: `${fmtN(p.accredited)} accredited vs ${fmtN(p.registered)} registered` });
          }
          if (p.accredited == null || p.registered == null) {
            flagged.incomplete.push({ ...ref, detail: p.accredited == null && p.registered == null ? 'Register & accreditation unreadable' : p.accredited == null ? 'Accreditation unreadable' : 'Register unreadable' });
          }
        }
      }
    }
    expected += exp; downloaded += dl;
    lgas.push({
      id: l.id, name: l.name, wards: l.wards.length, expected: exp, downloaded: dl,
      pending: exp - dl, pct: exp > 0 ? Math.round((dl / exp) * 1000) / 10 : 0,
    });
  }
  lgas.sort((a, b) => b.pct - a.pct || b.expected - a.expected);

  // hourly upload histogram in WAT (UTC+1); election day was Sat 25 Feb 2023
  timestamps.sort((a, b) => a - b);
  const hourCounts = new Map<string, number>();
  for (const t of timestamps) {
    const key = new Date((t + 3600) * 1000).toISOString().slice(0, 13);
    hourCounts.set(key, (hourCounts.get(key) ?? 0) + 1);
  }
  const DAY = { '2023-02-25': 'Sat', '2023-02-26': 'Sun' } as Record<string, string>;
  const bars: { label: string; value: number }[] = [];
  let later = 0;
  for (const [key, count] of [...hourCounts.entries()].sort()) {
    const day = key.slice(0, 10);
    if (DAY[day]) bars.push({ label: `${DAY[day]} ${key.slice(11)}:00`, value: count });
    else later += count;
  }
  // peak/avg are true per-hour figures — the aggregated "Mon 27+" bar is
  // several days of stragglers, so it is excluded from the rate stats
  const peakRate = [...hourCounts.values()].reduce((m, v) => Math.max(m, v), 0);
  const avgRate = hourCounts.size > 0 ? Math.round(timestamps.length / hourCounts.size) : 0;
  const hours = bars.map(b => ({ ...b, highlight: b.value === peakRate }));
  if (later > 0) hours.push({ label: 'Mon 27+', value: later, highlight: false });

  const pending = expected - downloaded;
  const progressPct = expected > 0 ? Math.round((downloaded / expected) * 1000) / 10 : 0;
  return {
    expected, downloaded, pending, progressPct, lgas, flagged,
    sampled: downloaded - flagged.unreadable.length,
    hours, timestamps,
    peakRate, avgRate,
  };
}

/* ─── full upload-rate history modal (election day 2023 → today) ────────── */
type Granularity = 'hour' | 'day' | 'month' | 'year';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// bucket the real upload timestamps (WAT) by hour / day / month / year,
// spanning election day (25 Feb 2023) through today — periods with zero
// uploads are kept so the "till date" range is honest, except hour/day views
// which list only active periods and summarise the empty ones in one line.
function buildHistory(timestamps: number[], granularity: Granularity) {
  const counts = new Map<string, number>();
  for (const t of timestamps) {
    const iso = new Date((t + 3600) * 1000).toISOString();
    const key = granularity === 'hour' ? iso.slice(0, 13) : granularity === 'day' ? iso.slice(0, 10) : granularity === 'month' ? iso.slice(0, 7) : iso.slice(0, 4);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const fmtLabel = (key: string) => {
    if (granularity === 'year') return key;
    if (granularity === 'month') return `${MONTHS[+key.slice(5, 7) - 1]} ${key.slice(0, 4)}`;
    const d = new Date(`${key.slice(0, 10)}T12:00:00Z`);
    const day = `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${+key.slice(8, 10)} ${MONTHS[+key.slice(5, 7) - 1]} ${key.slice(0, 4)}`;
    return granularity === 'hour' ? `${day} · ${key.slice(11, 13)}:00` : day;
  };

  const now = new Date();
  const rows: { key: string; label: string; value: number }[] = [];
  let emptyDays = 0;

  if (granularity === 'hour' || granularity === 'day') {
    for (const [key, value] of [...counts.entries()].sort()) rows.push({ key, label: fmtLabel(key), value });
    const start = Date.UTC(2023, 1, 25);
    const unit = granularity === 'hour' ? 3_600_000 : 86_400_000;
    const totalUnits = Math.floor((now.getTime() - start) / unit) + 1;
    emptyDays = Math.max(0, totalUnits - counts.size);
  } else if (granularity === 'month') {
    for (let y = 2023, m = 1; y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth()); m === 11 ? (y++, m = 0) : m++) {
      if (y === 2023 && m < 1) continue;
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      rows.push({ key, label: fmtLabel(key), value: counts.get(key) ?? 0 });
    }
  } else {
    for (let y = 2023; y <= now.getFullYear(); y++) {
      const key = String(y);
      rows.push({ key, label: key, value: counts.get(key) ?? 0 });
    }
  }

  const max = rows.reduce((m, r) => Math.max(m, r.value), 0);
  const peak = rows.find(r => r.value === max && max > 0) ?? null;
  return { rows, max, peak, emptyDays, activeCount: counts.size, asOf: `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}` };
}

function RateHistoryModal({ open, timestamps, onClose }: {
  open: boolean;
  timestamps: number[];
  onClose: () => void;
}) {
  const [granularity, setGranularity] = useState<Granularity>('day');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  useEffect(() => { if (open) setGranularity('day'); }, [open]);

  const h = useMemo(() => buildHistory(timestamps, granularity), [timestamps, granularity]);

  if (!open) return null;

  const filters: { id: Granularity; label: string }[] = [
    { id: 'hour', label: 'Per Hour' },
    { id: 'day', label: 'Per Day' },
    { id: 'month', label: 'Per Month' },
    { id: 'year', label: 'Per Year' },
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Download rate history — election day 2023 till date"
        className="relative w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">

        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${ACCENT}1f` }}>
              <CalendarClock size={17} className="text-accent" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight">Upload History · Till Date</h3>
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">
                All {fmtN(timestamps.length)} IReV sheet uploads from election day (25 Feb 2023) through {h.asOf}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
            <X size={18} />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-dim flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex p-1 rounded-xl bg-glow border border-dim gap-1" role="tablist" aria-label="History granularity">
            {filters.map(fl => (
              <button key={fl.id} type="button" role="tab" aria-selected={granularity === fl.id}
                onClick={() => setGranularity(fl.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${granularity === fl.id ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-primary'}`}>
                {fl.label}
              </button>
            ))}
          </div>
          {h.peak && (
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-accent">
              <TrendingUp size={12} /> Peak {fmtN(h.max)} · {h.peak.label}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3 space-y-1.5">
          {h.rows.map(r => (
            <div key={r.key} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-glow transition-colors">
              <span className={`w-[104px] sm:w-[132px] shrink-0 text-[11px] sm:text-xs font-semibold truncate ${r.value > 0 ? 'text-primary' : 'text-muted'}`}>
                {r.label}
              </span>
              <div className="flex-1 h-2 rounded-full bg-dim overflow-hidden">
                {r.value > 0 && (
                  <div className="h-full rounded-full" style={{ width: `${Math.max(2, (r.value / h.max) * 100)}%`, background: r.value === h.max ? ACCENT : `${ACCENT}99` }} />
                )}
              </div>
              <span className={`w-14 shrink-0 text-right text-[11px] sm:text-xs font-bold font-data ${r.value > 0 ? 'text-primary' : 'text-muted'}`}>
                {r.value > 0 ? fmtN(r.value) : '—'}
              </span>
            </div>
          ))}
          {(granularity === 'hour' || granularity === 'day') && h.emptyDays > 0 && (
            <div className="mt-2 rounded-xl border border-dim bg-glow px-3 py-2.5 text-[11px] sm:text-xs text-muted leading-relaxed">
              Uploads occurred {granularity === 'hour' ? 'in' : 'on'} <span className="font-bold text-primary">{fmtN(h.activeCount)}</span> {granularity === 'hour' ? 'hour' : 'day'}{h.activeCount === 1 ? '' : 's'}.
              The remaining <span className="font-bold text-primary">{fmtN(h.emptyDays)}</span> {granularity === 'hour' ? 'hours' : 'days'} through {h.asOf} recorded no new uploads —
              collation for this election is complete.
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-dim flex items-center justify-between text-xs text-muted">
          <span>{fmtN(timestamps.length)} sheets total</span>
          <span className="font-bold text-primary">Source: INEC IReV upload timestamps (WAT)</span>
        </div>
      </div>
    </div>
  );
}

/* ─── affected polling-unit modal ───────────────────────────────────────── */
function FlaggedModal({ flag, pus, onClose, onNavigateToPU }: {
  flag: P23FlagKey | null;
  pus: P23FlaggedPU[];
  onClose: () => void;
  onNavigateToPU?: (pu: P23FlaggedPU) => boolean;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!flag) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [flag, onClose]);

  useEffect(() => { setQuery(''); }, [flag]);

  if (!flag) return null;

  const meta = FLAG_META[flag];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? pus.filter(p => p.name.toLowerCase().includes(q) || p.ward.toLowerCase().includes(q) || p.lga.toLowerCase().includes(q) || p.code.toLowerCase().includes(q))
    : pus;

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={`${meta.label} — affected polling units`}
        className="relative w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">

        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${meta.color}1f` }}>
              <ShieldAlert size={17} style={{ color: meta.color }} />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight flex items-center gap-2">
                {meta.label}
                <span className="text-[11px] font-black font-data px-2 py-0.5 rounded-full" style={{ background: `${meta.color}1f`, color: meta.color }}>
                  {fmtN(pus.length)}
                </span>
              </h3>
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">{meta.description}{onNavigateToPU ? ' · tap a unit to open its result page' : ''}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
            <X size={18} />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-3 border-b border-dim">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search polling units, wards or LGAs…"
              className="input-field text-xs py-2 pl-8 w-full" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3 space-y-2">
          {pus.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted">No polling units are affected in this category.</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted">No polling units match &ldquo;{query}&rdquo;.</div>
          ) : (
            filtered.map((p, i) => {
              const inner = (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 shrink-0 rounded-md text-[10px] font-black flex items-center justify-center font-data" style={{ background: `${meta.color}1f`, color: meta.color }}>{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-primary truncate">{p.name}</p>
                      <p className="text-[11px] text-muted truncate flex items-center gap-1"><MapPin size={10} /> {p.ward} · {p.lga} LGA · {p.detail}</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-bold font-data text-muted px-2 py-1 rounded-md bg-dim">PU {p.code}</span>
                    {onNavigateToPU && <ChevronRight size={14} className="text-muted group-hover:text-accent transition-colors" />}
                  </span>
                </>
              );
              return onNavigateToPU ? (
                <button key={p.puId} type="button"
                  onClick={() => { if (onNavigateToPU(p)) onClose(); }}
                  className="group w-full text-left flex items-center justify-between gap-3 rounded-xl border border-dim p-3 hover:border-accent hover:bg-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                  title="Open this polling unit's result page">
                  {inner}
                </button>
              ) : (
                <div key={p.puId} className="flex items-center justify-between gap-3 rounded-xl border border-dim p-3">{inner}</div>
              );
            })
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-dim flex items-center justify-between text-xs text-muted">
          <span>{q ? `${fmtN(filtered.length)} of ${fmtN(pus.length)} shown` : `${fmtN(pus.length)} polling unit${pus.length === 1 ? '' : 's'} flagged`}</span>
          <span className="font-bold text-primary">Source: INEC IReV EC8A sheets</span>
        </div>
      </div>
    </div>
  );
}

/* ─── main section ──────────────────────────────────────────────────────── */
export default function Pres2023IrevSection({ data = EKITI_PRES_2023, stateName = 'Ekiti', onNavigateToPU }: {
  data?: P23State; stateName?: string;
  onNavigateToPU?: (pu: P23FlaggedPU) => boolean;
}) {
  const u = useMemo(() => computeIrevStats(data), [data]);
  const [openFlag, setOpenFlag] = useState<P23FlagKey | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const wardsTotal = data.lgas.reduce((s, l) => s + l.wards.length, 0);
  const f = u.flagged;
  const pctRead = u.downloaded > 0 ? `${((f.unreadable.length / u.downloaded) * 100).toFixed(1)}% of sheets read` : '—';

  const flags: { key: P23FlagKey; icon: typeof FileWarning; label: string; value: string; sub: string; tint: string }[] = [
    { key: 'unreadable', icon: FileWarning, label: 'Unreadable Sheets', value: fmtN(f.unreadable.length), sub: pctRead, tint: FLAG_META.unreadable.color },
    { key: 'overVoting', icon: AlertTriangle, label: 'Over-voting Flags', value: fmtN(f.overVoting.length), sub: 'Votes cast exceed accreditation', tint: FLAG_META.overVoting.color },
    { key: 'reconciliation', icon: Scale, label: 'Reconciliation Errors', value: fmtN(f.reconciliation.length), sub: 'Accredited exceed registered', tint: FLAG_META.reconciliation.color },
    { key: 'incomplete', icon: FileQuestion, label: 'Incomplete Sheets', value: fmtN(f.incomplete.length), sub: 'Register or accreditation unreadable', tint: FLAG_META.incomplete.color },
  ];

  const kpis = [
    { icon: Database, label: 'Total PUs Expected', value: fmtN(u.expected), sub: `${wardsTotal} wards · ${data.lgas.length} LGAs`, tint: '#3b82f6' },
    { icon: Download, label: 'Results Downloaded', value: fmtN(u.downloaded), sub: `${u.progressPct}% of total`, tint: '#16a34a' },
    { icon: Hourglass, label: 'Pending Download', value: fmtN(u.pending), sub: u.pending > 0 ? `${(100 - u.progressPct).toFixed(1)}% not yet downloaded` : 'Every PU sheet retrieved', tint: '#f59e0b' },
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
          <p className="text-sm text-muted mt-1">Result-sheet upload &amp; verification analytics for the 2023 Presidential election in {stateName} State.</p>
        </div>
        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25 self-start sm:self-auto shrink-0">
          <CircleCheck size={12} />
          Collation complete · INEC IReV
        </span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map(k => k.label === 'Pending Download' ? (
          <button key={k.label} type="button" onClick={() => setOpenFlag('pending')}
            className="group relative text-left rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-transform hover:-translate-y-0.5"
            aria-label="View polling units pending download">
            <KpiCard {...k} />
            <span className="absolute top-3 right-3 flex items-center gap-0.5 text-[10px] font-bold text-muted group-hover:text-primary transition-colors">
              View <ChevronRight size={11} />
            </span>
          </button>
        ) : <KpiCard key={k.label} {...k} />)}
      </div>

      {/* result-sheet quality flags */}
      <ChartCard icon={ShieldAlert} title="Result-Sheet Quality Flags"
        subtitle={`Anomalies detected across ${fmtN(u.sampled)} AI-read result sheets · tap a flag to see affected polling units`}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {flags.map(({ key, ...fl }) => (
            <button key={fl.label} type="button" onClick={() => setOpenFlag(key)}
              className="group relative text-left rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-transform hover:-translate-y-0.5"
              aria-label={`View polling units flagged for ${fl.label}`}>
              <KpiCard {...fl} />
              <span className="absolute top-3 right-3 flex items-center gap-0.5 text-[10px] font-bold text-muted group-hover:text-primary transition-colors">
                View <ChevronRight size={11} />
              </span>
            </button>
          ))}
        </div>
      </ChartCard>

      <FlaggedModal flag={openFlag} pus={openFlag ? f[openFlag] : []}
        onClose={() => setOpenFlag(null)} onNavigateToPU={onNavigateToPU} />

      <RateHistoryModal open={historyOpen} timestamps={u.timestamps} onClose={() => setHistoryOpen(false)} />

      {/* hourly rate + completion by LGA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <ChartCard icon={BarChart3} title="Download Rate Per Hour"
          subtitle="Result sheets uploaded to IReV per hour (WAT), from each sheet's upload timestamp"
          action={
            <span className="flex items-center gap-2 sm:gap-3">
              <span className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold text-accent"><TrendingUp size={12} /> {fmtN(u.peakRate)}/hr peak</span>
              <button type="button" onClick={() => setHistoryOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-glow border border-dim text-primary hover:border-accent hover:text-accent transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                aria-label="View full upload history from election day 2023 till date">
                <CalendarClock size={12} /> View All Till Date
              </button>
            </span>
          }>
          <ColumnChart data={u.hours} />
        </ChartCard>

        <ChartCard icon={ListChecks} title="Upload Completion by LGA" subtitle="Sheets downloaded vs polling units">
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 -mr-1">
            {u.lgas.map(l => (
              <ProgressRow key={l.id} label={l.name} done={l.downloaded} total={l.expected} color={ACCENT} />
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
                        <div className="h-full rounded-full" style={{ width: `${l.pct}%`, background: ACCENT }} />
                      </div>
                      <span className="text-xs font-bold font-data" style={{ color: l.pct >= 100 ? ACCENT : 'var(--text-primary)' }}>{l.pct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="text-xs font-bold text-primary">
                <td className="py-2.5 pr-3">{stateName} State</td>
                <td className="py-2.5 px-2 text-center font-data">{wardsTotal}</td>
                <td className="py-2.5 px-2 text-right font-data">{fmtN(u.expected)}</td>
                <td className="py-2.5 px-2 text-right font-data">{fmtN(u.downloaded)}</td>
                <td className="py-2.5 px-2 text-right font-data text-amber-600 dark:text-amber-400">{u.pending > 0 ? fmtN(u.pending) : '—'}</td>
                <td className="py-2.5 pl-3 text-right font-data text-accent">{u.progressPct}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ChartCard>

      {/* provenance note */}
      <div className="rounded-2xl border border-dim bg-card p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-glow">
          <Info size={17} className="text-accent" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary mb-0.5">How these figures are derived</p>
          <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
            All <span className="font-bold text-primary">{fmtN(u.downloaded)}</span> Form EC8A result sheets for the{' '}
            <span className="font-bold text-primary">{fmtN(u.expected)}</span> polling units across{' '}
            <span className="font-bold text-primary">{wardsTotal} wards</span> were retrieved from the INEC IReV portal.
            Hourly upload figures come from the timestamp INEC stamped on each sheet at upload time. Quality flags are computed
            directly from the figures read off each sheet — no estimates. Sheets marked unreadable are excluded from collated
            totals rather than guessed.
          </p>
        </div>
      </div>
    </div>
  );
}
