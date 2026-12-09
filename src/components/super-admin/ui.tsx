'use client';

import { useEffect, type ReactNode, type ElementType } from 'react';
import { Search, X, Inbox } from 'lucide-react';

/* ─── Page header ───────────────────────────────────────────────────────── */
export function PageHeader({
  title, subtitle, icon: Icon, actions,
}: { title: string; subtitle?: string; icon?: ElementType; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <div className="flex items-start gap-3 min-w-0">
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
            <Icon size={19} className="text-accent" />
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-primary leading-tight">{title}</h1>
          {subtitle && <p className="text-sm text-muted mt-0.5 leading-snug">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

/* ─── Stat cards ────────────────────────────────────────────────────────── */
export interface Stat {
  icon: ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color?: string; // text color class
  bg?: string;    // bg color class
}

export function StatGrid({ stats, cols = 4 }: { stats: Stat[]; cols?: 2 | 3 | 4 }) {
  const grid = cols === 3 ? 'lg:grid-cols-3' : cols === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-4';
  return (
    <div className={`grid grid-cols-2 ${grid} gap-3 sm:gap-4 mb-6`}>
      {stats.map(s => (
        <div key={s.label} className="card p-3 sm:p-5 flex flex-col items-start text-left">
          <div className={`w-10 h-10 sm:w-9 sm:h-9 rounded-xl ${s.bg ?? 'bg-accent/10'} flex items-center justify-center mb-2 sm:mb-3`}>
            <s.icon size={17} className={s.color ?? 'text-accent'} />
          </div>
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-muted mb-1 truncate w-full">{s.label}</p>
          <p className={`font-display text-lg sm:text-2xl font-bold leading-none ${s.color ?? 'text-primary'}`}>{s.value}</p>
          {s.sub && <p className="text-[10px] sm:text-xs text-muted mt-1.5 leading-snug line-clamp-2">{s.sub}</p>}
        </div>
      ))}
    </div>
  );
}

/* ─── Section card ──────────────────────────────────────────────────────── */
export function SectionCard({
  title, subtitle, actions, children, className = '', noPad = false,
}: { title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode; className?: string; noPad?: boolean }) {
  return (
    <div className={`card overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between px-5 py-4 border-b border-default gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-bold text-primary leading-tight">{title}</h2>}
            {subtitle && <p className="text-xs text-muted mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}
      <div className={noPad ? '' : 'p-5'}>{children}</div>
    </div>
  );
}

/* ─── Status pill ───────────────────────────────────────────────────────── */
export function Pill({ children, cls }: { children: ReactNode; cls: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${cls}`}>
      {children}
    </span>
  );
}

/* ─── Search input ──────────────────────────────────────────────────────── */
export function SearchInput({
  value, onChange, placeholder = 'Search…',
}: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative flex-1 min-w-0 max-w-sm">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-field !py-2 !pl-9 text-sm" />
    </div>
  );
}

/* ─── Filter chips ──────────────────────────────────────────────────────── */
export function FilterChips({
  options, value, onChange,
}: { options: { key: string; label: string }[]; value: string; onChange: (k: string) => void }) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
      {options.map(o => (
        <button key={o.key} onClick={() => onChange(o.key)}
          className={`px-4 py-2 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-lg text-sm sm:text-xs font-semibold whitespace-nowrap transition-colors min-h-[40px] sm:min-h-0
            ${value === o.key ? 'bg-accent text-white' : 'bg-page sm:bg-transparent text-secondary hover:bg-dim border border-default sm:border-transparent'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ─── Table wrapper ─────────────────────────────────────────────────────── */
export function Table({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-x-auto touch-scroll w-full scrollbar-hide">
      <table className="w-full text-sm whitespace-nowrap lg:whitespace-normal">
        <thead>
          <tr className="border-b border-default text-left">{head}</tr>
        </thead>
        <tbody className="divide-y divide-dim">{children}</tbody>
      </table>
    </div>
  );
}
export function Th({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <th className={`px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-muted whitespace-nowrap ${className}`}>{children}</th>;
}
export function Td({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-secondary align-middle ${className}`}>{children}</td>;
}

/* ─── Empty state ───────────────────────────────────────────────────────── */
export function EmptyState({ icon: Icon = Inbox, title, sub }: { icon?: ElementType; title: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-12 h-12 rounded-2xl bg-dim flex items-center justify-center mb-3">
        <Icon size={22} className="text-muted" />
      </div>
      <p className="text-sm font-semibold text-primary">{title}</p>
      {sub && <p className="text-xs text-muted mt-1 max-w-xs">{sub}</p>}
    </div>
  );
}

/* ─── Modal ─────────────────────────────────────────────────────────────── */
export function Modal({
  open, onClose, title, children, footer, wide = false,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col sm:items-center justify-end sm:justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className={`relative w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} rounded-t-2xl sm:rounded-2xl border-t sm:border border-default max-h-[90dvh] sm:max-h-[90vh] flex flex-col pb-safe sm:pb-0`}
        style={{ background: 'var(--bg-card)', animation: 'slideUp 0.22s ease both' }}>
        <div className="flex justify-center pt-3 pb-1 shrink-0 sm:hidden"><div className="w-10 h-1 rounded-full bg-dim" /></div>
        <div className="flex items-center justify-between px-5 py-4 sm:py-4 border-b border-default shrink-0">
          <h3 className="font-display text-base font-bold text-primary">{title}</h3>
          <button onClick={onClose} className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg text-muted hover:text-primary hover:bg-dim transition-colors"><X size={17} /></button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-default shrink-0 flex-wrap sm:flex-nowrap">{footer}</div>}
      </div>
    </div>
  );
}

/* ─── Simulated-demo banner ─────────────────────────────────────────────── */
export function DemoNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 mb-5 border border-default bg-dim/50">
      <span className="text-[10px] font-black uppercase tracking-widest text-accent bg-accent/10 rounded px-1.5 py-0.5 mt-0.5 shrink-0">Demo</span>
      <p className="text-xs text-muted leading-snug">{children}</p>
    </div>
  );
}

/* ─── Small avatar ──────────────────────────────────────────────────────── */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <div
      className="rounded-full bg-accent/15 text-accent flex items-center justify-center font-bold shrink-0"
      style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </div>
  );
}
