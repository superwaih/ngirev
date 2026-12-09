'use client';

/**
 * Osun 2026 — per-LGA "downloaded polling units" modal.
 *
 * Opened from the "Upload Completion by LGA" list on the IReV tab. Lists every
 * polling unit in the selected LGA whose result sheet has been downloaded from
 * the INEC IReV portal (live erad.ng ledger). Honest empty state when none.
 */
import { useEffect, useState } from 'react';
import { X, Search, Download, Hourglass, MapPin, ChevronRight } from 'lucide-react';
import { fmtN } from '../ekiti/charts';
import type { OsunDownloadedPU } from '../../data/osunUploads';
import type { EkUploadLga } from '../../data/ekitiLive';

export default function OsunLgaDownloadsModal({ lga, pus, onClose }: {
  lga: EkUploadLga | null;
  pus: OsunDownloadedPU[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');

  // close on Escape + lock background scroll while open
  useEffect(() => {
    if (!lga) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [lga, onClose]);

  // reset the search box whenever a different LGA is opened
  useEffect(() => { setQuery(''); }, [lga?.id]);

  if (!lga) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? pus.filter(p => p.code.toLowerCase().includes(q) || p.ward.toLowerCase().includes(q))
    : pus;

  const timeLabel = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString('en-NG', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      {/* panel */}
      <div role="dialog" aria-modal="true" aria-label={`${lga.name} — downloaded polling units`}
        className="relative w-full sm:max-w-2xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">

        {/* header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-green-500/12">
              <Download size={17} className="text-green-600 dark:text-green-400" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight flex items-center gap-2">
                {lga.name} LGA
                <span className="text-[11px] font-black font-data px-2 py-0.5 rounded-full bg-green-500/12 text-green-600 dark:text-green-400">
                  {fmtN(pus.length)}
                </span>
              </h3>
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">
                Result sheets downloaded from INEC IReV · {fmtN(lga.downloaded)} of {fmtN(lga.expected)} polling units ({lga.pct}%)
                {pus.length > 0 && ' · tap a unit to open its result page'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
            <X size={18} />
          </button>
        </div>

        {/* search (only useful once there's something to search) */}
        {pus.length > 0 && (
          <div className="px-4 sm:px-5 py-3 border-b border-dim">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by polling-unit code or ward…"
                className="input-field text-xs py-2 pl-8 w-full" />
            </div>
          </div>
        )}

        {/* list */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3 space-y-2">
          {pus.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center gap-2.5">
              <Hourglass size={22} className="text-muted" />
              <p className="text-sm font-bold text-primary">No result sheets downloaded yet</p>
              <p className="text-xs text-muted max-w-sm leading-relaxed">
                None of the {fmtN(lga.expected)} polling units in {lga.name} LGA has had its result sheet
                downloaded from the INEC IReV portal so far. This list fills in live as sheets arrive.
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-xs text-muted text-center py-8">No polling units match “{query}”.</p>
          ) : (
            filtered.map(p => (
              <a key={p.code} href={`/results/osun-2026?pu=${p.code}`}
                aria-label={`Open result page for polling unit ${p.code}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-dim bg-glow px-3.5 py-2.5 hover:border-accent/50 hover:bg-dim focus:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors">
                <div className="min-w-0 flex items-center gap-2.5">
                  <MapPin size={13} className="text-accent shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-primary font-data truncate">{p.code}</p>
                    <p className="text-[11px] text-muted truncate">{p.ward}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-500/12 text-green-600 dark:text-green-400">
                      <Download size={9} /> Downloaded
                    </span>
                    {timeLabel(p.downloadedAt) && (
                      <p className="text-[10px] text-muted font-data mt-0.5">{timeLabel(p.downloadedAt)}</p>
                    )}
                  </div>
                  <ChevronRight size={14} className="text-muted group-hover:text-accent transition-colors" />
                </div>
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
