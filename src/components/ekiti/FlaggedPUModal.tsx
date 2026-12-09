'use client';

import { useEffect, useState } from 'react';
import { X, MapPin, Search, ShieldAlert, ChevronRight } from 'lucide-react';
import type { EkFlaggedPU, QualityFlagKey } from '../../data/ekitiResults';
import { QUALITY_FLAG_META } from '../../data/ekitiResults';
import { fmtN } from './charts';

export default function FlaggedPUModal({ flag, pus, onClose, onNavigateToPU }: {
  flag: QualityFlagKey | null;
  pus: EkFlaggedPU[];
  onClose: () => void;
  onNavigateToPU?: (pu: EkFlaggedPU) => boolean;
}) {
  const [query, setQuery] = useState('');

  // close on Escape + lock background scroll while open
  useEffect(() => {
    if (!flag) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [flag, onClose]);

  // reset the search box whenever a different flag is opened
  useEffect(() => { setQuery(''); }, [flag]);

  if (!flag) return null;

  const meta = QUALITY_FLAG_META[flag];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? pus.filter(p => p.name.toLowerCase().includes(q) || p.ward.toLowerCase().includes(q) || p.lga.toLowerCase().includes(q) || p.code.toLowerCase().includes(q))
    : pus;

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      {/* panel */}
      <div role="dialog" aria-modal="true" aria-label={`${meta.label} — affected polling units`}
        className="relative w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">

        {/* header */}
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
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">{meta.description}{onNavigateToPU ? ' · tap a unit to open its result page' : ' · affected polling units'}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
            <X size={18} />
          </button>
        </div>

        {/* search */}
        <div className="px-4 sm:px-5 py-3 border-b border-dim">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search polling units, wards or LGAs…"
              className="input-field text-xs py-2 pl-8 w-full" />
          </div>
        </div>

        {/* list */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3 space-y-2">
          {pus.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted">
              Polling-unit details are loading from the live feed. Reopen this in a moment to see the affected units.
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted">No polling units match “{query}”.</div>
          ) : (
            filtered.map((p, i) => {
              const navigable = !!onNavigateToPU && !!p.puId && !!p.wardId && !!p.lgaId;
              const inner = (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 shrink-0 rounded-md text-[10px] font-black flex items-center justify-center font-data" style={{ background: `${meta.color}1f`, color: meta.color }}>{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-primary truncate">{p.name}</p>
                      <p className="text-[11px] text-muted truncate flex items-center gap-1"><MapPin size={10} /> {p.ward} · {p.lga} LGA</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-bold font-data text-muted px-2 py-1 rounded-md bg-dim">PU {p.code}</span>
                    {navigable && <ChevronRight size={14} className="text-muted group-hover:text-accent transition-colors" />}
                  </span>
                </>
              );
              return navigable ? (
                <button key={`${p.code}-${i}`} type="button"
                  onClick={() => { if (onNavigateToPU!(p)) onClose(); }}
                  className="group w-full text-left flex items-center justify-between gap-3 rounded-xl border border-dim p-3 hover:border-accent hover:bg-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                  title="Open this polling unit's result page">
                  {inner}
                </button>
              ) : (
                <div key={`${p.code}-${i}`} className="flex items-center justify-between gap-3 rounded-xl border border-dim p-3">
                  {inner}
                </div>
              );
            })
          )}
        </div>

        {/* footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-dim flex items-center justify-between text-xs text-muted">
          <span>{q ? `${fmtN(filtered.length)} of ${fmtN(pus.length)} shown` : `${fmtN(pus.length)} polling unit${pus.length === 1 ? '' : 's'} flagged`}</span>
          <span className="font-bold text-primary">Source: INEC IReV verified sheets</span>
        </div>
      </div>
    </div>
  );
}
