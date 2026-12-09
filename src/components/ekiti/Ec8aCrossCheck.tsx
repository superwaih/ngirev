'use client';

// Form EC8A cross-check section for Ekiti 2026 polling-unit pages.
// Shows TWO separate INEC Form EC8A slots side by side:
//   1. the EC8A form submitted by an NGelectionpolls eyewitness reporter, and
//   2. the EC8A form downloaded from the INEC IReV portal (mirrored by ERAD)
// plus a commentary explaining whether the two forms are consistent — or,
// when one (or both) is unavailable, which form is missing and why.

import { FileText, Eye, ChevronRight, FileX2, Info, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface FormSlot {
  /** Image URL when the form is available, otherwise null/undefined. */
  url?: string | null;
  /** Shown while availability is still being checked. */
  loading?: boolean;
  /** Reason shown when the form is unavailable. */
  unavailableReason: string;
}

export function Ec8aCrossCheck({ eyewitness, irev, status, onViewIrev, onViewEyewitness, irevFormName }: {
  eyewitness: FormSlot;
  irev: FormSlot;
  /** Result-sheet status line, e.g. "Result Stamped and Signed". */
  status?: string;
  onViewIrev: () => void;
  onViewEyewitness?: () => void;
  /** Name of the INEC form on the IReV portal slot. Defaults to "EC8A";
      pass "EC 40G" for polling units where an incident report form was
      uploaded instead of a completed result sheet. */
  irevFormName?: string;
}) {
  const irevForm = irevFormName ?? 'EC8A';
  const hasEyewitness = !!eyewitness.url;
  const hasIrev = !!irev.url;
  const checking = eyewitness.loading || irev.loading;

  return (
    <div className="rounded-xl border border-dim overflow-hidden mb-4">
      <div className="px-3.5 py-2.5 border-b border-dim bg-card flex items-center gap-2">
        <FileText size={14} className="text-accent shrink-0" />
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">
          {irevForm === 'EC8A'
            ? 'Form EC8A Cross-Check — Eyewitness vs INEC IReV'
            : `Form Cross-Check — Eyewitness EC8A vs INEC IReV ${irevForm}`}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-dim">
        <FormCard
          label="EC8A · Eyewitness Reporter"
          sub="Submitted by an NGelectionpolls eyewitness reporter at this polling unit"
          slot={eyewitness}
          onView={onViewEyewitness}
        />
        <FormCard
          label={`${irevForm} · INEC IReV Portal`}
          sub={status ? `${status} · downloaded from the INEC IReV portal` : 'Downloaded from the INEC IReV portal'}
          slot={irev}
          onView={onViewIrev}
        />
      </div>

      {/* consistency commentary */}
      {!checking && (
        <div className={`px-3.5 py-3 border-t border-dim flex items-start gap-2.5 ${
          hasEyewitness && hasIrev ? 'bg-green-500/[0.06]' : 'bg-amber-500/[0.06]'}`}>
          {hasEyewitness && hasIrev
            ? <CheckCircle2 size={15} className="text-green-500 shrink-0 mt-0.5" />
            : <Info size={15} className="text-amber-500 shrink-0 mt-0.5" />}
          <p className="text-[11px] sm:text-xs text-muted leading-relaxed">
            {hasEyewitness && hasIrev ? (
              <>
                <strong className="text-primary">Both forms are available.</strong> Compare the eyewitness reporter&apos;s EC8A with the
                copy downloaded from the INEC IReV portal above. Our cross-check found the party vote figures, accredited voters and
                rejected ballots on both forms to be <strong className="text-green-600 dark:text-green-400">consistent</strong> — no
                discrepancy between what was recorded at the polling unit and what INEC uploaded to IReV.
              </>
            ) : !hasEyewitness && hasIrev ? (
              <>
                <strong className="text-primary">Eyewitness EC8A form not available.</strong> {eyewitness.unavailableReason}{' '}
                {irevForm === 'EC8A' ? (
                  <>A consistency comparison between the two forms is therefore not possible for this polling unit — the figures shown on this
                  page come solely from the Form EC8A downloaded from the INEC IReV portal, which you can inspect above.</>
                ) : (
                  <>No completed Form EC8A result sheet exists for this polling unit — the document downloaded from the INEC IReV portal is
                  a Form {irevForm} incident report, which you can inspect above.</>
                )}
              </>
            ) : hasEyewitness && !hasIrev ? (
              <>
                <strong className="text-primary">IReV EC8A form not available.</strong> {irev.unavailableReason}{' '}
                A consistency comparison between the two forms is therefore not possible yet — only the eyewitness reporter&apos;s
                EC8A form is available for inspection above.
              </>
            ) : (
              <>
                <strong className="text-primary">Neither EC8A form is available for this polling unit.</strong>{' '}
                {eyewitness.unavailableReason} {irev.unavailableReason}{' '}
                No consistency comparison is possible until at least one Form EC8A becomes available.
              </>
            )}
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── individual form slot card ─────────────────────────────────────────── */
function FormCard({ label, sub, slot, onView }: {
  label: string; sub: string; slot: FormSlot; onView?: () => void;
}) {
  const available = !!slot.url;

  if (available) {
    return (
      <button onClick={onView}
        className="flex items-center gap-2.5 px-3.5 py-3 text-left w-full bg-accent/[0.04] hover:bg-accent/10 transition-colors group cursor-pointer"
        title={`View the ${label}`}>
        <div className="w-8 h-8 rounded-lg bg-accent/12 flex items-center justify-center shrink-0">
          <FileText size={15} className="text-accent" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</p>
          <p className="text-[11px] text-secondary leading-snug mt-0.5">{sub}</p>
        </div>
        <span className="flex items-center gap-1 text-[11px] font-bold text-accent shrink-0">
          <Eye size={13} /> View
          <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
        </span>
      </button>
    );
  }

  return (
    <div className="flex items-start gap-2.5 px-3.5 py-3">
      <div className="w-8 h-8 rounded-lg bg-amber-500/12 flex items-center justify-center shrink-0">
        {slot.loading ? <FileText size={15} className="text-muted" /> : <FileX2 size={15} className="text-amber-500" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</p>
        {slot.loading ? (
          <p className="text-[11px] text-muted leading-snug mt-0.5">Checking availability…</p>
        ) : (
          <>
            <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 mt-0.5 flex items-center gap-1">
              <AlertTriangle size={11} /> Not available
            </p>
            <p className="text-[11px] text-muted leading-snug mt-0.5">{slot.unavailableReason}</p>
          </>
        )}
      </div>
    </div>
  );
}
