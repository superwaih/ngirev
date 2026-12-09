'use client';

// INEC Form EC8A result-sheet viewer for Ekiti 2026 polling units.
// Sheet URLs come from ERAD's download ledger via /api/ekiti-sheets
// (pu_code → image URL); the map is fetched once and cached module-wide.

import { useState, useEffect } from 'react';
import { X, ExternalLink, FileText, Loader2, ImageOff } from 'lucide-react';

type SheetMap = Record<string, string>;

// Per-endpoint module-wide caches so Ekiti and Osun maps never mix.
const cachedSheets: Record<string, SheetMap> = {};
const inflight: Record<string, Promise<SheetMap> | undefined> = {};

async function fetchSheets(endpoint: string): Promise<SheetMap> {
  if (cachedSheets[endpoint]) return cachedSheets[endpoint];
  if (!inflight[endpoint]) {
    inflight[endpoint] = fetch(endpoint)
      .then(async res => {
        if (!res.ok) throw new Error(`sheets api responded ${res.status}`);
        const body = (await res.json()) as { sheets?: SheetMap };
        cachedSheets[endpoint] = body.sheets ?? {};
        return cachedSheets[endpoint];
      })
      .finally(() => { inflight[endpoint] = undefined; });
  }
  return inflight[endpoint]!;
}

/** Returns an EC8A sheet map (pu code → image URL) from the given API route, or null while loading / on error. */
function useSheetMap(endpoint: string): { sheets: SheetMap | null; loading: boolean; error: boolean } {
  const [sheets, setSheets] = useState<SheetMap | null>(cachedSheets[endpoint] ?? null);
  const [loading, setLoading] = useState(!cachedSheets[endpoint]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchSheets(endpoint)
      .then(m => { if (alive) { setSheets(m); setError(false); setLoading(false); } })
      .catch(() => { if (alive) { setSheets({}); setError(true); setLoading(false); } });
    return () => { alive = false; };
  }, [endpoint]);

  return { sheets, loading, error };
}

/** Ekiti 2026 EC8A sheet map (pu delimiter → image URL). */
export function useEkitiSheets() { return useSheetMap('/api/ekiti-sheets'); }

/** Osun 2026 EC8A sheet map (pu code "29-…" → image URL). */
export function useOsunSheets() { return useSheetMap('/api/osun-sheets'); }

/* ─── full-screen EC8A viewer modal ─────────────────────────────────────── */
export function ResultSheetModal({ open, onClose, url, puName, puCode, formName }: {
  open: boolean; onClose: () => void; url: string; puName: string; puCode: string;
  /** INEC form name shown in the header/footer. Defaults to "EC8A" (result
      sheet); pass "EC 40G" for incident-report uploads. */
  formName?: string;
}) {
  const form = formName ?? 'EC8A';
  const docKind = form === 'EC8A' ? 'Result Sheet' : 'Incident Report';
  const [imgState, setImgState] = useState<'loading' | 'ready' | 'error'>('loading');

  // Reset the image state whenever a different sheet is shown.
  useEffect(() => { setImgState('loading'); }, [url]);

  // Lock body scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`INEC Form ${form} ${docKind.toLowerCase()} — ${puName}`}>
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl overflow-hidden border border-dim bg-card shadow-2xl">
        {/* header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-dim bg-card shrink-0">
          <div className="w-8 h-8 rounded-lg bg-accent/12 flex items-center justify-center shrink-0">
            <FileText size={15} className="text-accent" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-primary truncate">INEC Form {form} — {docKind}</p>
            <p className="text-[11px] text-muted truncate">{puName} · PU {puCode}</p>
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-secondary bg-card border border-dim hover:border-accent hover:text-accent transition-colors shrink-0"
            title="Open full-size sheet in a new tab">
            <ExternalLink size={13} /> <span className="hidden sm:inline">Full size</span>
          </a>
          <button onClick={onClose} aria-label="Close result sheet"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-card border border-transparent hover:border-dim transition-colors shrink-0">
            <X size={16} />
          </button>
        </div>

        {/* sheet image */}
        <div className="overflow-auto touch-scroll bg-black/40 min-h-[40vh] flex items-start justify-center">
          {imgState === 'loading' && (
            <div className="absolute inset-0 top-14 flex flex-col items-center justify-center gap-2.5 text-muted pointer-events-none">
              <Loader2 size={22} className="animate-spin text-accent" />
              <p className="text-xs font-semibold">Loading result sheet…</p>
            </div>
          )}
          {imgState === 'error' ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-16 px-6 text-center">
              <ImageOff size={24} className="text-muted" />
              <p className="text-sm font-bold text-primary">Could not load the result sheet image</p>
              <p className="text-xs text-muted max-w-sm">The sheet may be temporarily unavailable from the IReV cache. Try opening it directly:</p>
              <a href={url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-accent hover:underline inline-flex items-center gap-1">
                <ExternalLink size={12} /> Open sheet in a new tab
              </a>
            </div>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={url} alt={`INEC Form ${form} ${docKind.toLowerCase()} for ${puName} (PU ${puCode})`}
              onLoad={() => setImgState('ready')} onError={() => setImgState('error')}
              className={`w-full h-auto ${imgState === 'ready' ? '' : 'opacity-0'}`} />
          )}
        </div>

        {/* footer */}
        <div className="px-4 py-2.5 border-t border-dim bg-card shrink-0">
          <p className="text-[10px] text-muted leading-relaxed">
            {form === 'EC8A'
              ? 'Original polling-unit result sheet (Form EC8A) as uploaded to the INEC IReV portal and mirrored by ERAD.'
              : `Original polling-unit incident report (Form ${form}) as uploaded to the INEC IReV portal and mirrored by ERAD — filed in place of a completed Form EC8A result sheet.`}
          </p>
        </div>
      </div>
    </div>
  );
}
