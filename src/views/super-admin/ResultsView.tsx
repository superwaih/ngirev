'use client';

/**
 * ResultsView — shared Administrator / Super-Admin review UI (Task #35)
 *
 * Role is inferred from the current pathname:
 *   /administrator/…  → role = "administrator"
 *   anything else     → role = "super-admin"
 *
 * All mutations hit the /api/trusted-results admin APIs rather than
 * mutating SuperAdminContext directly.  The component bootstraps a
 * signed server session header on first render.
 *
 * Automatic approval / publication is intentionally absent.
 * Reject requires a controlled reason code + optional free-text note.
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import {
  BarChart3, ArrowLeft, MapPin, Building2, Landmark, Vote, Users,
  CheckCircle2, AlertTriangle, Clock, FileText, Check, X, Send,
  ChevronDown, ShieldCheck, Layers, Info, Hash, Eye, ScanLine,
  Monitor, BadgeCheck, FileWarning, Globe, ZoomIn, ZoomOut,
  DollarSign, CreditCard, RefreshCw, WifiOff, Shield,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, StatGrid, Avatar, EmptyState, Modal, type Stat,
} from '@/components/super-admin/ui';
import {
  RESULT_PARTIES, PARTY_COLOR, subTotal, IREV_EC8A,
  type PuResult, type EyewitnessSubmission, type SubmissionDoc,
  type DocType, type PuResultStatus, type IrevRecord, type PayoutItem,
} from '@/data/superAdminMock';

/* ─── API layer ──────────────────────────────────────────────────────────── */

/** Thin same-origin fetch wrapper. Authorization comes from the HttpOnly cookie. */
async function adminFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
}

type AdminRow = Record<string, unknown>;

export function mapAdminRows(rows: AdminRow[]): PuResult[] {
  const groups = new Map<string, PuResult>();
  for (const row of rows) {
    const puId = String(row.polling_unit_id ?? '');
    const electionId = String(row.election_id ?? '');
    const groupKey = `${electionId}::${puId}`;
    let pu = groups.get(groupKey);
    if (!pu) {
      pu = {
        id: groupKey,
        election: String(row.election_name ?? ''),
        electionType: String(row.election_type ?? 'Gubernatorial') as PuResult['electionType'],
        electionStatus: 'Ongoing',
        state: String(row.state ?? ''),
        lga: String(row.lga ?? ''),
        ward: String(row.ward ?? ''),
        puCode: String(row.pu_code ?? ''),
        puName: String(row.pu_name ?? ''),
        registered: Number(row.registered_voters ?? 0),
        accredited: 0,
        validVotes: 0,
        rejectedVotes: 0,
        discrepancy: false,
        lastUpdated: String(row.updated_at ?? row.created_at ?? ''),
        status: 'pending',
        submissions: [],
      };
      groups.set(groupKey, pu);
    }
    const rawVotes = row.party_votes && typeof row.party_votes === 'object'
      ? row.party_votes as Record<string, unknown> : {};
    const media = Array.isArray(row.media) ? row.media : [];
    const documents = media.flatMap((item): SubmissionDoc[] => {
      const entry: Record<string, unknown> = item && typeof item === 'object'
        ? item as Record<string, unknown>
        : { id: item };
      const rawType = String(entry.evidence_type ?? entry.form_type ?? entry.type ?? '').toUpperCase();
      if (rawType !== 'EC8A' && rawType !== 'BVAS') return [];
      const type = rawType as DocType;
      const mediaId = String(entry.id ?? entry.media_id ?? '');
      if (!mediaId) return [];
      return [{
        type,
        label: type === 'EC8A' ? 'INEC EC8A Form' : 'BVAS Accreditation Screen',
        fileName: mediaId,
        caption: `${type} evidence for ${String(row.pu_code ?? '')}`,
        image: '',
      }];
    }).sort((a, b) => a.type === b.type ? 0 : a.type === 'EC8A' ? -1 : 1);
    pu.submissions.push({
      id: String(row.id ?? ''),
      reporter: `Eyewitness ${String(row.reporter_id ?? '').slice(0, 8)}`,
      reporterId: String(row.reporter_id ?? ''),
      submittedAt: String(row.created_at ?? ''),
      accredited: Number(row.accredited_voters ?? 0),
      rejectedBallots: Number(row.rejected_votes ?? 0),
      votes: {
        APC: Number(rawVotes.APC ?? 0),
        PDP: Number(rawVotes.PDP ?? 0),
        LP: Number(rawVotes.LP ?? 0),
        NNPP: Number(rawVotes.NNPP ?? 0),
      },
      documents,
      status: row.status === 'approved' ? 'verified'
        : row.status === 'rejected' ? 'rejected' : 'pending',
    });
    pu.accredited = Number(row.accredited_voters ?? 0);
    pu.validVotes = Number(row.valid_votes ?? 0);
    pu.rejectedVotes = Number(row.rejected_votes ?? 0);
  }
  for (const pu of groups.values()) {
    pu.status = pu.submissions.some(s => s.status === 'pending') ? 'pending'
      : pu.submissions.some(s => s.status === 'verified') ? 'verified' : 'pending';
  }
  return Array.from(groups.values());
}

function mapRedemptions(rows: AdminRow[]): PayoutItem[] {
  return rows.map(row => ({
    id: String(row.id ?? ''),
    recipient: `Eyewitness ${String(row.user_id ?? '').slice(0, 8)}`,
    recipientType: 'Eyewitness Reporter',
    email: '',
    account: 'Manual processing',
    location: 'Not disclosed',
    points: Number(row.points ?? 0),
    amount: Number(row.naira_value ?? 0),
    method: 'Manual admin payment',
    status: row.status === 'pending' ? 'requested'
      : row.status === 'paid' ? 'disbursed' : row.status as PayoutItem['status'],
    requestedDate: String(row.created_at ?? ''),
    note: row.admin_note ? String(row.admin_note) : undefined,
    processedDate: row.status === 'paid' || row.status === 'rejected'
      ? String(row.updated_at ?? '') : undefined,
  }));
}

