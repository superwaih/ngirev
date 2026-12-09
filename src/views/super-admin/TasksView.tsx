'use client';

import { useMemo, useState } from 'react';
import {
  ListChecks, Plus, Pencil, Trash2, Filter, Calendar, ChevronDown, AlertTriangle,
  CheckCircle2, Users, CircleDot, ShieldAlert, ArrowRight,
  KeyRound, FileText, Camera, UserCheck, BarChart3, ClipboardCheck, Truck, GraduationCap,
  type LucideIcon,
} from 'lucide-react';
import {
  PageHeader, StatGrid, SectionCard, Pill, Modal, EmptyState, SearchInput, DemoNote, type Stat,
} from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import {
  GROUP_MEMBER_TYPES, MEMBER_TYPE_SIZE, TASK_CATEGORIES, TASK_PRIORITY_META, TASK_STATUS_META,
  type TaskItem, type TaskPriority, type TaskStatus, type TaskCategory, type GroupMemberType,
} from '@/data/superAdminMock';

/* ─── helpers ───────────────────────────────────────────────────────────── */
const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const CATEGORY_ICON: Record<TaskCategory, LucideIcon> = {
  Authentication: KeyRound,
  Documentation: FileText,
  Equipment: Camera,
  Accreditation: UserCheck,
  Security: ShieldAlert,
  Results: BarChart3,
  Compliance: ClipboardCheck,
  Logistics: Truck,
  Training: GraduationCap,
};

const assignedCount = (groups: GroupMemberType[]) =>
  groups.reduce((s, g) => s + (MEMBER_TYPE_SIZE[g] ?? 0), 0);

type TaskForm = Omit<TaskItem, 'id' | 'created'>;
const EMPTY_FORM: TaskForm = {
  title: '', description: '', groups: [], election: '', priority: 'medium', category: 'Documentation', status: 'active',
};

const STATUS_ORDER: TaskStatus[] = ['active', 'in-progress', 'completed', 'archived'];
const STATUS_FILTERS = [{ v: 'all', label: 'All statuses' }, ...STATUS_ORDER.map(s => ({ v: s, label: TASK_STATUS_META[s].label }))];

