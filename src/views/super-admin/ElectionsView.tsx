'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Vote, CalendarDays, Building2, Plus, Pencil, Trash2, Search, ChevronDown,
  Radio, Clock, CheckCircle2, Layers, AlertTriangle, X, Loader2, RefreshCw,
  ServerCrash, Info,
} from 'lucide-react';
import {
  PageHeader, StatGrid, SectionCard, Pill, Table, Th, Td, EmptyState, Modal,
  type Stat,
} from '@/components/super-admin/ui';
import {
  ELECTION_STATUS_META, ELECTION_TYPES, NIGERIA_STATES, electionPhase, fmtElectionDate,
  type ElectionItem, type ElectionPhase,
} from '@/data/superAdminMock';
import LegislativeConstituencyBrowser from '@/components/results/LegislativeConstituencyBrowser';

/* ─── API response shapes ─────────────────────────────────────────────────── */
interface ApiElection {
  id: string;
  name: string;
  type: string;
  election_date?: string;
  electionDate?: string;
  state: string;
  status: string;
  polling_units?: number;
  pollingUnitCount?: number;
  active?: boolean;
  constituency?: ElectionItem['constituency'];
}

interface ApiError { error?: string; message?: string; details?: unknown }

interface CoverageCatalog {
  source: string;
  national: {
    name: 'National';
    stateCount: number;
    pollingUnitCount: number;
    registeredVoters: number;
  };
  states: Array<{
    id: string;
    name: string;
    pollingUnitCount: number;
    registeredVoters: number;
  }>;
}

interface ConstituencyOption {
  id: string;
  code: string;
  name: string;
  state: string;
  level: 'senatorial' | 'federal' | 'state_assembly';
  membershipStatus: 'resolved' | 'unresolved';
  pollingUnitCount: number | null;
  unresolvedReason?: string;
}

interface ContestCandidate {
  id: string;
  name: string;
  partyCode: string;
  ballotNumber: number | null;
}

interface DeclarationDecision {
  id?: string;
  outcome: 'declared' | 'disputed';
  winnerCandidateId?: string | null;
  winnerName?: string | null;
  winnerParty?: string | null;
  source: string;
  note?: string | null;
  actorId?: string;
  decidedAt?: string;
}

function toElectionItem(a: ApiElection): ElectionItem {
  return {
    id: a.id,
    name: a.name,
    type: a.type as ElectionItem['type'],
    date: a.election_date ?? a.electionDate ?? '',
    state: a.state,
    status: a.status as ElectionItem['status'],
    pollingUnits: a.polling_units ?? a.pollingUnitCount ?? 0,
    registeredVoters: '—',
    constituency: a.constituency,
  };
}

/* ─── Types ──────────────────────────────────────────────────────────────── */
type PhaseTab = 'all' | ElectionPhase;

const PHASE_TABS: { key: PhaseTab; label: string }[] = [
  { key: 'all', label: 'All elections' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

type FormState = {
  name: string;
  type: ElectionItem['type'];
  status: ElectionItem['status'];
  date: string;
  state: string;
  constituencyId: string;
  replaceCoverage: boolean;
};

const EMPTY_FORM: FormState = {
  name: '', type: 'Governorship', status: 'upcoming',
  date: '', state: '', constituencyId: '',
  replaceCoverage: true,
};

const NATIONAL_ELECTION_TYPES = new Set<ElectionItem['type']>([
  'Presidential',
]);
const LEGISLATIVE_LEVEL: Partial<Record<ElectionItem['type'], ConstituencyOption['level']>> = {
  Senatorial: 'senatorial',
  'House of Reps': 'federal',
  'State Assembly': 'state_assembly',
};

/* ─── API helpers ─────────────────────────────────────────────────────────── */
const API_BASE = '/api/trusted-results';

function apiErrorMessage(status: number, message: string): string {
  if (status === 401) {
    return 'Your administrator session has expired. Sign in again to continue.';
  }
  if (status === 403) {
    return 'This session cannot manage elections. Sign in again as an Administrator or Super Admin.';
  }
  return message;
}

async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; ok: true } | { ok: false; status: number; message: string }> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    if (res.ok) {
      const data = (await res.json()) as T;
      return { ok: true, data };
    }
    let msg = `HTTP ${res.status}`;
    try {
      const body = (await res.json()) as ApiError;
      msg = body.error ?? body.message ?? msg;
    } catch { /* ignore non-JSON */ }
    return { ok: false, status: res.status, message: msg };
  } catch (e) {
    return { ok: false, status: 0, message: (e as Error).message ?? 'Network error' };
  }
}

