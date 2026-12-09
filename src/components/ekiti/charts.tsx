'use client';

import type { LucideIcon } from 'lucide-react';

/* ─── shared helpers & palette ──────────────────────────────────────────── */
export const fmtN = (n: number) => n.toLocaleString('en-NG');

export const PALETTE = [
  '#16a34a', '#3b82f6', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4',
  '#fb923c', '#14b8a6', '#ec4899', '#6366f1', '#84cc16', '#64748b',
  '#0ea5e9', '#d946ef',
];

/* ─── gender / person silhouette icons (human-infographic style) ─────────── */
type SvgIconProps = { className?: string; style?: React.CSSProperties };

export function FemaleIcon({ className, style }: SvgIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="3.6" r="2.5" />
      <path d="M12 7c-1.8 0-2.8 1.1-3.4 3L7 15.5h2.2l.7 5.5h1.1l.5-4.6h1l.5 4.6h1.1l.7-5.5H17l-1.6-5.5C14.8 8.1 13.8 7 12 7z" />
    </svg>
  );
}

export function MaleIcon({ className, style }: SvgIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="3.6" r="2.5" />
      <path d="M9.4 7C8.1 7 7 8.1 7 9.4v5.1h1.9V21h2v-6.6h2.2V21h2v-6.5H17V9.4C17 8.1 15.9 7 14.6 7z" />
    </svg>
  );
}

export function PersonIcon({ className, style }: SvgIconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="4" r="2.6" />
      <path d="M12 7.4c-2.5 0-4.3 1.6-4.3 3.9V15h1.9v6h4.8v-6h1.9v-3.7c0-2.3-1.8-3.9-4.3-3.9z" />
    </svg>
  );
}

/* ─── KPI stat card ─────────────────────────────────────────────────────── */
export function KpiCard({ icon: Icon, label, value, sub, tint = '#16a34a', progress }: {
  icon: LucideIcon; label: string; value: React.ReactNode; sub?: string; tint?: string; progress?: number;
}) {
  return (
    <div className="card p-4 sm:p-5 relative overflow-hidden">
      <span aria-hidden className="absolute -right-6 -top-6 w-20 h-20 rounded-full opacity-[0.08]" style={{ background: tint }} />
      <div className="flex items-center gap-2 mb-2.5">
        <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${tint}1f`, color: tint }}>
          <Icon size={16} />
        </span>
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted leading-tight">{label}</p>
      </div>
      <p className="font-display text-2xl sm:text-[26px] font-black text-primary leading-none font-data">{value}</p>
      {progress !== undefined && (
        <div className="mt-2.5 h-1.5 rounded-full bg-dim overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(progress, 100)}%`, background: tint }} />
        </div>
      )}
      {sub && <p className="text-[11px] text-muted mt-1.5">{sub}</p>}
    </div>
  );
}

/* ─── section card wrapper ──────────────────────────────────────────────── */
export function ChartCard({ icon: Icon, title, subtitle, action, children, className = '' }: {
  icon: LucideIcon; title: string; subtitle?: string; action?: React.ReactNode;
  children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`card p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 min-w-0">
          <Icon size={15} className="text-accent shrink-0" />
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-primary leading-tight truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

/* ─── donut (n-segment) ─────────────────────────────────────────────────── */
export function Donut({ segments, size = 168, thickness = 22, centerLabel, centerSub }: {
  segments: { value: number; color: string }[];
  size?: number; thickness?: number; centerLabel?: string; centerSub?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border-dim)" strokeWidth={thickness} />
        {segments.map((seg, i) => {
          const len = (seg.value / total) * c;
          const el = (
            <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={seg.color}
              strokeWidth={thickness} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} />
          );
          offset += len;
          return el;
        })}
      </svg>
      {(centerLabel || centerSub) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {centerLabel && <span className="font-display text-2xl font-black text-primary leading-none font-data">{centerLabel}</span>}
          {centerSub && <span className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">{centerSub}</span>}
        </div>
      )}
    </div>
  );
}

/* ─── horizontal bar row (ranking) ──────────────────────────────────────── */
export function BarRow({ label, value, max, color, suffix }: {
  label: string; value: number; max: number; color: string; suffix?: string;
}) {
  const w = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="group">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-semibold text-secondary truncate">{label}</span>
        <span className="text-xs font-bold text-primary font-data shrink-0">
          {fmtN(value)}{suffix && <span className="text-muted font-normal ml-1">{suffix}</span>}
        </span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden bg-dim">
        <div className="h-full rounded-full transition-all duration-700 group-hover:brightness-105" style={{ width: `${w}%`, background: color }} />
      </div>
    </div>
  );
}

/* ─── stacked horizontal bar (per-row composition) ──────────────────────── */
export function StackedBar({ segments, height = 10 }: {
  segments: { value: number; color: string; label?: string }[]; height?: number;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  return (
    <div className="flex w-full rounded-full overflow-hidden bg-dim" style={{ height }}>
      {segments.map((s, i) => (
        <div key={i} title={s.label} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} className="h-full transition-all duration-700" />
      ))}
    </div>
  );
}

/* ─── legend chip ───────────────────────────────────────────────────────── */
export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {items.map(it => (
        <span key={it.label} className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
          <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: it.color }} /> {it.label}
        </span>
      ))}
    </div>
  );
}

/* ─── vertical column chart ─────────────────────────────────────────────── */
export function ColumnChart({ data, peakColor = '#16a34a', baseColor = '#3b82f6', unit }: {
  data: { label: string; value: number; highlight?: boolean }[];
  peakColor?: string; baseColor?: string; unit?: string;
}) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="flex items-end gap-1.5 sm:gap-2.5 h-44 sm:h-52">
      {data.map((d, index) => {
        const h = (d.value / max) * 100;
        const hi = d.highlight;
        return (
          <div key={`${d.label}-${index}`} className="flex-1 flex flex-col items-center justify-end h-full min-w-0 group">
            <span className="text-[10px] font-bold text-primary font-data mb-1 opacity-0 group-hover:opacity-100 transition-opacity">{fmtN(d.value)}</span>
            <div className="w-full rounded-t-md transition-all duration-700 relative" style={{ height: `${Math.max(h, 2)}%`, background: hi ? peakColor : baseColor }}>
              {hi && <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-wide" style={{ color: peakColor }}>Peak</span>}
            </div>
            <span className="text-[9px] sm:text-[10px] text-muted mt-1.5 font-data truncate w-full text-center">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── progress row (completion) ─────────────────────────────────────────── */
export function ProgressRow({ label, done, total, color = '#16a34a' }: {
  label: string; done: number; total: number; color?: string;
}) {
  const p = total > 0 ? (done / total) * 100 : 0;
  const complete = done >= total;
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-semibold text-secondary truncate">{label}</span>
        <span className="text-[11px] font-bold font-data shrink-0 flex items-center gap-2">
          <span className="text-muted font-medium">{fmtN(done)}/{fmtN(total)}</span>
          <span style={{ color: complete ? color : 'var(--text-2)' }}>{p.toFixed(0)}%</span>
        </span>
      </div>
      <div className="h-2 rounded-full overflow-hidden bg-dim">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p}%`, background: color }} />
      </div>
    </div>
  );
}