async function fetchAdminResults(): Promise<{ results: PuResult[]; payouts: PayoutItem[] }> {
  const res = await adminFetch('/api/trusted-results/admin');
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Admin API failed (${res.status})`);
  return {
    results: mapAdminRows(body.submissions ?? []),
    payouts: mapRedemptions(body.redemptions ?? []),
  };
}

/** POST /api/trusted-results/submissions/{id}/review */
async function postReview(
  submissionId: string,
  decision: 'approved' | 'rejected',
  reasonCode?: string,
  note?: string,
): Promise<{ ok: boolean; idempotent?: boolean; conflict?: string; error?: string }> {
  try {
    const res = await adminFetch(
      `/api/trusted-results/submissions/${submissionId}/review`,
      {
        method: 'POST',
        body: JSON.stringify({ decision, reasonCode, note }),
      },
    );
    const body = await res.json().catch(() => ({}));
    if (res.status === 409) return { ok: false, conflict: body.conflict ?? 'EC8A duplicate conflict' };
    if (res.status === 200 && body.idempotent) return { ok: true, idempotent: true };
    return { ok: res.ok, error: body.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

/** PATCH /api/trusted-results/redemptions/{id} */
async function patchPayout(
  payoutId: string,
  status: PayoutItem['status'],
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await adminFetch(
      `/api/trusted-results/redemptions/${payoutId}`,
      { method: 'PATCH', body: JSON.stringify({
        status: status === 'disbursed' ? 'paid' : status,
      }) },
    );
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, error: body.error };
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

/** GET /api/trusted-results/media/{mediaId} — resolved URL for zoomable evidence. */
function mediaUrl(mediaId: string): string {
  return `/api/trusted-results/media/${encodeURIComponent(mediaId)}`;
}

/* ─── Reject reason codes (controlled vocabulary) ───────────────────────── */
export const REJECT_REASONS: { code: string; label: string }[] = [
  { code: 'blurry_image',      label: 'Document is illegible or incomplete' },
  { code: 'wrong_pu',          label: 'Evidence belongs to a different polling unit' },
  { code: 'wrong_election',    label: 'Evidence belongs to a different election' },
  { code: 'tampered',          label: 'Suspected altered or manipulated evidence' },
  { code: 'incomplete_fields', label: 'Required EC8A fields are incomplete' },
  { code: 'duplicate',         label: 'Duplicate submission' },
  { code: 'other',             label: 'Other (describe in note)' },
];

/* ─── Local helpers (no API mutations) ──────────────────────────────────── */

const activeSubs = (pu: PuResult) => pu.submissions.filter(s => s.status !== 'rejected');

function subsIdentical(subs: EyewitnessSubmission[]): boolean {
  if (subs.length < 2) return subs.length === 1;
  const first = subs[0];
  return subs.every(s =>
    RESULT_PARTIES.every(p => s.votes[p] === first.votes[p]) &&
    s.accredited === first.accredited &&
    s.rejectedBallots === first.rejectedBallots,
  );
}

function irevMismatches(s: EyewitnessSubmission, irev: IrevRecord): string[] {
  const out: string[] = [];
  for (const p of RESULT_PARTIES) {
    if (s.votes[p] !== irev.votes[p])
      out.push(`${p}: reporter ${s.votes[p].toLocaleString()} vs IReV ${irev.votes[p].toLocaleString()}`);
  }
  if (s.accredited !== irev.accredited)
    out.push(`Accredited: reporter ${s.accredited.toLocaleString()} vs IReV ${irev.accredited.toLocaleString()}`);
  if (s.rejectedBallots !== irev.rejectedBallots)
    out.push(`Rejected ballots: reporter ${s.rejectedBallots} vs IReV ${irev.rejectedBallots}`);
  return out;
}

const DOC_ICON: Record<DocType, typeof Monitor> = { BVAS: Monitor, EC8A: ScanLine };
export const PU_STATUS_META: Record<PuResultStatus, { label: string; cls: string; icon: typeof Clock }> = {
  pending:   { label: 'Pending review', cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25',  icon: Clock },
  verified:  { label: 'Verified',       cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25',  icon: CheckCircle2 },
  published: { label: 'Published',      cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25',      icon: Send },
};

const SUB_STATUS_META = {
  pending:  { label: 'Pending',  cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  verified: { label: 'Approved', cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  rejected: { label: 'Rejected', cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
} as const;

const PAYOUT_STATUS_META: Record<PayoutItem['status'], { label: string; cls: string }> = {
  requested: { label: 'Pending',    cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  approved:  { label: 'Approved',   cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  disbursed: { label: 'Paid out',   cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  rejected:  { label: 'Rejected',   cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

/** Effective polling-unit status — published is sticky, else derived from submissions. */
export function puStatus(pu: PuResult): PuResultStatus {
  if (pu.status === 'published') return 'published';
  if (pu.submissions.some(s => s.status === 'pending')) return 'pending';
  if (pu.submissions.some(s => s.status === 'verified')) return 'verified';
  return 'pending';
}

/* ─── Root view ─────────────────────────────────────────────────────────── */

export default function ResultsView() {
  const pathname = usePathname() ?? '';
  const role: 'administrator' | 'super-admin' = pathname.startsWith('/administrator')
    ? 'administrator'
    : 'super-admin';

  // ── Local state ──────────────────────────────────────────────────────────
  const [puResults, setPuResults]   = useState<PuResult[]>([]);
  const [payouts, setPayouts]       = useState<PayoutItem[]>([]);
  const [loading, setLoading]       = useState(true);
  const [apiError, setApiError]     = useState<string | null>(null);

  // Filters
  const [tab, setTab]     = useState<'pending' | 'published' | 'payouts'>('pending');
  const [electionF, setElectionF] = useState('all');
  const [typeF, setTypeF]   = useState('all');
  const [stateF, setStateF] = useState('all');
  const [lgaF, setLgaF]     = useState('all');
  const [wardF, setWardF]   = useState('all');
  const [reporterF, setReporterF] = useState('');
  const [statusF, setStatusF] = useState<'all' | 'pending' | 'verified' | 'published'>('all');

  const [openId, setOpenId] = useState<string | null>(null);
  const selected = puResults.find(p => p.id === openId) ?? null;

  // ── Load data (session is established by /admin-login) ──────────────────
  useEffect(() => {
    async function load() {
      setLoading(true);
      setApiError(null);
      const data = await fetchAdminResults();
      setPuResults(data.results);
      setPayouts(data.payouts);
      setLoading(false);
    }
    load().catch(error => {
      setApiError(error instanceof Error ? error.message : 'Failed to load results');
      setLoading(false);
    });
  }, []);

  // ── Derived filter options ────────────────────────────────────────────────
  const elections = useMemo(() => Array.from(new Set(puResults.map(p => p.election))).sort(), [puResults]);
  const types     = useMemo(() => Array.from(new Set(puResults.map(p => p.electionType))).sort(), [puResults]);
  const states    = useMemo(() => Array.from(new Set(puResults.map(p => p.state))).sort(), [puResults]);
  const lgas      = useMemo(() =>
    Array.from(new Set(puResults.filter(p => stateF === 'all' || p.state === stateF).map(p => p.lga))).sort(),
    [puResults, stateF]);
  const wards     = useMemo(() =>
    Array.from(new Set(puResults.filter(p =>
      (stateF === 'all' || p.state === stateF) && (lgaF === 'all' || p.lga === lgaF),
    ).map(p => p.ward))).sort(),
    [puResults, stateF, lgaF]);

  const shown = useMemo(() => puResults.filter(p => {
    const st = puStatus(p);
    if (tab === 'published' && st !== 'published') return false;
    if (tab === 'pending'   && st === 'published') return false;
    if (electionF !== 'all' && p.election !== electionF) return false;
    if (typeF !== 'all' && p.electionType !== typeF) return false;
    if (stateF !== 'all' && p.state !== stateF) return false;
    if (lgaF !== 'all' && p.lga !== lgaF) return false;
    if (wardF !== 'all' && p.ward !== wardF) return false;
    if (statusF !== 'all' && st !== statusF) return false;
    if (reporterF.trim()) {
      const q = reporterF.trim().toLowerCase();
      if (!p.submissions.some(s =>
        s.reporter.toLowerCase().includes(q) || s.reporterId.toLowerCase().includes(q),
      )) return false;
    }
    return true;
  }), [puResults, tab, electionF, typeF, stateF, lgaF, wardF, statusF, reporterF]);

  // ── Stats ─────────────────────────────────────────────────────────────────
  const pendingCount     = puResults.filter(p => puStatus(p) === 'pending').length;
  const verifiedCount    = puResults.filter(p => puStatus(p) === 'verified').length;
  const publishedCount   = puResults.filter(p => puStatus(p) === 'published').length;
  const discrepancyCount = puResults.filter(p => p.discrepancy && puStatus(p) !== 'published').length;

  const stats: Stat[] = [
    { icon: Clock,        label: 'Awaiting Review',  value: pendingCount,     color: 'text-amber-500',  bg: 'bg-amber-500/10' },
    { icon: CheckCircle2, label: 'Verified · Ready', value: verifiedCount,    color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { icon: AlertTriangle,label: 'Discrepancies',    value: discrepancyCount, color: 'text-red-500',    bg: 'bg-red-500/10' },
    { icon: Send,         label: 'Published',        value: publishedCount,   color: 'text-blue-500',   bg: 'bg-blue-500/10' },
  ];

  // ── Optimistic submission review ──────────────────────────────────────────
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  }

  const handleReview = useCallback(async (
    puId: string,
    sub: EyewitnessSubmission,
    decision: 'approved' | 'rejected',
    reasonCode?: string,
    note?: string,
  ) => {
    // Optimistic update
    setPuResults(prev => prev.map(pu => pu.id !== puId ? pu : {
      ...pu,
      submissions: pu.submissions.map(s => s.id !== sub.id ? s : {
        ...s,
        status: decision === 'approved' ? 'verified' : 'rejected',
      }),
    }));

    const result = await postReview(sub.id, decision, reasonCode, note);

    if (result.conflict) {
      // Roll back optimistic change on conflict
      setPuResults(prev => prev.map(pu => pu.id !== puId ? pu : {
        ...pu,
        submissions: pu.submissions.map(s => s.id !== sub.id ? s : { ...s, status: sub.status }),
      }));
      showToast(`EC8A conflict: ${result.conflict}. Please resolve manually.`, false);
      return;
    }
    if (!result.ok) {
      setPuResults(prev => prev.map(pu => pu.id !== puId ? pu : {
        ...pu,
        submissions: pu.submissions.map(s => s.id !== sub.id ? s : { ...s, status: sub.status }),
      }));
      showToast(result.error ?? 'Review failed — please try again.', false);
      return;
    }
    if (result.idempotent) {
      showToast('No change — this submission was already reviewed.', true);
      return;
    }
    showToast(decision === 'approved' ? 'Submission approved.' : 'Submission rejected.', true);
  }, []);

  // ── Payout queue actions ──────────────────────────────────────────────────
  const handlePayoutStatus = useCallback(async (
    id: string, status: PayoutItem['status'],
  ) => {
    setPayouts(prev => prev.map(p => p.id !== id ? p : { ...p, status }));
    const res = await patchPayout(id, status);
    if (!res.ok) {
      // Roll back
      setPayouts(prev => prev.map(p => p.id !== id ? p : { ...p, status: 'requested' }));
      showToast(res.error ?? 'Payout update failed.', false);
    }
  }, []);

  // ── Detail drill-down ─────────────────────────────────────────────────────
  if (selected && tab !== 'payouts') {
    return (
      <DetailScreen
        pu={selected}
        role={role}
        onBack={() => setOpenId(null)}
        onReview={handleReview}
      />
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1320px] mx-auto pb-safe relative">
      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg border ${
            toast.ok
              ? 'bg-green-600 text-white border-green-700'
              : 'bg-red-600 text-white border-red-700'
          }`}
        >
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          {toast.msg}
        </div>
      )}

      <PageHeader
        icon={BarChart3}
        title="Election Result Management"
        subtitle={
          role === 'administrator'
            ? 'Administrator portal — review and approve eyewitness submissions'
            : 'Review polling-unit results submitted by eyewitness reporters before publishing'
        }
      />

      {/* Role badge */}
      <div className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1 mb-4 border border-accent/30 bg-accent/8 text-accent">
        <Shield size={13} />
        {role === 'administrator' ? 'Administrator' : 'Super-Admin'} · Trusted Results Console
      </div>

      {apiError && (
        <div className="flex items-center gap-2 rounded-xl px-4 py-3 border border-red-500/30 bg-red-500/8 text-red-600 dark:text-red-400 text-sm mb-4">
          <WifiOff size={16} /> {apiError}
        </div>
      )}

      <StatGrid stats={stats} />

      <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 border border-default bg-card shadow-card mb-4">
        <Info size={16} className="text-accent shrink-0 mt-0.5" />
        <p className="text-xs text-secondary leading-snug">
          Each polling unit may receive results from <strong className="text-primary">multiple eyewitness reporters</strong>.
          Open a unit to compare every submission side by side, <strong className="text-primary">approve</strong> or{' '}
          <strong className="text-primary">reject</strong> each one.
          Rejection requires a <strong className="text-primary">reason code</strong>. No automatic approval or publication.
        </p>
      </div>

      {/* Tabs */}
      <div className="rounded-2xl border border-default bg-card overflow-hidden mb-5">
        <div className="flex items-center gap-1 p-1.5 border-b border-default bg-dim/40 overflow-x-auto scrollbar-hide">
          <TabBtn active={tab === 'pending'} onClick={() => setTab('pending')} icon={Clock} label="Pending results" count={pendingCount + verifiedCount} />
          <TabBtn active={tab === 'published'} onClick={() => setTab('published')} icon={Send} label="Published results" count={publishedCount} />
          <TabBtn active={tab === 'payouts'} onClick={() => setTab('payouts')} icon={DollarSign} label="Cash-out queue" count={payouts.filter(p => p.status === 'requested').length} />
        </div>

        {/* Filters — hidden on payouts tab */}
        {tab !== 'payouts' && (
          <>
            <div className="p-3 sm:p-4 flex flex-wrap gap-2.5">
              <Field icon={Vote} label="Election">
                <select value={electionF} onChange={e => setElectionF(e.target.value)} className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                  <option value="all">All elections</option>
                  {elections.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field icon={Layers} label="Type">
                <select value={typeF} onChange={e => setTypeF(e.target.value)} className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                  <option value="all">All types</option>
                  {types.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field icon={MapPin} label="State">
                <select value={stateF} onChange={e => { setStateF(e.target.value); setLgaF('all'); setWardF('all'); }} className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                  <option value="all">All states</option>
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field icon={Building2} label="LGA">
                <select value={lgaF} onChange={e => { setLgaF(e.target.value); setWardF('all'); }} className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                  <option value="all">All LGAs</option>
                  {lgas.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </Field>
              <Field icon={Landmark} label="Ward">
                <select value={wardF} onChange={e => setWardF(e.target.value)} className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                  <option value="all">All wards</option>
                  {wards.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </Field>
              <Field icon={Clock} label="Status">
                <select value={statusF} onChange={e => setStatusF(e.target.value as typeof statusF)} className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="published">Published</option>
                </select>
              </Field>
              {/* Reporter search */}
              <div className="flex items-center gap-2 h-10 px-3 rounded-xl border border-default bg-page min-w-[180px]">
                <Users size={15} className="text-muted shrink-0" />
                <input
                  type="search"
                  placeholder="Reporter name / ID…"
                  value={reporterF}
                  onChange={e => setReporterF(e.target.value)}
                  className="bg-transparent text-sm text-primary outline-none placeholder:text-muted w-full"
                  aria-label="Filter by reporter"
                />
              </div>
            </div>
            <div className="px-4 py-2.5 border-t border-default bg-dim/40">
              <span className="text-xs text-muted">
                Showing <strong className="text-primary font-semibold">{shown.length}</strong>{' '}
                polling {shown.length === 1 ? 'unit' : 'units'}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Payout queue tab */}
      {tab === 'payouts' ? (
        <PayoutQueue payouts={payouts} role={role} onStatusChange={handlePayoutStatus} />
      ) : (
        /* Results table */
        <SectionCard noPad>
          {loading ? (
            <div className="py-16 flex flex-col items-center gap-3 text-muted">
              <RefreshCw size={24} className="animate-spin" />
              <p className="text-sm">Loading submissions…</p>
            </div>
          ) : shown.length === 0 ? (
            <EmptyState icon={BarChart3} title="No results here" sub="No polling units match the current tab and filters." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-default text-left">
                    <Th>Election</Th>
                    <Th>Location</Th>
                    <Th>Voter statistics</Th>
                    <Th>Submissions</Th>
                    <Th>Status</Th>
                    <Th>Discrepancy</Th>
                    <Th>Updated</Th>
                    <Th className="text-right">Action</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dim">
                  {shown.map(p => {
                    const st = puStatus(p);
                    const Meta = PU_STATUS_META[st];
                    const verifiedSubs = p.submissions.filter(s => s.status === 'verified').length;
                    const pendingSubs  = p.submissions.filter(s => s.status === 'pending').length;
                    const rejectedSubs = p.submissions.filter(s => s.status === 'rejected').length;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setOpenId(p.id)}
                        className="hover:bg-dim/40 align-top cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-primary leading-tight">{p.election}</p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-accent bg-accent/10 rounded px-1.5 py-0.5 mt-1">
                            {p.electionType}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-sm text-primary font-medium">{p.state}</p>
                          <p className="text-[11px] text-muted">{p.lga} · {p.ward}</p>
                          <p className="text-[11px] font-data text-muted flex items-center gap-1 mt-0.5">
                            <Vote size={10} />{p.puCode} · {p.puName}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
                            <Stat2 label="Registered" value={p.registered} />
                            <Stat2 label="Accredited" value={p.accredited} />
                            <Stat2 label="Valid votes" value={p.validVotes} />
                            <Stat2 label="Rejected"    value={p.rejectedVotes} danger />
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-sm font-semibold text-primary">
                            {p.submissions.length} {p.submissions.length === 1 ? 'reporter' : 'reporters'}
                          </p>
                          <p className="text-[11px] text-muted mt-0.5">
                            <span className="text-green-600 dark:text-green-400">{verifiedSubs} approved</span>
                            {' · '}{pendingSubs} pending
                            {rejectedSubs > 0 && <> · <span className="text-red-500">{rejectedSubs} rejected</span></>}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex items-center gap-1 ${Meta.cls} rounded-full px-2 py-0.5 text-[11px] font-semibold`}>
                            <Meta.icon size={11} />{Meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {p.discrepancy
                            ? <span className="inline-flex items-center gap-1 bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 rounded-full px-2 py-0.5 text-[11px] font-semibold"><AlertTriangle size={11} />Discrepancy</span>
                            : <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-600 dark:text-green-400"><CheckCircle2 size={11} />Consistent</span>}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-[11px] text-muted whitespace-nowrap">{p.lastUpdated}</span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            onClick={e => { e.stopPropagation(); setOpenId(p.id); }}
                            className="btn-secondary !py-2 !px-4 text-sm sm:text-xs whitespace-nowrap min-h-[40px] sm:min-h-0"
                          >
                            {st === 'published' ? 'View' : 'Review'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}
    </div>
  );
}

/* ─── Payout queue ───────────────────────────────────────────────────────── */
function PayoutQueue({
  payouts, role, onStatusChange,
}: {
  payouts: PayoutItem[];
  role: 'administrator' | 'super-admin';
  onStatusChange: (id: string, status: PayoutItem['status']) => void;
}) {
  const canSeeDetails = role === 'administrator' || role === 'super-admin';

  return (
    <SectionCard noPad>
      <div className="px-4 py-3 border-b border-default bg-dim/30">
        <p className="text-xs text-secondary">
          Manual cash-out queue. Permitted transitions:{' '}
          <strong className="text-primary">pending → approved → paid</strong> or{' '}
          <strong className="text-primary">pending/approved → rejected</strong>.
          {!canSeeDetails && ' Full payout details are visible to super-admins only.'}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-default text-left">
              <Th>Recipient</Th>
              <Th>Type</Th>
              <Th>Location</Th>
              {canSeeDetails && <Th>Points / Amount</Th>}
              <Th>Method</Th>
              <Th>Status</Th>
              <Th>Requested</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dim">
            {payouts.map(po => {
              const meta = PAYOUT_STATUS_META[po.status];
              const canApprove   = po.status === 'requested';
              const canMarkPaid  = po.status === 'approved';
              const canReject    = po.status === 'requested' || po.status === 'approved';
              return (
                <tr key={po.id} className="hover:bg-dim/30 align-top transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-primary leading-tight">{po.recipient}</p>
                    <p className="text-[11px] text-muted font-data">{po.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] text-secondary">{po.recipientType}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] text-secondary">{po.location}</span>
                  </td>
                  {canSeeDetails && (
                    <td className="px-4 py-3">
                      <p className="text-sm font-data font-bold text-primary">
                        ₦{po.amount.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-muted">{po.points.toLocaleString()} pts</p>
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <span className="text-[11px] text-secondary">{po.method}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 ${meta.cls} rounded-full px-2 py-0.5 text-[11px] font-semibold`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[11px] text-muted">{po.requestedDate}</span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {canApprove && (
                        <button
                          onClick={() => onStatusChange(po.id, 'approved')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg px-2.5 py-1 bg-green-600 text-white hover:opacity-90"
                          aria-label={`Approve payout ${po.id}`}
                        >
                          <Check size={12} /> Approve
                        </button>
                      )}
                      {canMarkPaid && (
                        <button
                          onClick={() => onStatusChange(po.id, 'disbursed')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg px-2.5 py-1 bg-blue-600 text-white hover:opacity-90"
                          aria-label={`Mark payout ${po.id} as paid`}
                        >
                          <CreditCard size={12} /> Mark paid
                        </button>
                      )}
                      {canReject && (
                        <button
                          onClick={() => onStatusChange(po.id, 'rejected')}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold rounded-lg px-2.5 py-1 border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                          aria-label={`Reject payout ${po.id}`}
                        >
                          <X size={12} /> Reject
                        </button>
                      )}
                      {!canApprove && !canMarkPaid && !canReject && (
                        <span className="text-[11px] text-muted">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

/* ─── Detail / validation screen ────────────────────────────────────────── */
function DetailScreen({
  pu, role, onBack, onReview,
}: {
  pu: PuResult;
  role: 'administrator' | 'super-admin';
  onBack: () => void;
  onReview: (
    puId: string,
    sub: EyewitnessSubmission,
    decision: 'approved' | 'rejected',
    reasonCode?: string,
    note?: string,
  ) => Promise<void>;
}) {
  const st         = puStatus(pu);
  const isPublished = st === 'published';
  const irev        = IREV_EC8A[pu.puCode];

  // One report may include required EC8A evidence and optional BVAS evidence.
  const [reviewed, setReviewed]   = useState<Set<string>>(new Set());
  const [viewer,   setViewer]     = useState<{ sub: EyewitnessSubmission; doc: SubmissionDoc } | null>(null);
  const [zoom,     setZoom]       = useState(1);
  const [irevOpen, setIrevOpen]   = useState(false);
  const [irevZoom, setIrevZoom]   = useState(1);

  const docKey        = (subId: string, t: DocType) => `${subId}::${t}`;
  const isDocReviewed = (subId: string, t: DocType) => reviewed.has(docKey(subId, t));
  const allDocsReviewed = (s: EyewitnessSubmission) =>
    s.documents.length > 0 && s.documents.every(d => isDocReviewed(s.id, d.type));

  function openDoc(sub: EyewitnessSubmission, doc: SubmissionDoc) {
    setReviewed(prev => new Set(prev).add(docKey(sub.id, doc.type)));
    setZoom(1);
    setViewer({ sub, doc });
  }

  const subs            = activeSubs(pu);
  const reportersAgree  = subs.length > 0 && subsIdentical(subs);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1320px] mx-auto">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:text-primary mb-4"
      >
        <ArrowLeft size={16} /> Back to results
      </button>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-primary leading-tight">
            Result Details &amp; Review
          </h1>
          <p className="text-sm text-secondary mt-0.5">
            Compare every reporter report before making a decision.
            Open all evidence present in a report before making a decision.
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 ${PU_STATUS_META[st].cls} rounded-full px-3 py-1 text-xs font-semibold self-start`}>
          {(() => { const I = PU_STATUS_META[st].icon; return <I size={13} />; })()}
          {PU_STATUS_META[st].label}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
        {/* ── Left column — static info ───────────────────────────────────── */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-4">
          <InfoCard icon={FileText} title="Election information">
            <KV label="Election" value={pu.election} strong />
            <KV label="Type"     value={pu.electionType} />
            <KV label="Status"   value={pu.electionStatus} />
          </InfoCard>

          <InfoCard icon={MapPin} title="Polling unit details">
            <div className="grid grid-cols-2 gap-3">
              <KV label="State" value={pu.state} />
              <KV label="LGA"   value={pu.lga} />
              <KV label="Ward"  value={pu.ward} />
              <KV label="PU code" value={pu.puCode} />
            </div>
            <div className="mt-2 pt-2 border-t border-default">
              <KV label="Unit name" value={pu.puName} />
            </div>
          </InfoCard>

          <InfoCard icon={Users} title="Election statistics">
            <BigStat label="Registered voters"  value={pu.registered} />
            <BigStat label="Accredited voters"  value={pu.accredited} />
            <BigStat label="Total valid votes"  value={pu.validVotes} accent />
            <BigStat label="Rejected ballots"   value={pu.rejectedVotes} />
            <BigStat label="Submissions received" value={pu.submissions.length} />
          </InfoCard>

          {pu.discrepancy && !isPublished && (
            <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 border border-red-500/25 bg-red-500/8">
              <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-secondary leading-snug">
                <strong className="text-red-600 dark:text-red-400">Discrepancy detected.</strong>{' '}
                Reported figures differ across submissions. Verify the EC8A documents before approving.
              </p>
            </div>
          )}

          {/* Official INEC IReV Form EC8A */}
          <InfoCard icon={Globe} title="INEC IReV — Official Form EC8A">
            {irev ? (
              <>
                <p className="text-xs text-secondary leading-snug mb-2.5">
                  Form EC8A downloaded from the INEC IReV portal. Open it to cross-check each reporter&apos;s submitted EC8A.
                </p>
                <button
                  onClick={() => { setIrevZoom(1); setIrevOpen(true); }}
                  className="group flex items-center gap-3 rounded-xl border border-default hover:border-accent/50 hover:bg-accent/5 p-2.5 text-left transition-colors w-full"
                  aria-label="View INEC IReV Form EC8A"
                >
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-dim shrink-0 border border-default">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaUrl(irev.fileName) || irev.image}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).src = irev.image; }}
                      alt="INEC IReV Form EC8A"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-primary leading-tight flex items-center gap-1">
                      <ScanLine size={12} className="text-accent shrink-0" />IReV Form EC8A
                    </p>
                    <p className="text-[10px] font-data text-muted truncate">{irev.fileName}</p>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold mt-0.5 text-accent">
                      <Eye size={10} /> View &amp; zoom
                    </span>
                  </div>
                </button>

                {/* Structured figures from IReV */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-3 pt-2.5 border-t border-default">
                  {RESULT_PARTIES.map(p => (
                    <div key={p} className="flex items-center justify-between text-[11px]">
                      <span className="font-bold" style={{ color: PARTY_COLOR[p] }}>{p}</span>
                      <span className="font-data font-semibold text-primary">{irev.votes[p].toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted">Accredited</span>
                    <span className="font-data font-semibold text-primary">{irev.accredited.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted">Rejected</span>
                    <span className="font-data font-semibold text-primary">{irev.rejectedBallots}</span>
                  </div>
                </div>
                <p className="text-[10px] text-muted mt-2">Downloaded {irev.downloadedAt}</p>

                {/* Consistency check vs each reporter */}
                <div className="mt-3 pt-2.5 border-t border-default flex flex-col gap-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted">IReV consistency check</p>
                  {pu.submissions.map(s => {
                    const mm = irevMismatches(s, irev);
                    return mm.length === 0 ? (
                      <p key={s.id} className="text-[11px] leading-snug flex items-start gap-1.5">
                        <CheckCircle2 size={12} className="text-green-500 shrink-0 mt-0.5" />
                        <span className="text-secondary">
                          <strong className="text-primary">{s.reporter}</strong> — consistent with IReV EC8A.
                        </span>
                      </p>
                    ) : (
                      <p key={s.id} className="text-[11px] leading-snug flex items-start gap-1.5">
                        <AlertTriangle size={12} className="text-red-500 shrink-0 mt-0.5" />
                        <span className="text-secondary">
                          <strong className="text-primary">{s.reporter}</strong> —{' '}
                          <strong className="text-red-600 dark:text-red-400">inconsistent</strong>: {mm.join('; ')}.
                        </span>
                      </p>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-secondary leading-snug flex items-start gap-1.5">
                <Info size={13} className="text-accent shrink-0 mt-0.5" />
                No IReV EC8A for this polling unit yet. Cross-check against reporters&apos; evidence documents.
              </p>
            )}
          </InfoCard>
        </div>

        {/* ── Right column — submissions ───────────────────────────────────── */}
        <div>
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-primary">
                Eyewitness reporter submissions{' '}
                <span className="text-muted font-normal">({pu.submissions.length})</span>
              </h2>
              <p className="text-xs text-muted">
                 Open all evidence included in a report, then approve or reject its single report ID.
              </p>
            </div>
          </div>

          {/* Comparison verdict banner */}
          {!isPublished && (
            <div className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 border mb-3 ${
              reportersAgree
                ? (irev && pu.submissions.some(s => irevMismatches(s, irev).length > 0)
                  ? 'border-amber-500/25 bg-amber-500/8'
                  : 'border-green-500/25 bg-green-500/8')
                : 'border-red-500/25 bg-red-500/8'
            }`}>
              {reportersAgree
                ? (irev && pu.submissions.some(s => irevMismatches(s, irev).length > 0)
                  ? <AlertTriangle size={16} className="text-amber-500 shrink-0 mt-0.5" />
                  : <CheckCircle2 size={16} className="text-green-500 shrink-0 mt-0.5" />)
                : <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />}
              <p className="text-xs text-secondary leading-snug">
                {reportersAgree
                  ? (irev && pu.submissions.some(s => irevMismatches(s, irev).length > 0)
                    ? <><strong className="text-amber-600 dark:text-amber-400">Reporters agree, but IReV differs.</strong> All eyewitness submissions are identical, however figures do not match the official INEC IReV Form EC8A. Manual review required.</>
                    : <><strong className="text-green-600 dark:text-green-400">Reporters agree.</strong> All active submissions report identical figures{irev ? ' consistent with IReV EC8A' : ''}.</>)
                  : <><strong className="text-red-600 dark:text-red-400">Submissions are not consistent.</strong> Reporter figures differ{irev ? ' and/or from the official INEC IReV Form EC8A' : ''}. Compare each submission and approve or reject manually.</>}
              </p>
            </div>
          )}

          <div className="flex flex-col gap-3">
            {pu.submissions.map(s => (
              <SubmissionCard
                key={s.id}
                s={s}
                puId={pu.id}
                locked={isPublished}
                onReview={onReview}
                onOpenDoc={openDoc}
                isDocReviewed={isDocReviewed}
                docsReviewed={allDocsReviewed(s)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── IReV document viewer (zoomable) ──────────────────────────────── */}
      <Modal
        open={irevOpen}
        onClose={() => setIrevOpen(false)}
        wide
        title={irev ? `INEC IReV Form EC8A — ${pu.puCode}` : ''}
      >
        {irev && (
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-1 bg-accent/10 text-accent">
                <Globe size={14} /> INEC IReV portal
              </span>
              <span className="text-[11px] font-data text-muted">{irev.fileName}</span>
              <span className="text-[11px] text-muted ml-auto">Downloaded {irev.downloadedAt}</span>
              <ZoomControls zoom={irevZoom} onZoom={setIrevZoom} />
            </div>
            <div
              className="rounded-xl border border-default bg-dim/40 overflow-auto flex items-start justify-center"
              style={{ maxHeight: '62vh' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl(irev.fileName) || irev.image}
                onError={e => { (e.currentTarget as HTMLImageElement).src = irev.image; }}
                alt={irev.caption}
                style={{ transform: `scale(${irevZoom})`, transformOrigin: 'top center', transition: 'transform 0.2s' }}
                className="w-auto object-contain"
              />
            </div>
            <p className="text-xs text-secondary leading-snug mt-3 flex items-start gap-1.5">
              <Info size={13} className="text-accent shrink-0 mt-0.5" />
              {irev.caption}
            </p>
          </div>
        )}
      </Modal>

      {/* ── Evidence document viewer (zoomable) ──────────────────────────── */}
      <Modal
        open={!!viewer}
        onClose={() => setViewer(null)}
        wide
        title={viewer ? `${viewer.doc.label} — ${viewer.sub.reporter}` : ''}
      >
        {viewer && (
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-2.5 py-1 bg-accent/10 text-accent">
                {(() => { const I = DOC_ICON[viewer.doc.type]; return <I size={14} />; })()}
                {viewer.doc.type}
              </span>
              <span className="text-[11px] font-data text-muted">{viewer.doc.fileName}</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-600 dark:text-green-400 ml-auto">
                <BadgeCheck size={13} /> Document reviewed
              </span>
              <ZoomControls zoom={zoom} onZoom={setZoom} />
            </div>

            {/* GPS / capture metadata */}
            <div className="flex flex-wrap gap-3 mb-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1">
                <MapPin size={11} className="text-accent" />
                GPS: {viewer.sub.reporterId} · {pu.puCode}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock size={11} className="text-accent" />
                Captured: {viewer.sub.submittedAt}
              </span>
              <span className="inline-flex items-center gap-1">
                <Monitor size={11} className="text-accent" />
                Device: {viewer.doc.type === 'BVAS' ? 'BVAS Machine' : 'Reporter Camera'}
              </span>
            </div>

            <div
              className="rounded-xl border border-default bg-dim/40 overflow-auto flex items-start justify-center"
              style={{ maxHeight: '62vh' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl(viewer.doc.fileName) || viewer.doc.image}
                onError={e => { (e.currentTarget as HTMLImageElement).src = viewer.doc.image; }}
                alt={viewer.doc.caption}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'top center', transition: 'transform 0.2s' }}
                className="w-auto object-contain"
              />
            </div>
            <p className="text-xs text-secondary leading-snug mt-3 flex items-start gap-1.5">
              <Info size={13} className="text-accent shrink-0 mt-0.5" />
              {viewer.doc.caption}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ─── Zoom controls helper ───────────────────────────────────────────────── */
function ZoomControls({ zoom, onZoom }: { zoom: number; onZoom: (z: number) => void }) {
  return (
    <span className="inline-flex items-center gap-1 ml-2">
      <button
        onClick={() => onZoom(Math.max(0.5, zoom - 0.25))}
        className="p-1 rounded hover:bg-dim border border-default"
        aria-label="Zoom out"
      ><ZoomOut size={13} /></button>
      <span className="text-[11px] font-data text-muted w-10 text-center">{Math.round(zoom * 100)}%</span>
      <button
        onClick={() => onZoom(Math.min(3, zoom + 0.25))}
        className="p-1 rounded hover:bg-dim border border-default"
        aria-label="Zoom in"
      ><ZoomIn size={13} /></button>
    </span>
  );
}

/* ─── Submission card ────────────────────────────────────────────────────── */
function SubmissionCard({
  s, puId, locked, onReview, onOpenDoc, isDocReviewed, docsReviewed,
}: {
  s: EyewitnessSubmission;
  puId: string;
  locked: boolean;
  onReview: (
    puId: string,
    sub: EyewitnessSubmission,
    decision: 'approved' | 'rejected',
    reasonCode?: string,
    note?: string,
  ) => Promise<void>;
  onOpenDoc: (s: EyewitnessSubmission, doc: SubmissionDoc) => void;
  isDocReviewed: (subId: string, t: DocType) => boolean;
  docsReviewed: boolean;
}) {
  const total = subTotal(s);
  const meta  = SUB_STATUS_META[s.status];

  // Reject modal state
  const [rejectOpen, setRejectOpen]   = useState(false);
  const [reasonCode, setReasonCode]   = useState('');
  const [rejectNote, setRejectNote]   = useState('');
  const [submitting, setSubmitting]   = useState(false);

  async function handleApprove() {
    setSubmitting(true);
    await onReview(puId, s, 'approved');
    setSubmitting(false);
  }

  async function handleRejectSubmit() {
    if (!reasonCode) return;
    setSubmitting(true);
    await onReview(puId, s, 'rejected', reasonCode, rejectNote.trim() || undefined);
    setSubmitting(false);
    setRejectOpen(false);
    setReasonCode('');
    setRejectNote('');
  }

  return (
    <>
      <div className={`rounded-2xl border bg-card shadow-card overflow-hidden ${
        s.status === 'rejected'
          ? 'border-red-500/30 opacity-75'
          : s.status === 'verified'
            ? 'border-green-500/30'
            : 'border-default'
      }`}>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={s.reporter} size={40} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-primary leading-tight">{s.reporter}</p>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider rounded px-1.5 py-0.5 bg-accent/10 text-accent">
                  <Eye size={10} /> Eyewitness Reporter
                </span>
              </div>
              <p className="text-[11px] font-data text-accent mt-0.5 flex items-center gap-1">
                   <Hash size={10} />Report {s.id}
              </p>
              <p className="text-[11px] text-muted flex items-center gap-1">
                <Clock size={10} /> {s.submittedAt}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display text-lg font-bold text-primary leading-none">{total.toLocaleString()}</p>
            <p className="text-[10px] uppercase tracking-widest text-muted mt-0.5">total votes</p>
            <Pill cls={`${meta.cls} mt-1.5`}>{meta.label}</Pill>
          </div>
        </div>

        {/* Structured figures — party votes */}
        <div className="px-4 pb-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Party votes</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {RESULT_PARTIES.map(party => {
              const v   = s.votes[party];
              const pct = total > 0 ? Math.round((v / total) * 100) : 0;
              return (
                <div key={party} className="rounded-xl border border-default p-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-bold" style={{ color: PARTY_COLOR[party] }}>{party}</span>
                    <span className="text-[10px] text-muted">{pct}%</span>
                  </div>
                  <p className="font-data text-sm font-bold text-primary">{v.toLocaleString()}</p>
                  <div className="mt-1.5 h-1 rounded-full bg-dim overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: PARTY_COLOR[party] }} />
                  </div>
                </div>
              );
            })}
          </div>
          {/* Accredited + rejected ballots */}
          <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-muted pt-2 border-t border-default">
            <span className="inline-flex items-center gap-1">
              <Users size={11} /> Accredited{' '}
              <strong className="text-primary font-data">{s.accredited.toLocaleString()}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Hash size={11} /> Rejected ballots{' '}
              <strong className="text-primary font-data">{s.rejectedBallots}</strong>
            </span>
          </div>
        </div>

        {/* Evidence documents */}
        <div className="px-4 pb-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Report evidence</p>
            <span className="text-[10px] font-semibold text-muted">Click to view &amp; zoom</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {s.documents.map(doc => {
              const seen  = isDocReviewed(s.id, doc.type);
              const DIcon = DOC_ICON[doc.type];
              return (
                <button
                  key={doc.type}
                  onClick={() => onOpenDoc(s, doc)}
                  aria-label={`View ${doc.label} for ${s.reporter}`}
                  className={`group flex items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                    seen ? 'border-green-500/40 bg-green-500/5' : 'border-default hover:border-accent/50 hover:bg-accent/5'
                  }`}
                >
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-dim shrink-0 border border-default">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaUrl(doc.fileName) || doc.image}
                      onError={e => { (e.currentTarget as HTMLImageElement).src = doc.image; }}
                      alt={doc.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-primary leading-tight flex items-center gap-1">
                      <DIcon size={12} className="text-accent shrink-0" />{doc.label}
                    </p>
                    <p className="text-[10px] font-data text-muted truncate">{doc.fileName}</p>
                    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold mt-0.5 ${seen ? 'text-green-600 dark:text-green-400' : 'text-accent'}`}>
                      {seen
                        ? <><CheckCircle2 size={10} /> Reviewed</>
                        : <><Eye size={10} /> View &amp; zoom</>}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        {!locked && (
          <div className="flex flex-col gap-2 px-4 py-3 border-t border-default bg-dim/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              {!docsReviewed ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                   <FileWarning size={13} /> Open all evidence present to enable a verdict
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-green-600 dark:text-green-400">
                  <BadgeCheck size={13} /> All documents reviewed
                </span>
              )}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setRejectOpen(true)}
                  disabled={!docsReviewed || s.status === 'rejected' || submitting}
                  aria-label={`Reject report ${s.id} by ${s.reporter}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <X size={14} /> Reject
                </button>
                <button
                  onClick={handleApprove}
                  disabled={!docsReviewed || s.status === 'verified' || submitting}
                  aria-label={`Approve report ${s.id} by ${s.reporter}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 bg-accent text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                  {s.status === 'verified' ? 'Approved' : 'Approve'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Reject modal ─────────────────────────────────────────────────── */}
      <Modal
        open={rejectOpen}
        onClose={() => !submitting && setRejectOpen(false)}
        title={`Reject submission — ${s.reporter}`}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-secondary leading-snug">
            Select a <strong className="text-primary">reason code</strong> (required) and optionally add a note.
            This is recorded in the audit log against your session.
          </p>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5">
              Reason code <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col gap-1.5">
              {REJECT_REASONS.map(r => (
                <label key={r.code} className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                  reasonCode === r.code ? 'border-accent bg-accent/8' : 'border-default hover:border-accent/40'
                }`}>
                  <input
                    type="radio"
                    name={`reject-reason-${s.id}`}
                    value={r.code}
                    checked={reasonCode === r.code}
                    onChange={() => setReasonCode(r.code)}
                    className="accent-accent"
                  />
                  <span className="text-sm text-primary">{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={`reject-note-${s.id}`} className="block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5">
              Optional note
            </label>
            <textarea
              id={`reject-note-${s.id}`}
              value={rejectNote}
              onChange={e => setRejectNote(e.target.value)}
              placeholder="Add context for the reporter or audit log…"
              rows={3}
              className="w-full rounded-xl border border-default bg-page px-3 py-2 text-sm text-primary placeholder:text-muted outline-none focus:border-accent resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              onClick={() => setRejectOpen(false)}
              disabled={submitting}
              className="btn-secondary !py-2"
            >
              Cancel
            </button>
            <button
              onClick={handleRejectSubmit}
              disabled={!reasonCode || submitting}
              className="inline-flex items-center gap-1.5 text-sm font-semibold rounded-lg px-4 py-2 bg-red-600 text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submitting ? <RefreshCw size={14} className="animate-spin" /> : <X size={14} />}
              Confirm rejection
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/* ─── Small reusable helpers ─────────────────────────────────────────────── */
function Th({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return (
    <th className={`px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-muted whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}

function TabBtn({
  active, onClick, icon: Icon, label, count,
}: {
  active: boolean; onClick: () => void; icon: React.ElementType; label: string; count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors ${
        active ? 'bg-card text-accent shadow-sm' : 'text-muted hover:text-secondary'
      }`}
    >
      <Icon size={15} /> {label}
      <span className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 ${active ? 'bg-accent/15 text-accent' : 'bg-dim text-muted'}`}>
        {count}
      </span>
    </button>
  );
}

function Field({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 h-10 px-3 rounded-xl border border-default bg-page">
      <Icon size={15} className="text-muted shrink-0" />
      <span className="hidden md:block text-[11px] font-bold uppercase tracking-widest text-muted shrink-0">{label}</span>
      <div className="relative flex items-center min-w-0">
        {children}
        <ChevronDown size={14} className="text-muted pointer-events-none shrink-0" />
      </div>
    </div>
  );
}

function Stat2({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">{label}</span>
      <span className={`font-data font-semibold ${danger ? 'text-red-500' : 'text-primary'}`}>
        {value.toLocaleString()}
      </span>
    </div>
  );
}

function InfoCard({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-default bg-card shadow-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center">
          <Icon size={15} className="text-accent" />
        </div>
        <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function KV({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="py-0.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</p>
      <p className={`text-primary break-words ${strong ? 'text-sm font-bold font-display leading-tight' : 'text-sm'}`}>
        {value}
      </p>
    </div>
  );
}

function BigStat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-default last:border-0">
      <span className="text-xs text-secondary">{label}</span>
      <span className={`font-data text-base font-bold ${accent ? 'text-accent' : 'text-primary'}`}>
        {value.toLocaleString()}
      </span>
    </div>
  );
}
