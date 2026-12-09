'use client';

import { useMemo, useRef, useState } from 'react';
import {
  Flag, Users, CheckCircle2, Clock, Plus, Upload, Pencil, Trash2, Search, ChevronDown,
  Mail, Phone, AlertTriangle, X, FileSpreadsheet, Download, UserCircle, Vote, ShieldCheck,
} from 'lucide-react';
import {
  PageHeader, StatGrid, SectionCard, Pill, Table, Th, Td, EmptyState, Modal, DemoNote,
  type Stat,
} from '@/components/super-admin/ui';
import { PARTY_STATUS_META, type PartyItem, type PartyStatus } from '@/data/superAdminMock';
import { useSuperAdmin } from '@/context/SuperAdminContext';

const STATUS_TABS: { key: 'all' | PartyStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'pending', label: 'Pending' },
  { key: 'suspended', label: 'Suspended' },
];

const STATUS_OPTIONS: PartyStatus[] = ['active', 'pending', 'suspended'];
const DEFAULT_COLOR = '#687280';

type PForm = {
  name: string;
  code: string;
  logoUrl: string;
  email: string;
  phone: string;
  color: string;
  status: PartyStatus;
  coordinatorName: string;
  coordinatorEmail: string;
  coordinatorPhone: string;
  elections: string[];
};

const EMPTY_FORM: PForm = {
  name: '', code: '', logoUrl: '', email: '', phone: '', color: DEFAULT_COLOR, status: 'pending',
  coordinatorName: '', coordinatorEmail: '', coordinatorPhone: '', elections: [],
};

