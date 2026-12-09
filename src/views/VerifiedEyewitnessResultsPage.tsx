'use client';

/**
 * VerifiedEyewitnessResultsPage
 *
 * Public page showing only approved EC8A aggregate totals and approved
 * EC8A/BVAS evidence submitted by eyewitness volunteers.
 *
 * Safety invariant: only fields in the PublicApprovedResult / PublicApprovedEvidence
 * safe types are ever rendered — reporter, reviewer, contact and payment
 * identity fields are explicitly excluded via the safe type mapping.
 *
 * Data source: GET /api/trusted-results/public?electionId=<optional>
 * Media:       /api/trusted-results/media/<mediaId>
 */

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck, ChevronRight, ChevronLeft, Loader2, AlertCircle,
  FileText, Cpu, BarChart3, MapPin, CheckCircle2, RefreshCw,
  AlertTriangle, ChevronDown, Image as ImageIcon, X, Info,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

// ─── Safe public types (never include reporter/reviewer/contact/payment) ──────

/** Safe aggregate EC8A totals for one election as returned by the public API. */
interface PublicApprovedResult {
  electionId: string;
  electionName: string;
  electionType: string;
  electionDate: string;
  state: string;
  totalApprovedPUs: number;
  totalAccredited: number;
  totalValidVotes: number;
  totalRejected: number;
  totalVotesCast: number;
  partyTotals: Record<string, number>;
  pollingUnits: PublicApprovedPU[];
}

/** Safe per-PU record. */
interface PublicApprovedPU {
  puId: string;
  puCode: string;
  puName: string;
  ward: string | null;
  lga: string | null;
  state: string;
  accredited: number | null;
  votesCast: number | null;
  validVotes: number | null;
  rejectedVotes: number | null;
  partyVotes: Record<string, number> | null;
  capturedAt: string | null;
  evidence: PublicApprovedEvidence[];
}

/** Safe evidence entry — no reporter/reviewer identity. */
interface PublicApprovedEvidence {
  evidenceId: string;
  formType: 'EC8A' | 'BVAS';
  mediaId: string | null;
  capturedAt: string | null;
}

/** Raw shape returned by the API — we map it to the safe types above. */
type ApiElection = Record<string, unknown>;
type ApiPU = Record<string, unknown>;
type ApiEvidence = Record<string, unknown>;

// ─── Safe mapping helpers ─────────────────────────────────────────────────────

function mapEvidence(raw: ApiEvidence): PublicApprovedEvidence {
  return {
    evidenceId: String(raw.evidenceId ?? raw.id ?? ''),
    formType: (raw.formType === 'BVAS' ? 'BVAS' : 'EC8A') as 'EC8A' | 'BVAS',
    mediaId: raw.mediaId != null ? String(raw.mediaId) : null,
    capturedAt: raw.capturedAt != null ? String(raw.capturedAt) : null,
  };
}

function mapPU(raw: ApiPU): PublicApprovedPU {
  const rawEvidence = Array.isArray(raw.evidence) ? (raw.evidence as ApiEvidence[]) : [];
  return {
    puId: String(raw.puId ?? raw.id ?? ''),
    puCode: String(raw.puCode ?? ''),
    puName: String(raw.puName ?? raw.name ?? ''),
    ward: raw.ward != null ? String(raw.ward) : null,
    lga: raw.lga != null ? String(raw.lga) : null,
    state: String(raw.state ?? ''),
    accredited: raw.accredited != null ? Number(raw.accredited) : null,
    votesCast: raw.votesCast != null ? Number(raw.votesCast) : null,
    validVotes: raw.validVotes != null ? Number(raw.validVotes) : null,
    rejectedVotes: raw.rejectedVotes != null ? Number(raw.rejectedVotes) : null,
    partyVotes: raw.partyVotes != null && typeof raw.partyVotes === 'object'
      ? Object.fromEntries(
          Object.entries(raw.partyVotes as Record<string, unknown>).map(([k, v]) => [k, Number(v)])
        )
      : null,
    capturedAt: raw.capturedAt != null ? String(raw.capturedAt) : null,
    evidence: rawEvidence.map(mapEvidence),
  };
}

