'use client';

import { useMemo, useRef, useState } from 'react';
import {
  IdCard, Users, CheckCircle2, Clock, XCircle, Plus, Upload, Pencil, Trash2, Search, ChevronDown,
  AlertTriangle, X, FileSpreadsheet, Download, UserCircle, Vote, Briefcase, MapPin, Filter,
} from 'lucide-react';
import {
  PageHeader, StatGrid, SectionCard, Pill, Table, Th, Td, EmptyState, Modal, DemoNote,
  type Stat,
} from '@/components/super-admin/ui';
import {
  CANDIDATE_STATUS_META, CANDIDATE_POSITIONS, type CandidateItem, type CandidateStatus,
} from '@/data/superAdminMock';
import { useSuperAdmin } from '@/context/SuperAdminContext';

const STATUS_TABS: { key: 'all' | CandidateStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'approved', label: 'Approved' },
  { key: 'pending', label: 'Pending' },
  { key: 'rejected', label: 'Rejected' },
];

const STATUS_OPTIONS: CandidateStatus[] = ['approved', 'pending', 'rejected'];
const GENDER_OPTIONS = ['', 'Male', 'Female'] as const;

type CForm = {
  name: string;
  age: string;
  gender: string;
  qualification: string;
  deputyName: string;
  deputyAge: string;
  deputyGender: string;
  deputyQualification: string;
  party: string;
  position: string;
  region: string;
  state: string;
  election: string;
  status: CandidateStatus;
  votes: string;
  imageUrl: string;
};

const EMPTY_FORM: CForm = {
  name: '', age: '', gender: '', qualification: '',
  deputyName: '', deputyAge: '', deputyGender: '', deputyQualification: '',
  party: '', position: '', region: '', state: '', election: '', status: 'pending',
  votes: '', imageUrl: '',
};

