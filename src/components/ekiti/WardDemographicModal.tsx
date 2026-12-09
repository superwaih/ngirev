'use client';

import { useEffect } from 'react';
import { X, Network, Users, IdCard, MapPin } from 'lucide-react';
import type { LgaAnalytics } from '../../data/ekitiAnalytics';
import { fmtN, StackedBar, Legend, PersonIcon } from './charts';

const AGE_COLORS = ['#16a34a', '#3b82f6', '#f59e0b'];
const AGE_LEGEND = [
  { label: 'Youth', color: AGE_COLORS[0] },
  { label: 'Middle-aged', color: AGE_COLORS[1] },
  { label: 'Older', color: AGE_COLORS[2] },
];
const pct = (a: number, b: number) => (b > 0 ? ((a / b) * 100).toFixed(1) : '0.0');

export default function WardDemographicModal({ open, onClose, lga, sourceNote }: {
  open: boolean; onClose: () => void; lga: LgaAnalytics; sourceNote?: string;
}) {
  // close on Escape + lock background scroll while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;

  const wards = lga.wardBreakdown;
  const pvcTotal = wards.reduce((s, w) => s + w.pvcs, 0);
  const maxReg = Math.max(...wards.map(w => w.registered), 1);

  const summary = [
    { icon: MapPin, label: 'Wards', value: String(wards.length) },
    { icon: Users, label: 'Registered', value: fmtN(lga.registered) },
    { icon: IdCard, label: 'PVCs Collected', value: `${fmtN(pvcTotal)} · ${pct(pvcTotal, lga.registered)}%` },
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      {/* panel */}
      <div role="dialog" aria-modal="true" aria-label={`Ward demographic analysis for ${lga.name}`}
        className="relative w-full sm:max-w-3xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">

        {/* header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-accent/12">
              <Network size={17} className="text-accent" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight">
                {lga.name} — Ward Demographic Analysis
              </h3>
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">
                Per-ward registered voters, PVC collection &amp; age demography
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
            <X size={18} />
          </button>
        </div>

        {/* summary chips */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 px-4 sm:px-5 py-3 border-b border-dim">
          {summary.map(s => (
            <div key={s.label} className="rounded-xl border border-dim p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 text-muted mb-1">
                <s.icon size={12} /> <span className="text-[10px] font-bold uppercase tracking-wide">{s.label}</span>
              </div>
              <p className="text-xs sm:text-sm font-black text-primary font-data">{s.value}</p>
            </div>
          ))}
        </div>

        {/* legend */}
        <div className="px-4 sm:px-5 pt-3">
          <Legend items={AGE_LEGEND} />
        </div>

        {/* ward list */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3 space-y-2.5">
          {wards.map((w, i) => (
            <div key={`${w.name}-${i}`} className="rounded-xl border border-dim p-3 sm:p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 shrink-0 rounded-md bg-accent/12 text-accent text-[10px] font-black flex items-center justify-center font-data">{i + 1}</span>
                  <span className="text-xs sm:text-sm font-bold text-primary truncate">{w.name}</span>
                </div>
                <span className="text-[11px] text-muted font-data shrink-0">{fmtN(w.registered)} voters</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {/* PVC collection */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-muted">PVCs Collected</span>
                    <span className="text-[11px] font-bold text-primary font-data">{fmtN(w.pvcs)} · {w.pvcsPct}%</span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden bg-dim">
                    <div className="h-full rounded-full" style={{ width: `${w.pvcsPct}%`, background: '#16a34a' }} />
                  </div>
                  <p className="text-[10px] text-muted mt-1 font-data">{pct(w.registered, maxReg)}% of largest ward by register</p>
                </div>

                {/* age split */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wide text-muted">Age Demography</span>
                  </div>
                  <StackedBar height={10} segments={[
                    { value: w.youth, color: AGE_COLORS[0], label: 'Youth' },
                    { value: w.mid, color: AGE_COLORS[1], label: 'Middle-aged' },
                    { value: w.old, color: AGE_COLORS[2], label: 'Older' },
                  ]} />
                  <div className="grid grid-cols-3 gap-1.5 mt-2">
                    {[
                      { label: 'Youth', val: w.youth, color: AGE_COLORS[0] },
                      { label: 'Mid', val: w.mid, color: AGE_COLORS[1] },
                      { label: 'Older', val: w.old, color: AGE_COLORS[2] },
                    ].map(a => (
                      <div key={a.label} className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-full grid place-items-center shrink-0" style={{ background: `${a.color}1a` }}>
                          <PersonIcon className="w-3.5 h-3.5" style={{ color: a.color }} />
                        </div>
                        <div className="min-w-0 leading-none">
                          <p className="text-[11px] font-black font-data" style={{ color: a.color }}>{a.val}%</p>
                          <p className="text-[9px] text-muted truncate">{a.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-dim bg-glow flex items-center justify-between gap-3">
          <p className="text-[10px] sm:text-[11px] text-muted">
            {sourceNote ?? 'Source: official Ekiti State Election Demography Analysis by LGAs.'}
          </p>
          <button type="button" onClick={onClose}
            className="shrink-0 rounded-lg border border-dim px-3.5 py-2 text-xs font-bold text-secondary hover:text-primary hover:bg-dim transition">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
