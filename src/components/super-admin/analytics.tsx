'use client';

import { useMemo } from 'react';

/* ─── palette (hex so SVG donut + bars stay in sync) ────────────────────── */
export const CHART_COLORS = [
  '#22c55e', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444',
  '#06b6d4', '#ec4899', '#14b8a6', '#a855f7', '#eab308',
];

/* ─── aggregation helpers ───────────────────────────────────────────────── */
export interface Datum { label: string; value: number }

export function groupSum<T>(rows: T[], key: (r: T) => string | undefined, val: (r: T) => number): Datum[] {
  const m = new Map<string, number>();
  for (const r of rows) {
    const k = key(r);
    if (!k) continue;
    m.set(k, (m.get(k) ?? 0) + val(r));
  }
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function groupCount<T>(rows: T[], key: (r: T) => string | undefined): Datum[] {
  return groupSum(rows, key, () => 1);
}

/* ─── horizontal bar list ───────────────────────────────────────────────── */
export function BarList({ items, format, colorAt, max }: {
  items: Datum[];
  format?: (n: number) => string;
  colorAt?: (i: number) => string;
  max?: number;
}) {
  const peak = max ?? Math.max(1, ...items.map(i => i.value));
  if (items.length === 0) return <p className="text-sm text-muted py-4 text-center">No data available.</p>;
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={it.label}>
          <div className="flex justify-between items-baseline text-xs mb-1 gap-2">
            <span className="font-semibold text-primary truncate">{it.label}</span>
            <span className="font-data text-muted shrink-0">{format ? format(it.value) : it.value.toLocaleString()}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-dim overflow-hidden">
            <div className="h-full rounded-full transition-all"
              style={{ width: `${Math.round((it.value / peak) * 100)}%`, backgroundColor: colorAt ? colorAt(i) : '#22c55e' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── SVG donut ─────────────────────────────────────────────────────────── */
export function Donut({ items, size = 168, thickness = 22, centerLabel, centerValue }: {
  items: Datum[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const r = (size - thickness) / 2;
  const circ = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center justify-center relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={thickness} opacity={0.25} />
        {total > 0 && items.map((it, i) => {
          const frac = it.value / total;
          const dash = Math.round(frac * circ * 100) / 100;
          const seg = (
            <circle key={it.label} cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={thickness}
              strokeDasharray={`${dash} ${Math.round((circ - dash) * 100) / 100}`}
              strokeDashoffset={-Math.round(acc * 100) / 100} />
          );
          acc += frac * circ;
          return seg;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {centerValue && <span className="font-display text-xl font-bold text-primary leading-none">{centerValue}</span>}
        {centerLabel && <span className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">{centerLabel}</span>}
      </div>
    </div>
  );
}

/* ─── donut legend ──────────────────────────────────────────────────────── */
export function Legend({ items, format }: { items: Datum[]; format?: (n: number) => string }) {
  const total = Math.max(1, items.reduce((s, i) => s + i.value, 0));
  return (
    <ul className="space-y-2 w-full">
      {items.map((it, i) => (
        <li key={it.label} className="flex items-center gap-2 text-xs">
          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
          <span className="font-semibold text-secondary truncate flex-1">{it.label}</span>
          <span className="font-data text-muted shrink-0">{format ? format(it.value) : it.value.toLocaleString()}</span>
          <span className="font-data text-muted/70 shrink-0 w-10 text-right">{Math.round((it.value / total) * 100)}%</span>
        </li>
      ))}
    </ul>
  );
}

/* ─── weekly trend bars ─────────────────────────────────────────────────── */
export function TrendBars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="flex items-end justify-between gap-2 sm:gap-3 h-48">
      {data.map(t => (
        <div key={t.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
          <span className="text-[10px] font-bold text-muted font-data">{t.value.toLocaleString()}</span>
          <div className="w-full rounded-t-lg bg-accent/80 hover:bg-accent transition-all" style={{ height: `${Math.round((t.value / max) * 100)}%` }} />
          <span className="text-[10px] font-semibold text-muted">{t.label}</span>
        </div>
      ))}
    </div>
  );
}

/* ─── memo wrapper for derived series ───────────────────────────────────── */
export function useDerived<T>(fn: () => T, deps: unknown[]): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(fn, deps);
}

/* ─── report generation + download (real client-side files) ─────────────── */
function escapeCsv(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function rowsToCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];
  for (const r of rows) lines.push(headers.map(h => escapeCsv(r[h])).join(','));
  return lines.join('\n');
}

export function seriesToCsv(items: Datum[], valueHeader = 'Value'): string {
  return rowsToCsv(items.map(i => ({ Label: i.label, [valueHeader]: i.value })));
}

function triggerDownload(filename: string, content: string, mime: string) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadCsv(name: string, content: string) {
  triggerDownload(`${name}.csv`, content, 'text/csv;charset=utf-8;');
}
export function downloadJson(name: string, data: unknown) {
  triggerDownload(`${name}.json`, JSON.stringify(data, null, 2), 'application/json');
}
export function downloadText(name: string, content: string) {
  triggerDownload(`${name}.txt`, content, 'text/plain;charset=utf-8;');
}