function mapElection(raw: ApiElection): PublicApprovedResult {
  const rawPUs = Array.isArray(raw.pollingUnits) ? (raw.pollingUnits as ApiPU[]) : [];
  return {
    electionId: String(raw.electionId ?? raw.id ?? ''),
    electionName: String(raw.electionName ?? raw.name ?? ''),
    electionType: String(raw.electionType ?? raw.type ?? ''),
    electionDate: String(raw.electionDate ?? ''),
    state: String(raw.state ?? ''),
    totalApprovedPUs: Number(raw.totalApprovedPUs ?? 0),
    totalAccredited: Number(raw.totalAccredited ?? 0),
    totalValidVotes: Number(raw.totalValidVotes ?? 0),
    totalRejected: Number(raw.totalRejected ?? 0),
    totalVotesCast: Number(raw.totalVotesCast ?? 0),
    partyTotals: raw.partyTotals != null && typeof raw.partyTotals === 'object'
      ? Object.fromEntries(
          Object.entries(raw.partyTotals as Record<string, unknown>).map(([k, v]) => [k, Number(v)])
        )
      : {},
    pollingUnits: rawPUs.map(mapPU),
  };
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

const fmt = (n: number | null | undefined) =>
  n != null ? n.toLocaleString('en-NG') : '—';

const pct = (v: number, total: number) =>
  total > 0 ? ((v / total) * 100).toFixed(1) + '%' : '—';

function fmtDate(iso: string | null | undefined) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-NG', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  } catch {
    return iso;
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Colour chip or text fallback for a party code */
function PartyChip({ code }: { code: string }) {
  const PARTY_COLORS: Record<string, string> = {
    APC: '#16a34a', PDP: '#ef4444', LP: '#4169E1', NNPP: '#f59e0b',
    ADC: '#9333ea', SDP: '#0891b2', YPP: '#db2777', APM: '#78716c',
  };
  const color = PARTY_COLORS[code] ?? '#6b7280';
  return (
    <span
      className="inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-black text-white"
      style={{ background: color }}
    >
      {code}
    </span>
  );
}

/** Evidence image viewer with lazy load and fallback */
function EvidenceImage({ mediaId, label }: { mediaId: string; label: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [open, setOpen] = useState(false);
  const src = `/api/trusted-results/media/${encodeURIComponent(mediaId)}`;

  return (
    <>
      <button
        type="button"
        className="flex items-center gap-2 px-3 py-2 rounded-lg border border-default hover:border-accent/40 hover:bg-accent/5 transition-all text-xs font-medium text-secondary hover:text-primary"
        onClick={() => { setOpen(true); setState('loading'); }}
        aria-label={`View ${label} image`}
      >
        <ImageIcon size={13} className="text-accent" />
        View {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${label} evidence image`}
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-w-2xl w-full bg-card rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-default">
              <span className="text-sm font-semibold text-primary">{label}</span>
              <button
                type="button"
                className="p-1.5 rounded-lg hover:bg-dim text-muted hover:text-primary transition-colors"
                onClick={() => setOpen(false)}
                aria-label="Close image viewer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative min-h-[200px] flex items-center justify-center bg-dim p-4">
              {state === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 size={28} className="animate-spin text-accent" />
                </div>
              )}
              {state === 'error' ? (
                <div className="flex flex-col items-center gap-2 text-muted text-sm py-8">
                  <AlertCircle size={24} className="text-red-500" />
                  <span>Image could not be loaded</span>
                </div>
              ) : (
                <img
                  src={src}
                  alt={label}
                  className="max-h-[70vh] w-auto rounded-lg object-contain"
                    style={{ opacity: state === 'loading' ? 0 : 1 }}
                  onLoad={() => setState('loaded')}
                  onError={() => setState('error')}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Single PU detail card — drilled into from an election view */
function PUDetailCard({ pu, onBack }: { pu: PublicApprovedPU; onBack: () => void }) {
  const partyEntries = pu.partyVotes
    ? Object.entries(pu.partyVotes).sort((a, b) => b[1] - a[1])
    : [];
  const topVotes = partyEntries[0]?.[1] ?? 0;

  return (
    <div className="rounded-2xl border border-default bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-default">
        <button
          type="button"
          onClick={onBack}
          className="p-1.5 rounded-lg hover:bg-dim text-muted hover:text-primary transition-colors"
          aria-label="Back to polling units list"
        >
          <ChevronLeft size={16} />
        </button>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-primary truncate">{pu.puName}</h3>
          <p className="text-xs text-muted">
            {[pu.puCode, pu.ward, pu.lga].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span className="shrink-0 px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 text-[10px] font-bold border border-green-500/20">
          ✓ Approved
        </span>
      </div>

      <div className="p-5 space-y-5">
        {/* Stats grid */}
        {pu.accredited != null && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Accredited Voters', value: fmt(pu.accredited) },
              { label: 'Votes Cast', value: fmt(pu.votesCast) },
              { label: 'Valid Votes', value: fmt(pu.validVotes) },
              { label: 'Rejected Votes', value: fmt(pu.rejectedVotes) },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl border border-default bg-surface p-3">
                <p className="text-[10px] text-muted uppercase tracking-wide mb-1">{label}</p>
                <p className="text-lg font-bold text-primary">{value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Party votes */}
        {partyEntries.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-muted mb-3">
              Party Vote Distribution
            </h4>
            <div className="space-y-2">
              {partyEntries.map(([code, votes]) => (
                <div key={code} className="flex items-center gap-3">
                  <PartyChip code={code} />
                  <div className="flex-1 min-w-0">
                    <div className="h-2 rounded-full bg-dim overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-accent transition-all"
                        style={{ width: topVotes > 0 ? `${(votes / topVotes) * 100}%` : '0%' }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary tabular-nums shrink-0">
                    {fmt(votes)}
                  </span>
                  {pu.validVotes != null && pu.validVotes > 0 && (
                    <span className="text-xs text-muted tabular-nums shrink-0 w-12 text-right">
                      {pct(votes, pu.validVotes)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Evidence */}
        {pu.evidence.length > 0 && (
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-muted mb-3">
              Approved Evidence
            </h4>
            <div className="flex flex-wrap gap-2">
              {pu.evidence.map((ev) => (
                ev.mediaId ? (
                  <EvidenceImage
                    key={ev.evidenceId}
                    mediaId={ev.mediaId}
                    label={ev.formType === 'BVAS' ? 'BVAS Machine' : 'EC8A Result Form'}
                  />
                ) : (
                  <span
                    key={ev.evidenceId}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dim text-xs text-muted"
                  >
                    {ev.formType === 'BVAS' ? <Cpu size={12} /> : <FileText size={12} />}
                    {ev.formType} — no image
                  </span>
                )
              ))}
            </div>
            {pu.capturedAt && (
              <p className="mt-2 text-[11px] text-muted">
                Captured: {fmtDate(pu.capturedAt)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Election card with drill-down into polling units */
function ElectionCard({ election }: { election: PublicApprovedResult }) {
  const [expanded, setExpanded] = useState(false);
  const [selectedPU, setSelectedPU] = useState<PublicApprovedPU | null>(null);

  const partyEntries = Object.entries(election.partyTotals).sort((a, b) => b[1] - a[1]);
  const topVotes = partyEntries[0]?.[1] ?? 0;

  return (
    <article className="rounded-2xl border border-default bg-card overflow-hidden">
      {/* Election header */}
      <div className="px-5 py-4 border-b border-default">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-accent">
                {election.electionType}
              </span>
            </div>
            <h2 className="text-base font-bold text-primary leading-tight">{election.electionName}</h2>
            <div className="flex items-center gap-3 mt-1.5 flex-wrap">
              <span className="flex items-center gap-1 text-xs text-muted">
                <MapPin size={11} /> {election.state}
              </span>
              <span className="text-xs text-muted">
                {fmtDate(election.electionDate)}
              </span>
              <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-medium">
                <CheckCircle2 size={11} />
                {fmt(election.totalApprovedPUs)} PUs approved
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Aggregate stats */}
      <div className="px-5 py-4 border-b border-default">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Accredited', value: fmt(election.totalAccredited) },
            { label: 'Votes Cast', value: fmt(election.totalVotesCast) },
            { label: 'Valid Votes', value: fmt(election.totalValidVotes) },
            { label: 'Rejected', value: fmt(election.totalRejected) },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl border border-default bg-surface p-3">
              <p className="text-[10px] text-muted uppercase tracking-wide mb-1">{label}</p>
              <p className="text-base font-bold text-primary">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Party totals */}
      {partyEntries.length > 0 && (
        <div className="px-5 py-4 border-b border-default">
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted mb-3 flex items-center gap-1.5">
            <BarChart3 size={12} /> Party Totals
          </h3>
          <div className="space-y-2">
            {partyEntries.slice(0, 8).map(([code, votes]) => (
              <div key={code} className="flex items-center gap-3">
                <PartyChip code={code} />
                <div className="flex-1 min-w-0">
                  <div className="h-2 rounded-full bg-dim overflow-hidden">
                    <div
                      className="h-2 rounded-full bg-accent transition-all"
                      style={{ width: topVotes > 0 ? `${(votes / topVotes) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
                <span className="text-sm font-bold text-primary tabular-nums shrink-0">
                  {fmt(votes)}
                </span>
                {election.totalValidVotes > 0 && (
                  <span className="text-xs text-muted tabular-nums shrink-0 w-12 text-right">
                    {pct(votes, election.totalValidVotes)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Polling unit drill-down */}
      {election.pollingUnits.length > 0 && (
        <div className="px-5 py-4">
          <button
            type="button"
            className="flex items-center gap-2 text-xs font-semibold text-accent hover:text-accent/80 transition-colors mb-3"
            onClick={() => { setExpanded(e => !e); setSelectedPU(null); }}
            aria-expanded={expanded}
          >
            <ChevronDown
              size={14}
              className={`transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
            {expanded ? 'Hide' : 'Show'} {election.pollingUnits.length} polling unit
            {election.pollingUnits.length !== 1 ? 's' : ''}
          </button>

          {expanded && (
            <div>
              {selectedPU ? (
                <PUDetailCard pu={selectedPU} onBack={() => setSelectedPU(null)} />
              ) : (
                <div className="rounded-xl border border-default overflow-hidden">
                  <table className="w-full text-xs" role="table" aria-label="Polling units">
                    <thead>
                      <tr className="border-b border-default bg-surface">
                        <th className="text-left px-3 py-2 font-semibold text-muted">Polling Unit</th>
                        <th className="text-left px-3 py-2 font-semibold text-muted hidden sm:table-cell">LGA / Ward</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted">Accredited</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted hidden sm:table-cell">Valid</th>
                        <th className="text-right px-3 py-2 font-semibold text-muted">Evidence</th>
                        <th className="sr-only">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {election.pollingUnits.map((pu) => (
                        <tr
                          key={pu.puId}
                          className="border-b border-dim last:border-0 hover:bg-surface/60 transition-colors"
                        >
                          <td className="px-3 py-2.5">
                            <p className="font-medium text-primary">{pu.puName}</p>
                            <p className="text-[10px] text-muted">{pu.puCode}</p>
                          </td>
                          <td className="px-3 py-2.5 hidden sm:table-cell text-muted">
                            {[pu.lga, pu.ward].filter(Boolean).join(' / ') || '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-medium text-primary tabular-nums">
                            {fmt(pu.accredited)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-medium text-primary tabular-nums hidden sm:table-cell">
                            {fmt(pu.validVotes)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span className="text-[10px] text-muted">
                              {pu.evidence.length}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent/10 text-accent text-[11px] font-semibold hover:bg-accent/20 transition-colors ml-auto"
                              onClick={() => setSelectedPU(pu)}
                              aria-label={`Open ${pu.puName} result`}
                            >
                              View <ChevronRight size={11} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

// ─── Disclaimer banner ────────────────────────────────────────────────────────

function DisclaimerBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div
      role="note"
      className="rounded-xl border border-amber-400/40 bg-amber-400/8 px-4 py-3 flex items-start gap-3"
    >
      <AlertTriangle size={16} className="text-amber-500 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-0.5">
          Unofficial Eyewitness Evidence
        </p>
        <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 leading-relaxed">
          These results are compiled from EC8A forms and BVAS evidence submitted by
          trained eyewitness volunteers and approved by platform reviewers.
          They are <strong>not</strong> official INEC results. The Independent National Electoral
          Commission (INEC) remains the sole authority for official Nigerian election results.
          Figures shown are aggregated from approved volunteer submissions only and may
          not represent complete polling unit coverage.
        </p>
      </div>
      <button
        type="button"
        className="p-1 rounded-lg hover:bg-amber-400/20 text-amber-600 dark:text-amber-400 transition-colors shrink-0"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss disclaimer"
      >
        <X size={14} />
      </button>
    </div>
  );
}

// ─── Main page component ──────────────────────────────────────────────────────

export default function VerifiedEyewitnessResultsPage() {
  const [results, setResults] = useState<PublicApprovedResult[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'empty' | 'loaded'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [filterElectionId, setFilterElectionId] = useState('');

  const loadResults = useCallback(async (electionId?: string) => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const url = electionId
        ? `/api/trusted-results/public?electionId=${encodeURIComponent(electionId)}`
        : '/api/trusted-results/public';

      const res = await fetch(url);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
      }
      const json = await res.json() as unknown;

      // Accept { elections: [...] } or plain array
      const raw: ApiElection[] = Array.isArray(json)
        ? json
        : Array.isArray((json as { elections?: ApiElection[] }).elections)
          ? (json as { elections: ApiElection[] }).elections
          : [];

      const mapped = raw.map(mapElection);
      setResults(mapped);
      setStatus(mapped.length === 0 ? 'empty' : 'loaded');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load results';
      setErrorMsg(message);
      setStatus('error');
    }
  }, []);

  // Load on mount
  useEffect(() => {
    loadResults();
  }, [loadResults]);

  function handleFilter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    loadResults(filterElectionId.trim() || undefined);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Navbar />

      <main className="flex-1">
        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
          <div className="rounded-2xl border border-default bg-card px-6 sm:px-8 py-8">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1.5 text-[11px] text-muted mb-4" aria-label="Breadcrumb">
              <Link href="/results" className="hover:text-primary transition-colors">
                Election Results
              </Link>
              <ChevronRight size={11} />
              <span className="text-primary font-medium">Verified Eyewitness Results</span>
            </nav>

            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} className="text-green-600 dark:text-green-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-accent mb-1">
                  Public Evidence · Approved EC8A &amp; BVAS
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary leading-tight">
                  Verified Eyewitness Results
                </h1>
              </div>
            </div>

            <p className="text-sm text-muted max-w-2xl mb-5">
              Approved EC8A aggregate vote totals and supporting BVAS evidence submitted
              by trained eyewitness volunteers across Nigeria and reviewed by platform
              administrators. Drill into any election to see polling-unit level data.
            </p>

            <DisclaimerBanner />
          </div>
        </section>

        {/* ── Filter ────────────────────────────────────────────────────────── */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pb-4">
          <form
            onSubmit={handleFilter}
            className="flex items-center gap-3 flex-wrap"
            role="search"
            aria-label="Filter by election"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0 max-w-xs rounded-xl border border-default bg-card px-3 py-2">
              <Info size={13} className="text-muted shrink-0" />
              <input
                type="text"
                value={filterElectionId}
                onChange={(e) => setFilterElectionId(e.target.value)}
                placeholder="Filter by election ID (optional)"
                className="flex-1 bg-transparent text-sm text-primary placeholder:text-muted outline-none min-w-0"
                aria-label="Election ID filter"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading'}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent/90 disabled:opacity-60 transition-colors"
            >
              {status === 'loading'
                ? <Loader2 size={14} className="animate-spin" />
                : <ChevronRight size={14} />
              }
              Filter
            </button>
            {filterElectionId && (
              <button
                type="button"
                onClick={() => { setFilterElectionId(''); loadResults(); }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-default text-sm text-muted hover:text-primary hover:border-default transition-colors"
              >
                <X size={13} /> Clear
              </button>
            )}
          </form>
        </section>

        {/* ── Content ───────────────────────────────────────────────────────── */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-4">

          {/* Loading */}
          {status === 'loading' && (
            <div
              className="flex flex-col items-center justify-center py-20 gap-3"
              role="status"
              aria-live="polite"
              aria-label="Loading approved results"
            >
              <Loader2 size={32} className="animate-spin text-accent" />
              <p className="text-sm text-muted">Loading approved results…</p>
            </div>
          )}

          {/* Error */}
          {status === 'error' && (
            <div
              className="rounded-2xl border border-red-400/30 bg-red-400/5 px-6 py-8 flex flex-col items-center gap-4 text-center"
              role="alert"
              aria-live="assertive"
            >
              <AlertCircle size={32} className="text-red-500" />
              <div>
                <p className="text-base font-bold text-primary mb-1">Failed to load results</p>
                <p className="text-sm text-muted">{errorMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => loadResults(filterElectionId.trim() || undefined)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent/90 transition-colors"
              >
                <RefreshCw size={14} /> Try again
              </button>
            </div>
          )}

          {/* Empty */}
          {status === 'empty' && (
            <div
              className="rounded-2xl border border-default bg-card px-6 py-16 flex flex-col items-center gap-3 text-center"
              role="status"
              aria-live="polite"
            >
              <ShieldCheck size={36} className="text-muted" />
              <p className="text-base font-bold text-primary">No approved results yet</p>
              <p className="text-sm text-muted max-w-sm">
                Eyewitness-submitted EC8A results that have been reviewed and approved will
                appear here. Check back after election day.
              </p>
            </div>
          )}

          {/* Loaded */}
          {status === 'loaded' && results.map((election) => (
            <ElectionCard key={election.electionId} election={election} />
          ))}
        </section>
      </main>

      <Footer />
    </div>
  );
}