export default function PartiesView() {
  const { parties, elections, addParty, addPartiesBulk, updateParty, deleteParty, log } = useSuperAdmin();

  const electionName = useMemo(() => {
    const m = new Map(elections.map(e => [e.id, e.name]));
    return (id: string) => m.get(id) ?? id;
  }, [elections]);

  const [tab, setTab] = useState<'all' | PartyStatus>('all');
  const [electionF, setElectionF] = useState<'all' | string>('all');
  const [q, setQ] = useState('');

  const [editing, setEditing] = useState<PartyItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PForm>(EMPTY_FORM);
  const [touched, setTouched] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PartyItem | null>(null);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRows, setBulkRows] = useState<Omit<PartyItem, 'id'>[]>([]);
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);
  const [bulkFileName, setBulkFileName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = useMemo(() => ({
    total: parties.length,
    active: parties.filter(p => p.status === 'active').length,
    pending: parties.filter(p => p.status === 'pending').length,
    suspended: parties.filter(p => p.status === 'suspended').length,
    candidates: parties.reduce((s, p) => s + (p.candidates || 0), 0),
  }), [parties]);

  const stats: Stat[] = [
    { icon: Flag, label: 'Registered parties', value: counts.total, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: CheckCircle2, label: 'Active', value: counts.active, color: 'text-green-600 dark:text-green-400', bg: 'bg-green-500/10' },
    { icon: Clock, label: 'Pending', value: counts.pending, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10' },
    { icon: Users, label: 'Total candidates', value: counts.candidates.toLocaleString('en-US'), color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-500/10' },
  ];

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return parties.filter(p => {
      if (tab !== 'all' && p.status !== tab) return false;
      if (electionF !== 'all' && !p.elections.includes(electionF)) return false;
      if (term && !`${p.name} ${p.code} ${p.email}`.toLowerCase().includes(term)) return false;
      return true;
    });
  }, [parties, tab, electionF, q]);

  /* ── single add / edit ─────────────────────────────────────────────────── */
  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setTouched(false);
    setFormOpen(true);
  }
  function openEdit(p: PartyItem) {
    setEditing(p);
    setForm({
      name: p.name, code: p.code, logoUrl: p.logoUrl ?? '', email: p.email, phone: p.phone,
      color: p.color || DEFAULT_COLOR, status: p.status,
      coordinatorName: p.coordinatorName ?? '', coordinatorEmail: p.coordinatorEmail ?? '', coordinatorPhone: p.coordinatorPhone ?? '',
      elections: [...p.elections],
    });
    setTouched(false);
    setFormOpen(true);
  }

  const nameValid = form.name.trim().length > 0;
  const codeValid = form.code.trim().length > 0;
  const formValid = nameValid && codeValid;

  function save() {
    setTouched(true);
    if (!formValid) return;
    const payload: Omit<PartyItem, 'id'> = {
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      logoUrl: form.logoUrl.trim() || undefined,
      email: form.email.trim(),
      phone: form.phone.trim(),
      color: form.color.trim() || DEFAULT_COLOR,
      status: form.status,
      coordinatorName: form.coordinatorName.trim() || undefined,
      coordinatorEmail: form.coordinatorEmail.trim() || undefined,
      coordinatorPhone: form.coordinatorPhone.trim() || undefined,
      elections: form.elections,
      candidates: editing?.candidates ?? 0,
    };
    if (editing) {
      updateParty(editing.id, payload);
      log('Updated political party', `${payload.name} (${payload.code})`);
    } else {
      addParty(payload);
      log('Registered political party', `${payload.name} (${payload.code})`);
    }
    setFormOpen(false);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    deleteParty(deleteTarget.id);
    log('Deleted political party', `${deleteTarget.name} (${deleteTarget.code})`, true);
    setDeleteTarget(null);
  }

  function toggleElection(id: string) {
    setForm(f => ({
      ...f,
      elections: f.elections.includes(id) ? f.elections.filter(x => x !== id) : [...f.elections, id],
    }));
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
      const { rows, errors } = parsePartiesCsv(String(reader.result ?? ''));
      setBulkRows(rows);
      setBulkErrors(errors);
    };
    reader.readAsText(file);
  }

  function importBulk() {
    if (bulkRows.length === 0) return;
    addPartiesBulk(bulkRows);
    log('Bulk imported political parties', `${bulkRows.length} part${bulkRows.length === 1 ? 'y' : 'ies'} from ${bulkFileName || 'CSV'}`);
    setBulkOpen(false);
  }

  const csvTemplate =
    'name,acronym,email,phone,color,status\n' +
    'All Progressives Congress,APC,info@apc.ng,+234 809 123 4567,#4169E1,active\n' +
    'Peoples Democratic Party,PDP,contact@pdp.ng,+234 807 987 6543,#8B0000,active\n';
  const templateHref = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvTemplate);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1200px] mx-auto pb-safe">
      <PageHeader
        icon={Flag}
        title="Political Party Management"
        subtitle="Register parties one at a time or in bulk, manage their details and view them per election"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={openBulk} className="btn-secondary inline-flex items-center gap-2 text-sm min-h-[40px] px-3">
              <Upload size={16} /> Bulk upload CSV
            </button>
            <button onClick={openCreate} className="btn-primary inline-flex items-center gap-2 text-sm min-h-[40px] px-3">
              <Plus size={16} /> Register new party
            </button>
          </div>
        }
      />

      <DemoNote>
        Changes here are saved to this browser only (simulated). Register a single party, import many at once
        from a CSV, edit or remove parties, and filter the registry by election.
      </DemoNote>

      <StatGrid stats={stats} />

      {/* toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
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

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:ml-auto">
          <div className="relative">
            <Vote size={14} className="text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
            <select value={electionF} onChange={e => setElectionF(e.target.value)}
              className="appearance-none h-10 sm:h-9 pl-9 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer w-full sm:max-w-[220px] truncate">
              <option value="all">All elections</option>
              {elections.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <ChevronDown size={14} className="text-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
          <div className="relative flex-1 min-w-[160px] lg:max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search party, acronym, email…"
              className="input-field !py-2 !pl-9 text-sm min-h-[40px]" />
          </div>
        </div>
      </div>

      <SectionCard noPad>
        {shown.length === 0 ? (
          <EmptyState icon={Flag} title="No parties match" sub="Try a different status, election or search term — or register a new party." />
        ) : (
          <Table head={
            <>
              <Th>Party</Th><Th>Contact info</Th><Th>Brand</Th><Th>Status</Th>
              <Th>National coordinator</Th><Th>Elections</Th><Th className="text-right">Actions</Th>
            </>
          }>
            {shown.map(p => (
              <tr key={p.id} className="hover:bg-dim/50 transition-colors">
                <Td>
                  <div className="flex items-center gap-3">
                    <PartyLogo party={p} />
                    <div className="min-w-0">
                      <p className="font-semibold text-primary leading-tight">{p.name}</p>
                      <p className="text-[11px] font-data text-muted mt-0.5">{p.code}</p>
                    </div>
                  </div>
                </Td>
                <Td>
                  {p.email || p.phone ? (
                    <div className="space-y-1">
                      {p.email && <p className="inline-flex items-center gap-1.5 text-xs text-secondary"><Mail size={12} className="text-muted shrink-0" />{p.email}</p>}
                      {p.phone && <p className="inline-flex items-center gap-1.5 text-xs text-secondary"><Phone size={12} className="text-muted shrink-0" />{p.phone}</p>}
                    </div>
                  ) : <span className="text-muted">—</span>}
                </Td>
                <Td>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-4 h-4 rounded-md border border-default shrink-0" style={{ background: p.color }} />
                    <span className="font-data text-xs text-secondary uppercase">{p.color}</span>
                  </span>
                </Td>
                <Td><Pill cls={PARTY_STATUS_META[p.status].cls}>{PARTY_STATUS_META[p.status].label}</Pill></Td>
                <Td>
                  {p.coordinatorName ? (
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-primary leading-tight">{p.coordinatorName}</p>
                      {p.coordinatorEmail && <p className="inline-flex items-center gap-1.5 text-[11px] text-muted mt-0.5"><Mail size={11} className="shrink-0" />{p.coordinatorEmail}</p>}
                      {p.coordinatorPhone && <p className="inline-flex items-center gap-1.5 text-[11px] text-muted"><Phone size={11} className="shrink-0" />{p.coordinatorPhone}</p>}
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted"><UserCircle size={14} /> Not assigned</span>
                  )}
                </Td>
                <Td>
                  {p.elections.length === 0 ? (
                    <span className="text-xs text-muted">None</span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-dim px-2 py-1 text-[11px] font-semibold text-secondary"
                      title={p.elections.map(electionName).join(', ')}>
                      <Vote size={12} /> {p.elections.length} election{p.elections.length === 1 ? '' : 's'}
                    </span>
                  )}
                </Td>
                <Td>
                  <div className="flex items-center justify-end gap-1.5">
                    <button onClick={() => openEdit(p)} title="Edit"
                      className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-dim hover:text-primary transition-colors bg-page sm:bg-transparent">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => setDeleteTarget(p)} title="Delete"
                      className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-default text-secondary hover:bg-red-500/10 hover:text-red-600 hover:border-red-500/30 transition-colors bg-page sm:bg-transparent">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </SectionCard>

      <p className="text-xs text-muted mt-3">
        Showing <span className="font-bold text-secondary">{shown.length}</span> of {counts.total} parties
        {electionF !== 'all' && <> in <span className="font-semibold text-secondary">{electionName(electionF)}</span></>}
      </p>

      {/* single create / edit modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit political party' : 'Register new political party'}
        wide
        footer={
          <>
            <button onClick={() => setFormOpen(false)} className="btn-secondary text-sm">Cancel</button>
            <button onClick={save} disabled={touched && !formValid}
              className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              {editing ? <><Pencil size={15} /> Save changes</> : <><Plus size={15} /> Register party</>}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Party name" required error={touched && !nameValid ? 'Name is required' : ''}>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Enter full party name" className="input-field text-sm" />
          </Field>
          <Field label="Party acronym" required error={touched && !codeValid ? 'Acronym is required' : ''}>
            <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
              placeholder="e.g. APC" className="input-field text-sm uppercase" />
          </Field>

          <Field label="Party logo URL" full>
            <input value={form.logoUrl} onChange={e => setForm(f => ({ ...f, logoUrl: e.target.value }))}
              placeholder="https://… (optional)" className="input-field text-sm" />
          </Field>

          <Field label="Party email">
            <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="contact@party.ng" className="input-field text-sm" />
          </Field>
          <Field label="Party phone">
            <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="+234 xxx xxx xxxx" className="input-field text-sm" />
          </Field>

          <Field label="Brand color">
            <div className="flex items-center gap-2">
              <input type="color" value={isHex(form.color) ? form.color : DEFAULT_COLOR}
                onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                className="h-9 w-12 rounded-lg border border-default bg-page p-1 cursor-pointer shrink-0" />
              <input value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                placeholder="#687280" className="input-field text-sm font-data" />
            </div>
          </Field>
          <Field label="Status">
            <SelectInput value={form.status} onChange={v => setForm(f => ({ ...f, status: v as PartyStatus }))}
              options={STATUS_OPTIONS} labels={s => PARTY_STATUS_META[s as PartyStatus].label} />
          </Field>

          <div className="sm:col-span-2 mt-1 pt-3 border-t border-default">
            <p className="text-xs font-bold uppercase tracking-widest text-muted flex items-center gap-1.5">
              <ShieldCheck size={13} /> National coordinator <span className="font-medium normal-case tracking-normal text-muted/70">(optional)</span>
            </p>
          </div>
          <Field label="Coordinator name" full>
            <input value={form.coordinatorName} onChange={e => setForm(f => ({ ...f, coordinatorName: e.target.value }))}
              placeholder="Enter coordinator's full name" className="input-field text-sm" />
          </Field>
          <Field label="Coordinator email">
            <input value={form.coordinatorEmail} onChange={e => setForm(f => ({ ...f, coordinatorEmail: e.target.value }))}
              placeholder="coordinator@party.ng" className="input-field text-sm" />
          </Field>
          <Field label="Coordinator phone">
            <input value={form.coordinatorPhone} onChange={e => setForm(f => ({ ...f, coordinatorPhone: e.target.value }))}
              placeholder="+234 xxx xxx xxxx" className="input-field text-sm" />
          </Field>

          <div className="sm:col-span-2 mt-1 pt-3 border-t border-default">
            <p className="text-xs font-bold uppercase tracking-widest text-muted flex items-center gap-1.5 mb-2">
              <Vote size={13} /> Contesting elections
            </p>
            {elections.length === 0 ? (
              <p className="text-xs text-muted">No elections available yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {elections.map(e => {
                  const on = form.elections.includes(e.id);
                  return (
                    <button key={e.id} type="button" onClick={() => toggleElection(e.id)}
                      className={`flex items-center gap-2 text-left rounded-xl border px-3 py-2 text-xs transition-colors
                        ${on ? 'border-accent bg-accent/10 text-primary' : 'border-default text-secondary hover:bg-dim'}`}>
                      <span className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${on ? 'bg-accent border-accent' : 'border-default'}`}>
                        {on && <CheckCircle2 size={12} className="text-white" />}
                      </span>
                      <span className="truncate">{e.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* bulk CSV modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk upload parties (CSV)"
        wide
        footer={
          <>
            <button onClick={() => setBulkOpen(false)} className="btn-secondary text-sm">Cancel</button>
            <button onClick={importBulk} disabled={bulkRows.length === 0}
              className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              <Upload size={15} /> Import {bulkRows.length > 0 ? `${bulkRows.length} part${bulkRows.length === 1 ? 'y' : 'ies'}` : 'parties'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-default bg-dim/50 p-3 text-xs text-secondary leading-relaxed">
            <p className="font-semibold text-primary mb-1">CSV format</p>
            <p>First row must be a header. Columns: <span className="font-data">name, acronym, email, phone, color, status</span>.
              Only <span className="font-semibold">name</span> and <span className="font-semibold">acronym</span> are required.
              Status accepts active / pending / suspended (defaults to pending).</p>
            <a href={templateHref} download="parties-template.csv"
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
                Preview — {bulkRows.length} part{bulkRows.length === 1 ? 'y' : 'ies'} ready
              </p>
              <div className="rounded-xl border border-default overflow-hidden max-h-56 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b border-default text-left">
                      <Th>Acronym</Th><Th>Name</Th><Th>Email</Th><Th>Status</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dim">
                    {bulkRows.map((r, i) => (
                      <tr key={i}>
                        <Td className="font-data text-primary">{r.code}</Td>
                        <Td className="text-primary">{r.name}</Td>
                        <Td className="text-xs">{r.email || '—'}</Td>
                        <Td><Pill cls={PARTY_STATUS_META[r.status].cls}>{PARTY_STATUS_META[r.status].label}</Pill></Td>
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
        title="Delete political party"
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} className="btn-secondary text-sm">Cancel</button>
            <button onClick={confirmDelete}
              className="inline-flex items-center gap-2 text-sm font-semibold rounded-xl px-4 py-2 bg-red-600 text-white hover:bg-red-700 transition-colors">
              <Trash2 size={15} /> Delete party
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <div>
            <p className="text-sm text-primary font-semibold leading-snug">Remove “{deleteTarget?.name}” ({deleteTarget?.code})?</p>
            <p className="text-sm text-muted mt-1 leading-snug">
              This permanently removes the party and its details from the registry. This action cannot be undone.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ─── party logo avatar ─────────────────────────────────────────────────── */
function PartyLogo({ party }: { party: PartyItem }) {
  const initials = party.code.slice(0, 4);
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = party.logoUrl && !imgFailed;
  return (
    <div className="relative shrink-0">
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={party.logoUrl} alt={party.name} onError={() => setImgFailed(true)}
          className="w-10 h-10 rounded-full object-cover bg-white border border-default" />
      ) : (
        <div className="w-10 h-10 rounded-full flex items-center justify-center font-display font-black text-[10px] text-white border border-black/10"
          style={{ background: party.color || DEFAULT_COLOR }}>
          {initials}
        </div>
      )}
      {party.status === 'active' && (
        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-green-500 border-2 flex items-center justify-center"
          style={{ borderColor: 'var(--bg-card)' }}>
          <CheckCircle2 size={9} className="text-white" />
        </span>
      )}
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
function isHex(v: string) {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v.trim());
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

function parsePartiesCsv(text: string): { rows: Omit<PartyItem, 'id'>[]; errors: string[] } {
  const grid = parseCsv(text).filter(r => r.some(c => c.trim() !== ''));
  const rows: Omit<PartyItem, 'id'>[] = [];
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
  const iName = idx('name', 'party name', 'party');
  const iCode = idx('acronym', 'code', 'party acronym');
  const iEmail = idx('email', 'party email');
  const iPhone = idx('phone', 'party phone');
  const iColor = idx('color', 'colour', 'brand color');
  const iStatus = idx('status');

  for (let r = 1; r < grid.length; r++) {
    const cells = grid[r];
    const get = (i: number) => (i >= 0 && i < cells.length ? cells[i].trim() : '');
    const name = get(iName);
    const code = get(iCode).toUpperCase();
    if (!name || !code) { errors.push(`Row ${r + 1}: missing name or acronym.`); continue; }
    const rawStatus = get(iStatus).toLowerCase();
    const status: PartyStatus = rawStatus === 'active' || rawStatus === 'suspended' ? rawStatus : 'pending';
    const color = isHex(get(iColor)) ? get(iColor) : DEFAULT_COLOR;
    rows.push({
      name, code,
      email: get(iEmail), phone: get(iPhone),
      color, status,
      logoUrl: undefined, coordinatorName: undefined, coordinatorEmail: undefined, coordinatorPhone: undefined,
      elections: [], candidates: 0,
    });
  }
  return { rows, errors };
}