/* ─── view ──────────────────────────────────────────────────────────────── */
export default function TasksView() {
  const { tasks, elections, addTask, updateTask, deleteTask, log } = useSuperAdmin();

  const [query, setQuery] = useState('');
  const [electionF, setElectionF] = useState('all');
  const [statusF, setStatusF] = useState('all');
  const [formModal, setFormModal] = useState<{ open: boolean; edit?: TaskItem }>({ open: false });
  const [detail, setDetail] = useState<TaskItem | null>(null);
  const [toDelete, setToDelete] = useState<TaskItem | null>(null);

  const electionName = (id: string) =>
    id === '' ? 'General · all elections' : (elections.find(e => e.id === id)?.name ?? id);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tasks.filter(t => {
      if (electionF !== 'all' && t.election !== electionF) return false;
      if (statusF !== 'all' && t.status !== statusF) return false;
      if (needle && !(`${t.title} ${t.description} ${t.category} ${t.groups.join(' ')}`.toLowerCase().includes(needle))) return false;
      return true;
    });
  }, [tasks, query, electionF, statusF]);

  const stats: Stat[] = [
    { icon: ListChecks, label: 'Total tasks', value: tasks.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: CircleDot, label: 'Active tasks', value: tasks.filter(t => t.status === 'active' || t.status === 'in-progress').length, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: ShieldAlert, label: 'Critical tasks', value: tasks.filter(t => t.priority === 'critical').length, color: 'text-red-500', bg: 'bg-red-500/10' },
    { icon: Users, label: 'Total assignments', value: fmt(tasks.reduce((s, t) => s + assignedCount(t.groups), 0)), color: 'text-purple-500', bg: 'bg-purple-500/10' },
  ];

  const categoryStats = useMemo(
    () => TASK_CATEGORIES.map(c => {
      const list = tasks.filter(t => t.category === c);
      return { category: c, count: list.length, assignments: list.reduce((s, t) => s + assignedCount(t.groups), 0) };
    }).filter(c => c.count > 0),
    [tasks],
  );

  function handleSubmit(f: TaskForm) {
    if (formModal.edit) {
      updateTask(formModal.edit.id, { ...f, created: formModal.edit.created });
      log('task:update', `${formModal.edit.id} · ${f.title}`);
    } else {
      addTask({ ...f, created: new Date().toISOString().slice(0, 10) });
      log('task:create', `${f.title} · ${f.groups.length} group(s)`);
    }
    setFormModal({ open: false });
  }

  function changeStatus(t: TaskItem, status: TaskStatus) {
    const { id, ...rest } = t;
    updateTask(id, { ...rest, status });
    log('task:update', `${id} → ${status}`);
    setDetail(d => (d && d.id === id ? { ...d, status } : d));
  }

  function confirmDelete() {
    if (!toDelete) return;
    deleteTask(toDelete.id);
    log('task:delete', `${toDelete.id} · ${toDelete.title}`);
    setToDelete(null);
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1400px] mx-auto pb-safe">
      <PageHeader icon={ListChecks} title="Task Management" subtitle="Create, assign & track field tasks across every election"
        actions={
          <button onClick={() => setFormModal({ open: true })} className="btn-primary !py-2 text-sm min-h-[40px] px-4">
            <Plus size={16} /> New task
          </button>
        } />

      <DemoNote>
        Simulated task centre. Create a task, assign one or many audience segments (eyewitness reporters, volunteers,
        state / LGA / ward coordinators, admin teams &amp; more), tie it to an election, then manage its details. Changes persist locally on this device.
      </DemoNote>

      <StatGrid stats={stats} />

      {/* toolbar */}
      <div className="card p-3 sm:p-4 mb-4 sm:mb-5 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <SearchInput value={query} onChange={setQuery} placeholder="Search tasks…" />
        </div>
        <div className="flex overflow-x-auto scrollbar-hide gap-2 pb-1 sm:pb-0">
          <SelectFilter icon={Calendar} value={electionF} onChange={setElectionF}
            options={[{ v: 'all', label: 'All elections' }, ...elections.map(e => ({ v: e.id, label: e.name }))]} />
          <SelectFilter icon={Filter} value={statusF} onChange={setStatusF} options={STATUS_FILTERS} />
        </div>
      </div>

      <SectionCard noPad
        title={electionF === 'all' ? 'All tasks' : electionName(electionF)}
        subtitle={`${filtered.length} task${filtered.length === 1 ? '' : 's'}${electionF === 'all' ? ' across every election' : ''}`}>
        {filtered.length === 0 ? (
          <div className="p-5"><EmptyState icon={ListChecks} title="No tasks found" sub="Try a different election, status or search — or create a new task." /></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-3 sm:p-4">
            {filtered.map(t => (
              <TaskCard key={t.id} t={t} electionName={electionName}
                onEdit={() => setFormModal({ open: true, edit: t })}
                onDelete={() => setToDelete(t)}
                onView={() => setDetail(t)} />
            ))}
          </div>
        )}
      </SectionCard>

      {/* category breakdown */}
      {categoryStats.length > 0 && (
        <div className="mt-5">
          <SectionCard title="Task categories" subtitle="Tasks &amp; assignments grouped by category">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {categoryStats.map(c => {
                const Icon = CATEGORY_ICON[c.category];
                return (
                  <div key={c.category} className="rounded-xl border border-default p-3.5">
                    <div className="flex items-center gap-2 mb-2.5">
                      <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0"><Icon size={15} className="text-accent" /></div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-muted truncate">{c.category}</span>
                    </div>
                    <p className="font-display text-xl font-bold text-primary leading-none">{c.count}</p>
                    <p className="text-[11px] text-muted mt-1">{fmt(c.assignments)} assignments</p>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </div>
      )}

      {/* create / edit task */}
      {formModal.open && (
        <TaskFormModal
          key={formModal.edit?.id ?? 'new'}
          edit={formModal.edit}
          elections={elections}
          electionName={electionName}
          onClose={() => setFormModal({ open: false })}
          onSubmit={handleSubmit} />
      )}

      {/* task details */}
      {detail && (
        <TaskDetailModal
          t={detail}
          electionName={electionName}
          onClose={() => setDetail(null)}
          onEdit={() => { setFormModal({ open: true, edit: detail }); setDetail(null); }}
          onStatus={s => changeStatus(detail, s)} />
      )}

      {/* delete confirm */}
      {toDelete && (
        <Modal open onClose={() => setToDelete(null)} title="Delete task"
          footer={<>
            <button onClick={() => setToDelete(null)} className="btn-secondary !py-2 text-sm">Cancel</button>
            <button onClick={confirmDelete} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"><Trash2 size={15} /> Delete task</button>
          </>}>
          <p className="text-sm text-secondary">Delete <span className="font-semibold text-primary">{toDelete.title}</span>? This removes it from the task list and cannot be undone in the demo.</p>
        </Modal>
      )}
    </div>
  );
}

/* ─── task card ─────────────────────────────────────────────────────────── */
function TaskCard({
  t, electionName, onEdit, onDelete, onView,
}: {
  t: TaskItem; electionName: (id: string) => string;
  onEdit: () => void; onDelete: () => void; onView: () => void;
}) {
  const Icon = CATEGORY_ICON[t.category];
  const assigned = assignedCount(t.groups);
  return (
    <div className="rounded-2xl border border-default bg-page/40 p-4 flex flex-col">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0"><Icon size={18} className="text-accent" /></div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-primary leading-snug truncate">{t.title}</p>
          <p className="text-[11px] text-muted mt-0.5 truncate">{electionName(t.election)}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Pill cls={TASK_PRIORITY_META[t.priority].cls}>{TASK_PRIORITY_META[t.priority].label}</Pill>
          <button onClick={onEdit} className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-xl sm:rounded-lg text-secondary hover:text-primary bg-page border border-default sm:border-transparent sm:bg-transparent transition-colors" title="Edit task"><Pencil size={14} /></button>
          <button onClick={onDelete} className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-xl sm:rounded-lg text-secondary hover:text-red-600 bg-page border border-default sm:border-transparent sm:bg-transparent transition-colors" title="Delete task"><Trash2 size={14} /></button>
        </div>
      </div>

      <p className="text-sm text-secondary leading-snug mt-3 line-clamp-2">{t.description}</p>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {t.groups.map(g => (
          <span key={g} className="inline-flex items-center gap-1 text-[10px] font-semibold text-secondary bg-dim rounded-full px-2 py-0.5">
            <Users size={10} className="text-muted" /> {g}
          </span>
        ))}
        {t.groups.length === 0 && <span className="text-[11px] text-muted italic">No segments assigned</span>}
      </div>

      <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-dim">
        <div className="flex items-center gap-2 min-w-0">
          <Pill cls={TASK_STATUS_META[t.status].cls}>{TASK_STATUS_META[t.status].label}</Pill>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted whitespace-nowrap"><Users size={12} /> {fmt(assigned)} assigned</span>
        </div>
        <button onClick={onView} className="inline-flex items-center gap-1 text-sm sm:text-xs font-semibold text-accent hover:underline whitespace-nowrap min-h-[40px] px-2 sm:min-h-0 sm:px-0 bg-accent/5 sm:bg-transparent rounded-lg sm:rounded-none">
          View details <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}

/* ─── task detail modal ─────────────────────────────────────────────────── */
function TaskDetailModal({
  t, electionName, onClose, onEdit, onStatus,
}: {
  t: TaskItem; electionName: (id: string) => string;
  onClose: () => void; onEdit: () => void; onStatus: (s: TaskStatus) => void;
}) {
  const Icon = CATEGORY_ICON[t.category];
  return (
    <Modal open onClose={onClose} title="Task details" wide
      footer={<>
        <button onClick={onClose} className="btn-secondary !py-2 text-sm">Close</button>
        <button onClick={onEdit} className="btn-primary !py-2 text-sm"><Pencil size={15} /> Edit task</button>
      </>}>
      <div className="flex items-start gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center shrink-0"><Icon size={20} className="text-accent" /></div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-primary leading-snug">{t.title}</h3>
          <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
            <Pill cls={TASK_PRIORITY_META[t.priority].cls}>{TASK_PRIORITY_META[t.priority].label}</Pill>
            <Pill cls={TASK_STATUS_META[t.status].cls}>{TASK_STATUS_META[t.status].label}</Pill>
            <span className="text-[10px] font-semibold text-secondary bg-dim rounded-full px-2 py-1">{t.category}</span>
          </div>
        </div>
      </div>

      <p className="text-sm text-secondary leading-relaxed mb-4">{t.description}</p>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 mb-4">
        <Row k="Election" v={electionName(t.election)} />
        <Row k="Created" v={t.created} />
        <Row k="Task ID" v={t.id} />
        <Row k="Total assigned" v={`${fmt(assignedCount(t.groups))} members`} />
      </dl>

      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Assigned segments</p>
        <div className="flex flex-wrap gap-1.5">
          {t.groups.map(g => (
            <span key={g} className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary border border-default rounded-xl px-2.5 py-1.5">
              <Users size={12} className="text-muted" /> {g}
              <span className="opacity-60">{fmt(MEMBER_TYPE_SIZE[g] ?? 0)}</span>
            </span>
          ))}
          {t.groups.length === 0 && <span className="text-xs text-muted italic">No segments assigned</span>}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Update status</p>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_ORDER.map(s => (
            <button key={s} onClick={() => onStatus(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition-all inline-flex items-center gap-1.5
                ${t.status === s ? 'border-accent bg-accent/10 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
              {t.status === s && <CheckCircle2 size={13} />}{TASK_STATUS_META[s].label}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-widest text-muted">{k}</dt>
      <dd className="text-sm text-primary font-medium mt-0.5">{v}</dd>
    </div>
  );
}

/* ─── create / edit modal ───────────────────────────────────────────────── */
function TaskFormModal({
  edit, elections, electionName, onClose, onSubmit,
}: {
  edit?: TaskItem; elections: { id: string; name: string }[];
  electionName: (id: string) => string; onClose: () => void; onSubmit: (f: TaskForm) => void;
}) {
  const [form, setForm] = useState<TaskForm>(
    edit
      ? { title: edit.title, description: edit.description, groups: [...edit.groups], election: edit.election, priority: edit.priority, category: edit.category, status: edit.status }
      : EMPTY_FORM,
  );
  const [touched, setTouched] = useState(false);

  const titleValid = form.title.trim().length > 0;
  const groupsValid = form.groups.length > 0;
  const valid = titleValid && groupsValid;

  const toggleGroup = (g: GroupMemberType) =>
    setForm(f => ({ ...f, groups: f.groups.includes(g) ? f.groups.filter(x => x !== g) : [...f.groups, g] }));

  function submit() {
    setTouched(true);
    if (!valid) return;
    onSubmit({ ...form, title: form.title.trim(), description: form.description.trim() });
  }

  const assigned = assignedCount(form.groups);

  return (
    <Modal open onClose={onClose} title={edit ? 'Edit task' : 'Create new task'} wide
      footer={<>
        <button onClick={onClose} className="btn-secondary !py-2 text-sm">Cancel</button>
        <button onClick={submit} className="btn-primary !py-2 text-sm">{edit ? <><Pencil size={15} /> Save changes</> : <><Plus size={15} /> Create task</>}</button>
      </>}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Task title" required full error={touched && !titleValid ? 'Title is required' : ''}>
          <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Polling Unit Arrival Documentation" className="input-field text-sm" />
        </Field>

        <Field label="Description" full>
          <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="What should the assigned team do?" className="input-field text-sm resize-none" />
        </Field>

        <Field label="Election">
          <SelectInput value={form.election} onChange={v => setForm(f => ({ ...f, election: v }))}
            options={['', ...elections.map(e => e.id)]}
            labels={v => (v === '' ? 'General · all elections' : electionName(v))} />
        </Field>
        <Field label="Category">
          <SelectInput value={form.category} onChange={v => setForm(f => ({ ...f, category: v as TaskCategory }))}
            options={TASK_CATEGORIES} />
        </Field>
        <Field label="Priority">
          <SelectInput value={form.priority} onChange={v => setForm(f => ({ ...f, priority: v as TaskPriority }))}
            options={['critical', 'high', 'medium', 'low']} labels={v => TASK_PRIORITY_META[v as TaskPriority].label} />
        </Field>
        <Field label="Status">
          <SelectInput value={form.status} onChange={v => setForm(f => ({ ...f, status: v as TaskStatus }))}
            options={STATUS_ORDER} labels={v => TASK_STATUS_META[v as TaskStatus].label} />
        </Field>

        <Field label={`Assign groups${form.groups.length ? ` · ${form.groups.length} added` : ''}`} required full
          error={touched && !groupsValid ? 'Add at least one group' : ''}>
          <div className="flex flex-wrap gap-1.5">
            {GROUP_MEMBER_TYPES.map(g => {
              const on = form.groups.includes(g);
              return (
                <button key={g} type="button" onClick={() => toggleGroup(g)}
                  className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border transition-all inline-flex items-center gap-1.5 ${on ? 'border-accent bg-accent/10 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
                  {on && <CheckCircle2 size={13} />}{g}
                  <span className="opacity-60">{fmt(MEMBER_TYPE_SIZE[g])}</span>
                </button>
              );
            })}
          </div>
        </Field>
      </div>

      {form.groups.length > 0 && (
        <div className="flex items-center gap-2 text-[11px] text-muted mt-3"><Users size={13} /> This task will be assigned to <span className="font-semibold text-secondary">{fmt(assigned)}</span> members.</div>
      )}
    </Modal>
  );
}

/* ─── form helpers (mirror sibling views) ───────────────────────────────── */
function SelectFilter({
  icon: Icon, value, onChange, options,
}: { icon: LucideIcon; value: string; onChange: (v: string) => void; options: { v: string; label: string }[] }) {
  return (
    <div className="relative">
      <Icon size={14} className="text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none h-10 sm:h-9 pl-9 sm:pl-8 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer max-w-[230px] truncate min-h-[40px] sm:min-h-[36px]">
        {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
    </div>
  );
}

function Field({
  label, required, error, full, children,
}: { label: string; required?: boolean; error?: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? 'sm:col-span-2' : ''}`}>
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </span>
      {children}
      {error && <span className="inline-flex items-center gap-1 text-[11px] text-red-600 font-semibold"><AlertTriangle size={11} />{error}</span>}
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
