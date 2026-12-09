'use client';

import type { ReactNode, ElementType } from 'react';

export const fieldCls = 'input-field !py-2 text-sm';
export const labelCls = 'block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label?: string }) {
  return (
    <button
      onClick={onChange}
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${on ? 'bg-accent' : 'bg-dim'}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
    </button>
  );
}

export function SettingRow({
  icon: Icon, title, desc, children,
}: { icon?: ElementType; title: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-default">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-primary flex items-center gap-2">
          {Icon && <Icon size={14} className="text-muted shrink-0" />}{title}
        </p>
        {desc && <p className="text-xs text-muted mt-0.5 leading-snug">{desc}</p>}
      </div>
      {children && <div className="shrink-0">{children}</div>}
    </div>
  );
}