export default function CandidatesView() {
  const { candidates, parties, elections, addCandidate, addCandidatesBulk, updateCandidate, deleteCandidate, log } = useSuperAdmin();

  const electionName = useMemo(() => {
    const m = new Map(elections.map(e => [e.id, e.name]));
    return (id: string) => m.get(id) ?? id;
  }, [elections]);

  const partyMeta = useMemo(() => {
    const m = new Map(parties.map(p => [p.code, { name: p.name, color: p.color, logoUrl: p.logoUrl }]));
    return (code: string) => m.get(code);
  }, [parties]);

  const [tab, setTab] = useState<'all' | CandidateStatus>('all');
  const [electionF, setElectionF] = useState<'all' | string>('all');
  const [partyF, setPartyF] = useState<'all' | string>('all');
  const [positionF, setPositionF] = useState<'all' | string>('all');
  const [q, setQ] = useState('');

  const [editing, setEditing] = useState<CandidateItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<CForm>(EMPTY_FORM);
  const [touched, setTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CandidateItem | null>(null);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRows, setBulkRows] = useState<Omit<CandidateItem, 'id'>[]>([]);
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);
  const [bulkFileName, setBulkFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => ({
    total: candidates.length,
    approved: candidates.filter(c => c.status === 'approved').length,
    pending: candidates.filter(c => c.status === 'pending').length,
    rejected: candidates.filter(c => c.status === 'rejected').length,
  }), [candidates]);

  const stats: Stat[] = [
    { icon: IdCard, label: 'Total candidates', value: counts.total, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: CheckCircle2, label: 'Approved', value: counts.approved, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-500/10' },
    { icon: Clock, label: 'Pending', value: counts.pending, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10' },
    { icon: XCircle, label: 'Rejected', value: counts.rejected, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-500/10' },
  ];

  const positions = useMemo(() => {
    const set = new Set<string>(CANDIDATE_POSITIONS as readonly string[]);
    candidates.forEach(c => set.add(c.position));
    return Array.from(set);
  }, [candidates]);

  const filtersActive = tab !== 'all' || electionF !== 'all' || partyF !== 'all' || positionF !== 'all' || q.trim() !== '';

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return candidates.filter(c => {
      if (tab !== 'all' && c.status !== tab) return false;
      if (electionF !== 'all' && c.election !== electionF) return false;
      if (partyF !== 'all' && c.party !== partyF) return false;
      if (positionF !== 'all' && c.position !== positionF) return false;
      if (term && !`${c.name} ${c.party} ${c.region} ${c.state} ${c.deputyName ?? ''}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [candidates, tab, electionF, partyF, positionF, q]);

  function clearFilters() {
    setTab('all'); setElectionF('all'); setPartyF('all'); setPositionF('all'); setQ('');
  }

  /* ── single add / edit ─────────────────────────────────────────────────── */
  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setTouched(false);
    setFormOpen(true);
  }
  function openEdit(c: CandidateItem) {
    setEditing(c);
    setForm({
      name: c.name,
      age: c.age != null ? String(c.age) : '',
      gender: c.gender ?? '',
      qualification: c.qualification ?? '',
      deputyName: c.deputyName ?? '',
      deputyAge: c.deputyAge != null ? String(c.deputyAge) : '',
      deputyGender: c.deputyGender ?? '',
      deputyQualification: c.deputyQualification ?? '',
      party: c.party,
      position: c.position,
      region: c.region,
      state: c.state,
      election: c.election,
      status: c.status,
      votes: c.votes != null ? String(c.votes) : '',
      imageUrl: c.imageUrl ?? '',
    });
    setTouched(false);
    setFormOpen(true);
  }

  const nameValid = form.name.trim().length > 0;
  const partyValid = form.party.trim().length > 0;
  const positionValid = form.position.trim().length > 0;
  const electionValid = form.election.trim().length > 0;
  const formValid = nameValid && partyValid && positionValid && electionValid;

  function save() {
    setTouched(true);
    if (!formValid) return;
    const payload: Omit<CandidateItem, 'id'> = {
      name: form.name.trim(),
      age: toNum(form.age),
      gender: form.gender ? (form.gender as 'Male' | 'Female') : undefined,
      qualification: form.qualification.trim() || undefined,
      deputyName: form.deputyName.trim() || undefined,
      deputyAge: toNum(form.deputyAge),
      deputyGender: form.deputyGender ? (form.deputyGender as 'Male' | 'Female') : undefined,
      deputyQualification: form.deputyQualification.trim() || undefined,
      party: form.party.trim().toUpperCase(),
      position: form.position,
      region: form.region.trim(),
      state: form.state.trim(),
      election: form.election,
      status: form.status,
      votes: toNum(form.votes),
      imageUrl: form.imageUrl.trim() || undefined,
    };
    if (editing) {
      updateCandidate(editing.id, payload);
      log('Updated candidate', `${payload.name} (${payload.party})`);
    } else {
      addCandidate(payload);
      log('Added candidate', `${payload.name} (${payload.party})`);
    }
    setFormOpen(false);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteCandidate(deleteTarget.id);
    log('Deleted candidate', `${deleteTarget.name} (${deleteTarget.party})`, true);
    setDeleteTarget(null);
  }

  /* ── bulk CSV ───────────────────────────────────────────────────────────── */
  function openBulk() {
    setBulkRows([]);
    setBulkErrors([]);
    setBulkFileName('');
    setBulkOpen(true);
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBulkFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const { rows, errors } = parseCandidatesCsv(String(reader.result ?? ''), resolveElection, resolveParty);
      setBulkRows(rows);
      setBulkErrors(errors);
    };
    reader.readAsText(file);
  }

  const resolveElection = (value: string): string => {
    const v = value.trim().toLowerCase();
    const byId = elections.find(e => e.id.toLowerCase() === v);
    if (byId) return byId.id;
    const byName = elections.find(e => e.name.toLowerCase() === v);
    if (byName) return byName.id;
    return value.trim();
  };
  const resolveParty = (value: string): string => {
    const v = value.trim().toLowerCase();
    const byCode = parties.find(p => p.code.toLowerCase() === v);
    if (byCode) return byCode.code;
    const byName = parties.find(p => p.name.toLowerCase() === v);
    if (byName) return byName.code;
    return value.trim().toUpperCase();
  };

  function importBulk() {
    if (bulkRows.length === 0) return;
    addCandidatesBulk(bulkRows);
    log('Bulk imported candidates', `${bulkRows.length} candidate${bulkRows.length === 1 ? '' : 's'} from ${bulkFileName || 'CSV'}`);
    setBulkOpen(false);
  }

  const csvTemplate =
    'name,age,gender,qualification,deputy,deputyage,deputygender,deputyqualification,party,position,region,state,election,status,votes\n' +
    'Babajide Sanwo-Olu,60,Male,"B.Sc, MBA",Obafemi Hamzat,60,Male,"B.Sc, PhD",APC,Governor,Lagos,Lagos,Lagos State Governorship 2026,approved,\n' +
    'Peter Obi,64,Male,"B.A, MBA",Yusuf Datti Baba-Ahmed,56,Male,PhD,LP,President,National,National,2027 Presidential Election,approved,\n';
  const templateHref = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvTemplate);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1280px] mx-auto pb-safe">
      <PageHeader
        icon={IdCard}
        title="Candidates Management"
        subtitle="Add party candidates one at a time or in bulk, manage their details and view them per election"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={openBulk} className="btn-secondary inline-flex items-center gap-2 text-sm min-h-[40px] px-3">
              <Upload size={16} /> Bulk upload CSV
            </button>
            <button onClick={openCreate} className="btn-primary inline-flex items-center gap-2 text-sm min-h-[40px] px-3">
              <Plus size={16} /> Add single candidate
            </button>
          </div>
        }
      />

      <DemoNote>
        Changes here are saved to this browser only (simulated). Add a single candidate, import many at once from a
        CSV, edit or remove candidates, and filter the list by election, political party, position or status.
      </DemoNote>

      <StatGrid stats={stats} />

      {/* status tabs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide mb-4 pb-1">
        {STATUS_TABS.map(t => {
          const n = t.key === 'all' ? counts.total : counts[t.key];
          const active = tab === t.key;
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2 sm:px-3 sm:py-1.5 rounded-xl sm:rounded-lg text-sm sm:text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-2 min-h-[40px] sm:min-h-0 border sm:border-transparent
                ${active ? 'bg-accent border-accent text-white' : 'bg-page sm:bg-transparent border-default text-secondary hover:bg-dim'}`}>
              {t.label}
              <span className={`text-[10px] rounded-full px-1.5 py-px ${active ? 'bg-white/25' : 'bg-black/10 dark:bg-white/10'}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {/* filters bar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 mb-4">
        <div className="flex overflow-x-auto scrollbar-hide gap-2 pb-1">
          <SelectFilter icon={Vote} value={electionF} onChange={setElectionF}
            options={[{ v: 'all', label: 'All elections' }, ...elections.map(e => ({ v: e.id, label: e.name }))]} />
          <SelectFilter icon={Filter} value={partyF} onChange={setPartyF}
            options={[{ v: 'all', label: 'All parties' }, ...parties.map(p => ({ v: p.code, label: `${p.code} — ${p.name}` }))]} />
          <SelectFilter icon={Briefcase} value={positionF} onChange={setPositionF}
            options={[{ v: 'all', label: 'All positions' }, ...positions.map(p => ({ v: p, label: p }))]} />
        </div>

        <div className="relative flex-1 min-w-[160px] lg:max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, party, region…"
            className="input-field !py-2 !pl-9 text-sm min-h-[40px]" />
        </div>

        {filtersActive && (
          <button onClick={clearFilters}
            className="inline-flex items-center gap-1.5 text-sm sm:text-xs font-semibold text-secondary hover:text-primary px-3 py-2 rounded-xl sm:rounded-lg bg-page border border-default sm:border-transparent sm:bg-transparent hover:bg-dim transition-colors whitespace-nowrap min-h-[40px] sm:min-h-0">
            <X size={14} /> Clear filters
          </button>
        )}
      </div>

      <SectionCard noPad>
        {shown.length === 0 ? (
          <EmptyState icon={IdCard} title="No candidates match" sub="Try a different election, party, position or search term — or add a new candidate." />
        ) : (
          <div className="overflow-x-auto">
            <Table head={
              <>
                <Th>Candidate</Th><Th>Qualification</Th><Th>Deputy / Running mate</Th>
                <Th>Party</Th><Th>Position</Th><Th>Election</Th><Th>Status</Th><Th className="text-right">Actions</Th>
              </>
            }>
              {shown.map(c => {
                const meta = partyMeta(c.party);
                const statusMeta = CANDIDATE_STATUS_META[c.status] ?? CANDIDATE_STATUS_META.pending;
                return (
                  <tr key={c.id} className="hover:bg-dim/50 transition-colors">
                    <Td>
                      <div className="flex items-center gap-3">
                        <CandidateAvatar name={c.name} imageUrl={c.imageUrl} color={meta?.color} />
                        <div className="min-w-0">
                          <p className="font-semibold text-primary leading-tight">{c.name}</p>
                          <p className="text-[11px] text-muted mt-0.5">
                            {[c.age != null ? `${c.age} yrs` : null, c.gender].filter(Boolean).join(' · ') || c.id}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-xs text-secondary max-w-[160px]">{c.qualification || <span className="text-muted">—</span>}</Td>
                    <Td>
                      {c.deputyName ? (
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-primary leading-tight">{c.deputyName}</p>
                          <p className="text-[11px] text-muted mt-0.5">
                            {[c.deputyAge != null ? `${c.deputyAge} yrs` : null, c.deputyGender, c.deputyQualification].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted"><UserCircle size={14} /> None</span>
                      )}
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <PartyLogo code={c.party} name={meta?.name} color={meta?.color} logoUrl={meta?.logoUrl} />
                        <div className="min-w-0">
                          <p className="font-data text-xs font-black text-primary">{c.party}</p>
                          {meta?.name && <p className="text-[11px] text-muted leading-tight truncate max-w-[120px]">{meta.name}</p>}
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-secondary">{c.position}</p>
                        {(c.region || c.state) && (
                          <p className="inline-flex items-center gap-1 text-[11px] text-muted mt-0.5">
                            <MapPin size={11} className="shrink-0" />{c.region || c.state}
                          </p>
                        )}
                      </div>
                    </Td>
                    <Td className="text-xs text-secondary max-w-[160px]">{electionName(c.election)}</Td>
                    <Td><Pill cls={statusMeta.cls}>{statusMeta.label}</Pill></Td>
                    <Td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => openEdit(c)} title="Edit"
                          className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-dim hover:text-primary transition-colors bg-page sm:bg-transparent">
                          <Pencil size={14} />
                        </button>
                        <button onClick={() => setDeleteTarget(c)} title="Delete"
                          className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-red-500/10 hover:text-red-600 hover:border-red-500/30 transition-colors bg-page sm:bg-transparent">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </Table>
          </div>
        )}
      </SectionCard>

      <p className="text-xs text-muted mt-3">
        Showing <span className="font-bold text-secondary">{shown.length}</span> of {counts.total} candidates
        {electionF !== 'all' && <> in <span className="font-semibold text-secondary">{electionName(electionF)}</span></>}
        {partyF !== 'all' && <> for <span className="font-semibold text-secondary">{partyF}</span></>}
      </p>

      {/* single create / edit modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit candidate information' : 'Add single candidate'}
        wide
        footer={
          <>
            <button onClick={() => setFormOpen(false)} className="btn-secondary text-sm">Cancel</button>
            <button onClick={save} disabled={touched && !formValid}
              className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              {editing ? <><Pencil size={15} /> Save changes</> : <><Plus size={15} /> Add candidate</>}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Candidate name" required error={touched && !nameValid ? 'Name is required' : ''}>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Enter candidate's full name" className="input-field text-sm" />
          </Field>
          <Field label="Age">
            <input value={form.age} onChange={e => setForm(f => ({ ...f, age: e.target.value }))}
              inputMode="numeric" placeholder="e.g. 58" className="input-field text-sm" />
          </Field>

          <Field label="Gender">
            <SelectInput value={form.gender} onChange={v => setForm(f => ({ ...f, gender: v }))}
              options={GENDER_OPTIONS} labels={v => (v === '' ? 'Select gender…' : v)} />
          </Field>
          <Field label="Qualification">
            <input value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))}
              placeholder="e.g. B.Sc, MBA" className="input-field text-sm" />
          </Field>

          <div className="sm:col-span-2 mt-1 pt-3 border-t border-default">
            <p className="text-xs font-bold uppercase tracking-widest text-muted flex items-center gap-1.5">
              <Users size={13} /> Deputy / running mate <span className="font-medium normal-case tracking-normal text-muted/70">(optional)</span>
            </p>
          </div>
          <Field label="Deputy name">
            <input value={form.deputyName} onChange={e => setForm(f => ({ ...f, deputyName: e.target.value }))}
              placeholder="Enter deputy's full name" className="input-field text-sm" />
          </Field>
          <Field label="Deputy age">
            <input value={form.deputyAge} onChange={e => setForm(f => ({ ...f, deputyAge: e.target.value }))}
              inputMode="numeric" placeholder="e.g. 52" className="input-field text-sm" />
          </Field>
          <Field label="Deputy gender">
            <SelectInput value={form.deputyGender} onChange={v => setForm(f => ({ ...f, deputyGender: v }))}
              options={GENDER_OPTIONS} labels={v => (v === '' ? 'Select gender…' : v)} />
          </Field>
          <Field label="Deputy qualification">
            <input value={form.deputyQualification} onChange={e => setForm(f => ({ ...f, deputyQualification: e.target.value }))}
              placeholder="e.g. B.Sc, LLB" className="input-field text-sm" />
          </Field>

          <div className="sm:col-span-2 mt-1 pt-3 border-t border-default">
            <p className="text-xs font-bold uppercase tracking-widest text-muted flex items-center gap-1.5">
              <Vote size={13} /> Candidacy details
            </p>
          </div>
          <Field label="Political party" required error={touched && !partyValid ? 'Party is required' : ''}>
            <SelectInput value={form.party} onChange={v => setForm(f => ({ ...f, party: v }))}
              options={['', ...parties.map(p => p.code)]}
              labels={v => (v === '' ? 'Select party…' : `${v} — ${partyMeta(v)?.name ?? ''}`)} />
          </Field>
          <Field label="Position" required error={touched && !positionValid ? 'Position is required' : ''}>
            <SelectInput value={form.position} onChange={v => setForm(f => ({ ...f, position: v }))}
              options={['', ...CANDIDATE_POSITIONS]} labels={v => (v === '' ? 'Select position…' : v)} />
          </Field>
          <Field label="Region / constituency">
            <input value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value }))}
              placeholder="e.g. Lagos, Anambra South" className="input-field text-sm" />
          </Field>
          <Field label="State">
            <input value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
              placeholder="e.g. Lagos" className="input-field text-sm" />
          </Field>
          <Field label="Election" required error={touched && !electionValid ? 'Election is required' : ''}>
            <SelectInput value={form.election} onChange={v => setForm(f => ({ ...f, election: v }))}
              options={['', ...elections.map(e => e.id)]}
              labels={v => (v === '' ? 'Select election…' : electionName(v))} />
          </Field>
          <Field label="Status">
            <SelectInput value={form.status} onChange={v => setForm(f => ({ ...f, status: v as CandidateStatus }))}
              options={STATUS_OPTIONS} labels={s => CANDIDATE_STATUS_META[s as CandidateStatus].label} />
          </Field>
          <Field label="Votes (if applicable)">
            <input value={form.votes} onChange={e => setForm(f => ({ ...f, votes: e.target.value }))}
              inputMode="numeric" placeholder="e.g. 1542000" className="input-field text-sm" />
          </Field>
          <Field label="Candidate image URL">
            <input value={form.imageUrl} onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
              placeholder="https://… (optional)" className="input-field text-sm" />
          </Field>
        </div>
      </Modal>

      {/* bulk CSV modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk upload candidates (CSV)"
        wide
        footer={
          <>
            <button onClick={() => setBulkOpen(false)} className="btn-secondary text-sm">Cancel</button>
            <button onClick={importBulk} disabled={bulkRows.length === 0}
              className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              <Upload size={15} /> Import {bulkRows.length > 0 ? `${bulkRows.length} candidate${bulkRows.length === 1 ? '' : 's'}` : 'candidates'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-default bg-dim/50 p-3 text-xs text-secondary leading-relaxed">
            <p className="font-semibold text-primary mb-1">CSV format</p>
            <p>First row must be a header. Columns: <span className="font-data">name, age, gender, qualification, deputy, deputyage, deputygender, deputyqualification, party, position, region, state, election, status, votes</span>.
              Required: <span className="font-semibold">name, party, position, election</span>.
              Party accepts an acronym (e.g. APC) or full name; election accepts its name or ID.
              Status accepts approved / pending / rejected (defaults to pending).</p>
            <a href={templateHref} download="candidates-template.csv"
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-accent hover:underline">
              <Download size={13} /> Download CSV template
            </a>
          </div>

          <button type="button" onClick={() => fileRef.current?.click()}
            className="w-full rounded-xl border-2 border-dashed border-default hover:border-accent/60 hover:bg-dim/40 transition-colors py-8 flex flex-col items-center justify-center gap-2 text-center">
            <FileSpreadsheet size={26} className="text-muted" />
            <span className="text-sm font-semibold text-primary">{bulkFileName || 'Choose a CSV file'}</span>
            <span className="text-xs text-muted">Click to browse — parsed instantly in your browser</span>
          </button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} className="hidden" />

          {bulkErrors.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <p className="font-semibold inline-flex items-center gap-1.5"><AlertTriangle size={13} /> {bulkErrors.length} row{bulkErrors.length === 1 ? '' : 's'} skipped</p>
              <ul className="mt-1 list-disc pl-5 space-y-0.5 max-h-24 overflow-y-auto">
                {bulkErrors.slice(0, 8).map((er, i) => <li key={i}>{er}</li>)}
                {bulkErrors.length > 8 && <li>…and {bulkErrors.length - 8} more</li>}
              </ul>
            </div>
          )}

          {bulkRows.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-muted mb-2">
                Preview — {bulkRows.length} candidate{bulkRows.length === 1 ? '' : 's'} ready
              </p>
              <div className="rounded-xl border border-default overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b border-default text-left">
                      <Th>Name</Th><Th>Party</Th><Th>Position</Th><Th>Election</Th><Th>Status</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dim">
                    {bulkRows.map((r, i) => (
                      <tr key={i}>
                        <Td className="text-primary">{r.name}</Td>
                        <Td className="font-data text-primary">{r.party}</Td>
                        <Td className="text-xs">{r.position}</Td>
                        <Td className="text-xs">{electionName(r.election)}</Td>
                        <Td><Pill cls={CANDIDATE_STATUS_META[r.status].cls}>{CANDIDATE_STATUS_META[r.status].label}</Pill></Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* delete confirm modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete candidate"
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} className="btn-secondary text-sm">Cancel</button>
            <button onClick={confirmDelete}
              className="inline-flex items-center gap-2 text-sm font-semibold rounded-xl px-4 py-2 bg-red-600 text-white hover:bg-red-700 transition-colors">
              <Trash2 size={15} /> Delete candidate
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm text-primary font-semibold leading-snug">Remove “{deleteTarget?.name}” ({deleteTarget?.party})?</p>
            <p className="text-sm text-muted mt-1 leading-snug">
              This permanently removes the candidate and all their details. This action cannot be undone.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ─── candidate image avatar ────────────────────────────────────────────── */
function CandidateAvatar({ name, imageUrl, color }: { name: string; imageUrl?: string; color?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
  const showImg = imageUrl && !imgFailed;
  return (
    <div className="shrink-0">
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={name} onError={() => setImgFailed(true)}
          className="w-10 h-10 rounded-full object-cover bg-white border border-default" />
      ) : (
        <div className="w-10 h-10 rounded-full flex items-center justify-center font-display font-black text-xs text-white border border-black/10"
          style={{ background: color || '#687280' }}>
          {initials}
        </div>
      )}
    </div>
  );
}

/* ─── party logo badge ──────────────────────────────────────────────────── */
function PartyLogo({ code, name, color, logoUrl }: { code: string; name?: string; color?: string; logoUrl?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = logoUrl && !imgFailed;
  return showImg ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoUrl} alt={name || code} onError={() => setImgFailed(true)}
      className="w-7 h-7 rounded-full object-cover bg-white border border-default shrink-0" />
  ) : (
    <div className="w-7 h-7 rounded-full flex items-center justify-center font-display font-black text-[9px] text-white border border-black/10 shrink-0"
      style={{ background: color || '#687280' }}>
      {code.slice(0, 4)}
    </div>
  );
}

/* ─── filter select ─────────────────────────────────────────────────────── */
function SelectFilter({
  icon: Icon, value, onChange, options,
}: { icon: typeof Vote; value: string; onChange: (v: string) => void; options: { v: string; label: string }[] }) {
  return (
    <div className="relative">
      <Icon size={14} className="text-muted pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none h-9 pl-8 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer max-w-[210px] truncate">
        {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
    </div>
  );
}

/* ─── form helpers ──────────────────────────────────────────────────────── */
function Field({
  label, required, error, full, children,
}: { label: string; required?: boolean; error?: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? 'sm:col-span-2' : ''}`}>
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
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

/* ─── utils ─────────────────────────────────────────────────────────────── */
function toNum(s: string): number | undefined {
  const t = s.trim();
  if (!t) return undefined;
  const n = parseInt(t.replace(/[, ]/g, ''), 10);
  return Number.isFinite(n) ? n : undefined;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

function parseCandidatesCsv(
  text: string,
  resolveElection: (v: string) => string,
  resolveParty: (v: string) => string,
): { rows: Omit<CandidateItem, 'id'>[]; errors: string[] } {
  const grid = parseCsv(text).filter(r => r.some(c => c.trim() !== ''));
  const rows: Omit<CandidateItem, 'id'>[] = [];
  const errors: string[] = [];
  if (grid.length < 2) {
    if (grid.length <= 1) errors.push('No data rows found below the header.');
    return { rows, errors };
  }
  const header = grid[0].map(h => h.trim().toLowerCase());
  const idx = (...names: string[]) => {
    for (const n of names) { const i = header.indexOf(n); if (i !== -1) return i; }
    return -1;
  };
  const iName = idx('name', 'candidate name', 'candidate');
  const iAge = idx('age');
  const iGender = idx('gender');
  const iQual = idx('qualification', 'qualifications');
  const iDep = idx('deputy', 'deputy name', 'deputy governor name', 'running mate');
  const iDepAge = idx('deputyage', 'deputy age');
  const iDepGender = idx('deputygender', 'deputy gender');
  const iDepQual = idx('deputyqualification', 'deputy qualification');
  const iParty = idx('party', 'political party', 'acronym');
  const iPosition = idx('position', 'office');
  const iRegion = idx('region', 'constituency', 'region/constituency');
  const iState = idx('state');
  const iElection = idx('election', 'election name');
  const iStatus = idx('status');
  const iVotes = idx('votes', 'vote');

  const gender = (v: string): 'Male' | 'Female' | undefined => {
    const t = v.trim().toLowerCase();
    if (t === 'male' || t === 'm') return 'Male';
    if (t === 'female' || t === 'f') return 'Female';
    return undefined;
  };
  const num = (v: string): number | undefined => {
    const t = v.trim().replace(/[, ]/g, '');
    if (!t) return undefined;
    const n = parseInt(t, 10);
    return Number.isFinite(n) ? n : undefined;
  };

  for (let r = 1; r < grid.length; r++) {
    const cells = grid[r];
    const get = (i: number) => (i >= 0 && i < cells.length ? cells[i].trim() : '');
    const name = get(iName);
    const partyRaw = get(iParty);
    const position = get(iPosition);
    const electionRaw = get(iElection);
    const missing: string[] = [];
    if (!name) missing.push('name');
    if (!partyRaw) missing.push('party');
    if (!position) missing.push('position');
    if (!electionRaw) missing.push('election');
    if (missing.length) { errors.push(`Row ${r + 1}: missing ${missing.join(', ')}.`); continue; }
    const rawStatus = get(iStatus).toLowerCase();
    const status: CandidateStatus = rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';
    rows.push({
      name,
      age: num(get(iAge)),
      gender: gender(get(iGender)),
      qualification: get(iQual) || undefined,
      deputyName: get(iDep) || undefined,
      deputyAge: num(get(iDepAge)),
      deputyGender: gender(get(iDepGender)),
      deputyQualification: get(iDepQual) || undefined,
      party: resolveParty(partyRaw),
      position,
      region: get(iRegion),
      state: get(iState),
      election: resolveElection(electionRaw),
      status,
      votes: num(get(iVotes)),
      imageUrl: undefined,
    });
  }
  return { rows, errors };
}