/* ─── Component ──────────────────────────────────────────────────────────── */
export default function ElectionsView() {
  const [elections, setElections] = useState<ElectionItem[]>([]);
  const [loadState, setLoadState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [loadError, setLoadError] = useState('');
  const [coverageCatalog, setCoverageCatalog] = useState<CoverageCatalog | null>(null);
  const [coverageError, setCoverageError] = useState('');
  const [constituencies, setConstituencies] = useState<ConstituencyOption[]>([]);
  const [catalogLevel, setCatalogLevel] = useState<ConstituencyOption['level']>('senatorial');
  /* ─── Initial load (session is established by /admin-login) ─────────── */
  const fetchElections = useCallback(async () => {
    setLoadState('loading');
    setLoadError('');
    const res = await apiFetch<ApiElection[] | { elections: ApiElection[] }>('/elections?admin=1');
    if (res.ok) {
      const rows = Array.isArray(res.data) ? res.data : res.data.elections;
      setElections(rows.map(toElectionItem));
      setLoadState('idle');
    } else {
      setLoadError(apiErrorMessage(res.status, res.message));
      setLoadState('error');
    }
  }, []);

  const fetchCoverageCatalog = useCallback(async () => {
    setCoverageError('');
    const res = await apiFetch<CoverageCatalog>('/elections/coverage');
    if (res.ok) {
      setCoverageCatalog(res.data);
    } else {
      setCoverageError(apiErrorMessage(res.status, res.message));
    }
  }, []);

  const fetchConstituencies = useCallback(async () => {
    const res = await apiFetch<{ constituencies: ConstituencyOption[] }>('/constituencies');
    if (res.ok && Array.isArray(res.data.constituencies)) {
      setConstituencies(res.data.constituencies);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      setLoadState('loading');
      if (!cancelled) await Promise.all([
        fetchElections(),
        fetchCoverageCatalog(),
        fetchConstituencies(),
      ]);
    }
    init();
    return () => { cancelled = true; };
  }, [fetchConstituencies, fetchCoverageCatalog, fetchElections]);

  /* ─── Filters ────────────────────────────────────────────────────────── */
  const [tab, setTab] = useState<PhaseTab>('all');
  const [typeF, setTypeF] = useState<'all' | ElectionItem['type']>('all');
  const [q, setQ] = useState('');

  const counts = useMemo(() => ({
    ongoing: elections.filter(e => electionPhase(e.status) === 'ongoing').length,
    upcoming: elections.filter(e => electionPhase(e.status) === 'upcoming').length,
    past: elections.filter(e => electionPhase(e.status) === 'past').length,
    total: elections.length,
  }), [elections]);

  const stats: Stat[] = [
    { icon: Radio, label: 'Ongoing', value: counts.ongoing, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-500/10' },
    { icon: Clock, label: 'Upcoming', value: counts.upcoming, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10' },
    { icon: CheckCircle2, label: 'Past (concluded)', value: counts.past, color: 'text-secondary', bg: 'bg-black/5 dark:bg-white/5' },
    { icon: Layers, label: 'Total elections', value: counts.total },
  ];

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return elections.filter(e => {
      if (tab !== 'all' && electionPhase(e.status) !== tab) return false;
      if (typeF !== 'all' && e.type !== typeF) return false;
      if (term && !`${e.name} ${e.state} ${e.id}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [elections, tab, typeF, q]);

  /* ─── Form state ─────────────────────────────────────────────────────── */
  const [editing, setEditing] = useState<ElectionItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ElectionItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [candidates, setCandidates] = useState<ContestCandidate[]>([]);
  const [candidateName, setCandidateName] = useState('');
  const [candidateParty, setCandidateParty] = useState('');
  const [candidateError, setCandidateError] = useState('');
  const [candidateSaving, setCandidateSaving] = useState(false);
  const [declarationHistory, setDeclarationHistory] = useState<DeclarationDecision[]>([]);
  const [declarationOutcome, setDeclarationOutcome] = useState<'declared' | 'disputed'>('declared');
  const [declarationWinnerId, setDeclarationWinnerId] = useState('');
  const [declarationSource, setDeclarationSource] = useState('');
  const [declarationNote, setDeclarationNote] = useState('');
  const [declarationError, setDeclarationError] = useState('');
  const [declarationSaving, setDeclarationSaving] = useState(false);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setTouched(false);
    setSaveError('');
    setCandidates([]);
    setCandidateError('');
    setDeclarationHistory([]);
    setDeclarationError('');
    setFormOpen(true);
  }

  async function loadCandidates(electionId: string) {
    const result = await apiFetch<{ candidates: ContestCandidate[] }>(
      `/elections/${encodeURIComponent(electionId)}/candidates`,
    );
    if (result.ok) setCandidates(result.data.candidates);
    else setCandidateError(apiErrorMessage(result.status, result.message));
  }

  async function loadDeclaration(electionId: string) {
    const result = await apiFetch<{
      current: DeclarationDecision | null;
      history: DeclarationDecision[];
    }>(`/elections/${encodeURIComponent(electionId)}/declaration`);
    if (result.ok) {
      setDeclarationHistory(Array.isArray(result.data.history) ? result.data.history : []);
      if (result.data.current) {
        setDeclarationOutcome(result.data.current.outcome);
        setDeclarationWinnerId(result.data.current.winnerCandidateId ?? '');
        setDeclarationSource(result.data.current.source ?? '');
        setDeclarationNote(result.data.current.note ?? '');
      } else {
        setDeclarationOutcome('declared');
        setDeclarationWinnerId('');
        setDeclarationSource('');
        setDeclarationNote('');
      }
    } else {
      setDeclarationError(apiErrorMessage(result.status, result.message));
    }
  }

  function openEdit(e: ElectionItem) {
    setEditing(e);
    setForm({
      name: e.name,
      type: e.type,
      status: e.status,
      date: e.date,
      state: e.state,
      constituencyId: e.constituency?.id ?? '',
      replaceCoverage: e.pollingUnits === 0,
    });
    setTouched(false);
    setSaveError('');
    setCandidateName('');
    setCandidateParty('');
    setCandidateError('');
    setDeclarationError('');
    setDeclarationHistory([]);
    setCandidates([]);
    if (e.constituency) {
      void Promise.all([loadCandidates(e.id), loadDeclaration(e.id)]);
    }
    setFormOpen(true);
  }

  async function addCandidate() {
    if (!editing || !candidateName.trim() || !candidateParty.trim()) return;
    setCandidateSaving(true);
    setCandidateError('');
    const result = await apiFetch<ContestCandidate>(
      `/elections/${encodeURIComponent(editing.id)}/candidates`,
      {
        method: 'POST',
        body: JSON.stringify({
          name: candidateName.trim(),
          partyCode: candidateParty.trim().toUpperCase(),
          ballotNumber: candidates.length + 1,
        }),
      },
    );
    if (result.ok) {
      setCandidates(current => [...current, result.data]);
      setCandidateName('');
      setCandidateParty('');
    } else {
      setCandidateError(apiErrorMessage(result.status, result.message));
    }
    setCandidateSaving(false);
  }

  async function removeCandidate(candidateId: string) {
    if (!editing) return;
    setCandidateSaving(true);
    setCandidateError('');
    const result = await apiFetch<{ ok: true }>(
      `/elections/${encodeURIComponent(editing.id)}/candidates?candidateId=${encodeURIComponent(candidateId)}`,
      { method: 'DELETE' },
    );
    if (result.ok) setCandidates(current => current.filter(candidate => candidate.id !== candidateId));
    else setCandidateError(apiErrorMessage(result.status, result.message));
    setCandidateSaving(false);
  }

  async function saveDeclaration() {
    if (!editing || !declarationSource.trim()) return;
    if (declarationOutcome === 'declared' && !declarationWinnerId) return;
    setDeclarationSaving(true);
    setDeclarationError('');
    const result = await apiFetch<{ ok: true }>(
      `/elections/${encodeURIComponent(editing.id)}/declaration`,
      {
        method: 'POST',
        body: JSON.stringify({
          outcome: declarationOutcome,
          winnerCandidateId: declarationOutcome === 'declared' ? declarationWinnerId : null,
          source: declarationSource.trim(),
          note: declarationNote.trim() || null,
        }),
      },
    );
    if (result.ok) await loadDeclaration(editing.id);
    else setDeclarationError(apiErrorMessage(result.status, result.message));
    setDeclarationSaving(false);
  }

  const nameValid = form.name.trim().length > 0;
  const dateValid = /^\d{4}-\d{2}-\d{2}$/.test(form.date);
  const usesNationalCoverage = NATIONAL_ELECTION_TYPES.has(form.type);
  const constituencyLevel = LEGISLATIVE_LEVEL[form.type];
  const usesConstituencyCoverage = Boolean(constituencyLevel);
  const availableConstituencies = constituencies.filter(option =>
    option.level === constituencyLevel
    && option.state === (form.state === 'FCT - Abuja' ? 'FCT' : form.state),
  );
  const selectedConstituency = availableConstituencies.find(option =>
    option.id === form.constituencyId,
  );
  const stateCoverage = coverageCatalog?.states?.find(option => option.name === form.state);
  const stateValid = usesNationalCoverage
    ? form.state === 'National'
    : form.state.trim().length > 0 && form.state !== 'National';
  const replacingCoverage = !editing || form.replaceCoverage;
  const coverageValid = !replacingCoverage
    || (!!coverageCatalog && (
      usesNationalCoverage
      || (usesConstituencyCoverage
        ? selectedConstituency?.membershipStatus === 'resolved'
        : !!stateCoverage)
    ));
  const formValid = nameValid && dateValid && stateValid && coverageValid;

  function selectElectionType(type: ElectionItem['type']) {
    const nextUsesNational = NATIONAL_ELECTION_TYPES.has(type);
    setForm(current => ({
      ...current,
      type,
      state: nextUsesNational
        ? 'National'
        : current.state === 'National' ? '' : current.state,
      constituencyId: '',
      replaceCoverage: editing ? true : current.replaceCoverage,
    }));
  }

  async function save() {
    setTouched(true);
    if (!formValid) return;
    setSaving(true);
    setSaveError('');

    const body: Record<string, unknown> = {
      name: form.name.trim(),
      type: form.type,
      status: form.status,
      election_date: form.date,
      state: form.state.trim(),
    };
    if (replacingCoverage) {
      body.polling_unit_coverage = usesNationalCoverage
        ? { mode: 'national' }
        : usesConstituencyCoverage
          ? { mode: 'constituency', constituency_id: form.constituencyId }
          : { mode: 'state', state: form.state.trim() };
    }

    let res;
    if (editing) {
      res = await apiFetch(`/elections/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    } else {
      res = await apiFetch('/elections', {
        method: 'POST',
        body: JSON.stringify(body),
      });
    }

    setSaving(false);
    if (res.ok) {
      setFormOpen(false);
      await fetchElections();
    } else {
      setSaveError(apiErrorMessage(res.status, res.message));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    const res = await apiFetch(`/elections/${encodeURIComponent(deleteTarget.id)}`, {
      method: 'DELETE',
    });
    setDeleting(false);
    if (res.ok) {
      setDeleteTarget(null);
      await fetchElections();
    } else {
      setDeleteError(apiErrorMessage(res.status, res.message));
    }
  }

  /* ─── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1200px] mx-auto">
      <PageHeader
        icon={Vote}
        title="Election Management"
        subtitle="Create, edit and retire elections across every jurisdiction"
        actions={
          <button onClick={openCreate} className="btn-primary inline-flex items-center gap-2 text-sm">
            <Plus size={16} /> Add new election
          </button>
        }
      />

      {/* server-backed info note */}
      <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 mb-5 border border-default bg-dim/50">
        <Info size={14} className="text-accent mt-0.5 shrink-0" />
        <p className="text-xs text-muted leading-snug">
          Elections are managed server-side. Changes are immediately visible to all admin roles.
          Polling unit scope (code, name, state, LGA, ward, registered voters) controls eyewitness gating per election.
        </p>
      </div>

      <StatGrid stats={stats} />

      {/* loading / error state */}
      {loadState === 'loading' && (
        <div className="flex items-center justify-center gap-2 py-10 text-muted text-sm">
          <Loader2 size={18} className="animate-spin" /> Loading elections…
        </div>
      )}
      {loadState === 'error' && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <ServerCrash size={28} className="text-red-500" />
          <p className="text-sm text-red-600 font-semibold">Could not load elections</p>
          <p className="text-xs text-muted max-w-xs">{loadError}</p>
          <button onClick={fetchElections}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline">
            <RefreshCw size={13} /> Try again
          </button>
        </div>
      )}

      {loadState !== 'loading' && loadState !== 'error' && (
        <>
          {/* toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
              {PHASE_TABS.map(t => {
                const n = t.key === 'all' ? counts.total : counts[t.key];
                const active = tab === t.key;
                return (
                  <button key={t.key} onClick={() => setTab(t.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5
                      ${active ? 'bg-accent text-white' : 'text-secondary hover:bg-dim'}`}>
                    {t.label}
                    <span className={`text-[10px] rounded-full px-1.5 py-px ${active ? 'bg-white/25' : 'bg-black/10 dark:bg-white/10'}`}>{n}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 lg:ml-auto">
              <div className="relative">
                <select value={typeF} onChange={e => setTypeF(e.target.value as typeof typeF)}
                  className="appearance-none h-9 pl-3 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer">
                  <option value="all">All types</option>
                  {ELECTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <ChevronDown size={14} className="text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
              </div>
              <div className="relative flex-1 min-w-[160px] max-w-xs">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search elections…"
                  className="input-field !py-2 !pl-9 text-sm" />
              </div>
            </div>
          </div>

          <SectionCard noPad>
            {shown.length === 0 ? (
              <EmptyState icon={Vote} title="No elections match" sub="Try a different phase, type or search term — or add a new election." />
            ) : (
              <>
                <div className="hidden lg:block">
                  <Table head={
                    <>
                      <Th>Election</Th><Th>Type</Th><Th>Date</Th><Th>State</Th>
                      <Th className="text-right">Polling units</Th>
                      <Th>Status</Th><Th className="text-right">Actions</Th>
                    </>
                  }>
                    {shown.map(e => (
                      <tr key={e.id} className="hover:bg-dim/50 transition-colors">
                        <Td>
                          <p className="font-semibold text-primary leading-tight">{e.name}</p>
                          <p className="text-[11px] font-data text-muted mt-0.5">{e.id}</p>
                        </Td>
                        <Td className="whitespace-nowrap">{e.type}</Td>
                        <Td className="whitespace-nowrap">{fmtElectionDate(e.date)}</Td>
                        <Td className="whitespace-nowrap">{e.state}</Td>
                        <Td className="text-right font-data text-primary">{e.pollingUnits.toLocaleString('en-US')}</Td>
                        <Td><Pill cls={ELECTION_STATUS_META[e.status]?.cls ?? ''}>{ELECTION_STATUS_META[e.status]?.label ?? e.status}</Pill></Td>
                        <Td>
                          <div className="flex items-center justify-end gap-1.5">
                            <button onClick={() => openEdit(e)} title="Edit"
                              className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-dim hover:text-primary transition-colors">
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => { setDeleteError(''); setDeleteTarget(e); }} title="Delete"
                              className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-red-500/10 hover:text-red-600 hover:border-red-500/30 transition-colors">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </Td>
                      </tr>
                    ))}
                  </Table>
                </div>
                <div className="lg:hidden divide-y divide-dim">
                  {shown.map(e => (
                    <div key={e.id} className="p-4 flex flex-col gap-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-primary leading-tight">{e.name}</p>
                          <p className="text-[11px] font-data text-muted mt-0.5">{e.id}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button onClick={() => openEdit(e)} title="Edit"
                            className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-dim hover:text-primary transition-colors">
                            <Pencil size={14} />
                          </button>
                          <button onClick={() => { setDeleteError(''); setDeleteTarget(e); }} title="Delete"
                            className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-red-500/10 hover:text-red-600 hover:border-red-500/30 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs bg-dim/30 rounded-xl p-3">
                        <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Date</span><span className="font-medium text-secondary whitespace-nowrap">{fmtElectionDate(e.date)}</span></div>
                        <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Status</span><Pill cls={ELECTION_STATUS_META[e.status]?.cls ?? ''}>{ELECTION_STATUS_META[e.status]?.label ?? e.status}</Pill></div>
                        <div className="col-span-2"><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">State / Type</span><span className="font-medium text-secondary">{e.state} · {e.type}</span></div>
                        <div className="col-span-2"><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Polling Units</span><span className="font-data font-medium text-secondary">{e.pollingUnits.toLocaleString('en-US')}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </SectionCard>

          <p className="text-xs text-muted mt-3">Showing <span className="font-bold text-secondary">{shown.length}</span> of {counts.total} elections</p>
        </>
      )}

      <SectionCard
        title="Official constituency results"
        subtitle="Browse every official seat, its boundary-readiness status, and any approved 2027 collation"
      >
        <div className="flex flex-wrap gap-2 mb-4">
          {([
            ['senatorial', 'Senate'],
            ['federal', 'House of Reps'],
            ['state_assembly', 'State Assembly'],
          ] as const).map(([level, label]) => (
            <button
              key={level}
              type="button"
              onClick={() => setCatalogLevel(level)}
              className={catalogLevel === level ? 'btn-primary text-xs' : 'btn-secondary text-xs'}
            >
              {label}
            </button>
          ))}
        </div>
        <LegislativeConstituencyBrowser level={catalogLevel} />
      </SectionCard>

      {/* ── create / edit modal ─────────────────────────────────────────── */}
      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false); }}
        title={editing ? 'Edit election' : 'Add new election'}
        wide
        footer={
          <>
            <button onClick={() => setFormOpen(false)} disabled={saving} className="btn-secondary text-sm disabled:opacity-50">Cancel</button>
            <button onClick={save} disabled={saving || (touched && !formValid)}
              className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              {saving
                ? <><Loader2 size={15} className="animate-spin" /> Saving…</>
                : editing
                  ? <><Pencil size={15} /> Save changes</>
                  : <><Plus size={15} /> Create election</>}
            </button>
          </>
        }
      >
        {saveError && (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 mb-4">
            <AlertTriangle size={15} className="text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600 font-semibold leading-snug">{saveError}</p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Election name" required error={touched && !nameValid ? 'Name is required' : ''} full>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Lagos State Governorship 2026" className="input-field text-sm" />
          </Field>

          <Field label="Type" required>
            <SelectInput value={form.type} onChange={v => selectElectionType(v as ElectionItem['type'])}
              options={ELECTION_TYPES} />
          </Field>

          <Field label="Status" required>
            <SelectInput value={form.status} onChange={v => setForm(f => ({ ...f, status: v as ElectionItem['status'] }))}
              options={(['upcoming', 'active', 'collation', 'concluded'] as ElectionItem['status'][])}
              labels={s => ELECTION_STATUS_META[s as ElectionItem['status']].label} />
          </Field>

          <Field label="Election date" required error={touched && !dateValid ? 'Pick a date' : ''}>
            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              className="input-field text-sm" />
          </Field>

          <Field label="State / jurisdiction" required error={touched && !stateValid ? 'State is required' : ''}>
            <SelectInput
              value={form.state}
              onChange={v => setForm(f => ({
                ...f,
                state: v,
                constituencyId: '',
                replaceCoverage: editing ? true : f.replaceCoverage,
              }))}
              options={usesNationalCoverage
                ? ['National']
                : ['', ...NIGERIA_STATES.filter(state => state !== 'National')]}
              labels={v => (v === '' ? 'Select state / jurisdiction…' : v)}
            />
          </Field>

          {usesConstituencyCoverage && (
            <Field
              label={form.type === 'Senatorial' ? 'Senatorial district' : 'Constituency'}
              required
              error={touched && !selectedConstituency ? 'Select an official INEC constituency' : ''}
              full
            >
              <SelectInput
                value={form.constituencyId}
                onChange={v => setForm(current => ({
                  ...current,
                  constituencyId: v,
                  replaceCoverage: editing ? true : current.replaceCoverage,
                }))}
                options={['', ...availableConstituencies.map(option => option.id)]}
                labels={value => {
                  if (!value) return form.state
                    ? 'Select constituency…'
                    : 'Select a state first…';
                  const option = availableConstituencies.find(item => item.id === value);
                  if (!option) return value;
                  return `${option.code} · ${option.name}${option.membershipStatus === 'unresolved' ? ' — boundary review required' : ''}`;
                }}
              />
              {selectedConstituency?.membershipStatus === 'unresolved' && (
                <div className="mt-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  This official seat cannot be activated yet: {selectedConstituency.unresolvedReason}
                </div>
              )}
            </Field>
          )}

          <Field
            label="Polling unit coverage"
            hint="Controls which election-specific polling units can be assigned to eyewitness reporters"
            full
            required
            error={touched && !coverageValid ? 'Polling-unit coverage is required' : ''}
          >
            {coverageError ? (
              <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-3">
                <p className="text-xs font-semibold text-red-600">{coverageError}</p>
                <button
                  type="button"
                  onClick={() => void fetchCoverageCatalog()}
                  className="mt-2 text-xs font-bold text-red-600 hover:underline"
                >
                  Try loading coverage again
                </button>
              </div>
            ) : editing && !form.replaceCoverage ? (
              <div className="rounded-xl border border-default bg-dim/40 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <p className="text-sm font-bold text-primary">Keep existing coverage</p>
                  <p className="text-xs text-muted mt-1">
                    {editing.pollingUnits.toLocaleString('en-US')} polling units are currently attached.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm(current => ({ ...current, replaceCoverage: true }))}
                  className="btn-secondary text-xs whitespace-nowrap"
                >
                  Replace coverage
                </button>
              </div>
            ) : !coverageCatalog ? (
              <div className="rounded-xl border border-default bg-dim/40 px-4 py-5 flex items-center gap-2 text-sm text-muted">
                <Loader2 size={15} className="animate-spin" /> Loading official polling-unit register…
              </div>
            ) : (
              <div className="rounded-xl border border-accent/25 bg-accent/5 p-4">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-primary">
                      {usesNationalCoverage
                        ? 'National — all 36 states and the FCT'
                        : usesConstituencyCoverage
                          ? selectedConstituency
                            ? `${selectedConstituency.code} · ${selectedConstituency.name}`
                            : 'Select a constituency above'
                        : stateCoverage
                          ? `All polling units in ${stateCoverage.name}`
                          : 'Select a state above'}
                    </p>
                    <p className="text-xs text-muted mt-1">
                      {usesNationalCoverage
                        ? `${coverageCatalog.national.pollingUnitCount.toLocaleString('en-US')} polling units selected`
                        : usesConstituencyCoverage
                          ? selectedConstituency?.pollingUnitCount != null
                            ? `${selectedConstituency.pollingUnitCount.toLocaleString('en-US')} polling units selected · 2023 boundaries reused for 2027`
                            : 'This boundary remains blocked until INEC publishes enough detail to map its wards.'
                        : stateCoverage
                          ? `${stateCoverage.pollingUnitCount.toLocaleString('en-US')} polling units selected`
                          : 'The complete state register will be selected automatically.'}
                    </p>
                    <p className="text-[10px] text-muted mt-2">Source: {coverageCatalog.source}</p>
                  </div>
                  {editing && (
                    <button
                      type="button"
                      onClick={() => setForm(current => ({
                        ...current,
                        type: editing.type,
                        state: editing.state,
                        constituencyId: editing.constituency?.id ?? '',
                        replaceCoverage: false,
                      }))}
                      className="text-xs font-bold text-muted hover:text-primary whitespace-nowrap"
                    >
                      Keep existing instead
                    </button>
                  )}
                </div>
                {editing && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                    <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                    Replacing coverage also removes existing reporter assignments and is blocked after any result submission.
                  </div>
                )}
              </div>
            )}
          </Field>

          {editing && usesConstituencyCoverage && (
            <Field
              label="Candidate ballot"
              hint="Candidate changes are locked as soon as the first polling-unit report is submitted"
              full
            >
              <div className="rounded-xl border border-default overflow-hidden">
                {candidates.length > 0 && (
                  <div className="divide-y divide-[var(--border-dim)]">
                    {candidates.map(candidate => (
                      <div key={candidate.id} className="flex items-center gap-3 px-3 py-2.5">
                        <span className="w-7 h-7 rounded-lg bg-dim flex items-center justify-center text-[10px] font-bold text-primary">
                          {candidate.partyCode}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-primary truncate">{candidate.name}</div>
                          <div className="text-[10px] text-muted">Ballot position {candidate.ballotNumber ?? '—'}</div>
                        </div>
                        <button
                          type="button"
                          disabled={candidateSaving || declarationHistory.length > 0}
                          onClick={() => void removeCandidate(candidate.id)}
                          className="p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                          aria-label={`Remove ${candidate.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid sm:grid-cols-[1fr_7rem_auto] gap-2 p-3 bg-dim/30">
                  <input
                    value={candidateName}
                    onChange={event => setCandidateName(event.target.value)}
                    placeholder="Candidate full name"
                    className="input-field text-xs"
                  />
                  <input
                    value={candidateParty}
                    onChange={event => setCandidateParty(event.target.value.toUpperCase())}
                    placeholder="Party code"
                    maxLength={20}
                    className="input-field text-xs uppercase"
                  />
                  <button
                    type="button"
                    disabled={
                      candidateSaving
                      || declarationHistory.length > 0
                      || !candidateName.trim()
                      || !candidateParty.trim()
                    }
                    onClick={() => void addCandidate()}
                    className="btn-secondary text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {candidateSaving ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}
                    Add
                  </button>
                </div>
                {declarationHistory.length > 0 && (
                  <div className="px-3 pb-3 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    This ballot is permanently locked because an authoritative decision has been recorded.
                  </div>
                )}
              </div>
              {candidateError && <span className="text-xs text-red-600">{candidateError}</span>}
            </Field>
          )}

          {editing && usesConstituencyCoverage && (
            <Field
              label="Authoritative result decision"
              hint="Arithmetic can show a leader, but only a separately recorded authority decision can declare a winner"
              full
            >
              <div className="rounded-xl border border-default p-3 flex flex-col gap-3">
                <div className="grid sm:grid-cols-2 gap-2">
                  <select
                    value={declarationOutcome}
                    onChange={event => setDeclarationOutcome(event.target.value as 'declared' | 'disputed')}
                    className="input-field text-xs"
                  >
                    <option value="declared">Declared winner</option>
                    <option value="disputed">Disputed result</option>
                  </select>
                  {declarationOutcome === 'declared' && (
                    <select
                      value={declarationWinnerId}
                      onChange={event => setDeclarationWinnerId(event.target.value)}
                      className="input-field text-xs"
                    >
                      <option value="">Select declared winner…</option>
                      {candidates.map(candidate => (
                        <option key={candidate.id} value={candidate.id}>
                          {candidate.partyCode} · {candidate.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <input
                  value={declarationSource}
                  onChange={event => setDeclarationSource(event.target.value)}
                  placeholder="Authoritative source or declaration reference"
                  className="input-field text-xs"
                />
                <textarea
                  value={declarationNote}
                  onChange={event => setDeclarationNote(event.target.value)}
                  placeholder="Optional note"
                  rows={2}
                  className="input-field text-xs resize-y"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void saveDeclaration()}
                    disabled={
                      declarationSaving
                      || !declarationSource.trim()
                      || (declarationOutcome === 'declared' && !declarationWinnerId)
                    }
                    className="btn-primary text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {declarationSaving
                      ? <Loader2 size={13} className="animate-spin" />
                      : <CheckCircle2 size={13} />}
                    Record decision
                  </button>
                </div>
                {declarationError && <div className="text-xs text-red-600">{declarationError}</div>}
                {declarationHistory.length > 0 && (
                  <div className="border-t border-default pt-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">
                      Append-only decision history
                    </div>
                    <div className="flex flex-col gap-2 max-h-36 overflow-y-auto">
                      {declarationHistory.map((decision, index) => (
                        <div key={decision.id ?? `${decision.decidedAt}-${index}`} className="rounded-lg bg-dim/50 px-3 py-2">
                          <div className="text-xs font-semibold text-primary">
                            {decision.outcome === 'declared'
                              ? `Declared: ${decision.winnerParty ?? ''} ${decision.winnerName ?? ''}`.trim()
                              : 'Result marked disputed'}
                          </div>
                          <div className="text-[10px] text-muted mt-0.5">
                            {decision.source}
                            {decision.decidedAt ? ` · ${new Date(decision.decidedAt).toLocaleString('en-NG')}` : ''}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Field>
          )}
        </div>
      </Modal>

      {/* ── delete confirm modal ────────────────────────────────────────── */}
      <Modal
        open={!!deleteTarget}
        onClose={() => { if (!deleting) setDeleteTarget(null); }}
        title="Delete election"
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="btn-secondary text-sm disabled:opacity-50">Cancel</button>
            <button onClick={confirmDelete} disabled={deleting}
              className="inline-flex items-center gap-2 text-sm font-semibold rounded-xl px-4 py-2 bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              {deleting
                ? <><Loader2 size={15} className="animate-spin" /> Deleting…</>
                : <><Trash2 size={15} /> Delete election</>}
            </button>
          </>
        }
      >
        {deleteError && (
          <div className="flex items-start gap-2 rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 mb-4">
            <AlertTriangle size={15} className="text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600 font-semibold leading-snug">{deleteError}</p>
          </div>
        )}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm text-primary font-semibold leading-snug">Remove &ldquo;{deleteTarget?.name}&rdquo;?</p>
            <p className="text-sm text-muted mt-1 leading-snug">
              This permanently removes the election and its configuration from the server. This action cannot be undone.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ─── form helpers ──────────────────────────────────────────────────────── */
function Field({
  label, required, error, hint, full, children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? 'sm:col-span-2' : ''}`}>
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
      {hint && <span className="text-[10px] text-muted leading-snug -mt-1">{hint}</span>}
      {children}
      {error && <span className="inline-flex items-center gap-1 text-[11px] text-red-600 font-semibold"><X size={11} />{error}</span>}
    </label>
  );
}

function SelectInput({
  value, onChange, options, labels,
}: { value: string; onChange: (v: string) => void; options: readonly string[]; labels?: (v: string) => string }) {
  return (
    <div className="relative">
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none w-full input-field text-sm pr-8 cursor-pointer">
        {options.map(o => <option key={o} value={o}>{labels ? labels(o) : o}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
    </div>
  );
}
