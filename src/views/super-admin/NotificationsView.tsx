'use client';

import { useMemo, useState } from 'react';
import {
  Bell, BellRing, Plus, Send, Megaphone, ChevronDown, Pencil, Trash2, Users, User,
  CheckCircle2, Clock, AlertTriangle, Calendar, Filter, ShieldAlert, ArrowRight,
  MessageSquare, Smartphone, MessageCircle, Mail, UsersRound, Search, History,
  type LucideIcon,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, StatGrid, Modal, EmptyState, SearchInput, DemoNote, type Stat,
} from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import {
  GROUP_MEMBER_TYPES, MEMBER_TYPE_SIZE, COMMS_CHANNELS, PLATFORM_USERS,
  NOTIF_PRIORITY_META, NOTIF_STATUS_META, NOTIF_CATEGORIES,
  type NotifItem, type NotifPriority, type NotifStatus, type NotifCategory,
  type GroupMemberType, type CommsChannel,
} from '@/data/superAdminMock';

/* ─── helpers ───────────────────────────────────────────────────────────── */
const fmt = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const CHANNEL_ICON: Record<CommsChannel, LucideIcon> = {
  'In-app': MessageSquare, Push: Bell, SMS: Smartphone, WhatsApp: MessageCircle, Email: Mail,
};

const segmentsReach = (groups: GroupMemberType[]) =>
  groups.reduce((s, g) => s + (MEMBER_TYPE_SIZE[g] ?? 0), 0);

type Tab = 'all' | 'send' | 'history';

type NotifForm = Omit<NotifItem, 'id' | 'reach' | 'when' | 'created'>;
const EMPTY_FORM: NotifForm = {
  title: '', body: '', audienceKind: 'segments', groups: [], recipient: '',
  channel: 'In-app', priority: 'normal', category: 'General', election: '', status: 'sent',
};

const STATUS_ORDER: NotifStatus[] = ['sent', 'scheduled', 'draft'];

/* ─── view ──────────────────────────────────────────────────────────────── */
export default function NotificationsView() {
  const { notifications, elections, addNotification, updateNotification, deleteNotification, log } = useSuperAdmin();

  const electionName = useMemo(() => {
    const m = new Map(elections.map(e => [e.id, e.name]));
    return (id: string) => (id ? m.get(id) ?? id : 'General · all elections');
  }, [elections]);

  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const [electionF, setElectionF] = useState('all');
  const [groupF, setGroupF] = useState('all');
  const [statusF, setStatusF] = useState('all');
  const [histElectionF, setHistElectionF] = useState('all');
  const [histGroupF, setHistGroupF] = useState('all');

  const [formModal, setFormModal] = useState<{ open: boolean; edit?: NotifItem }>({ open: false });
  const [detail, setDetail] = useState<NotifItem | null>(null);
  const [toDelete, setToDelete] = useState<NotifItem | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return notifications.filter(n => {
      if (electionF !== 'all' && n.election !== electionF) return false;
      if (statusF !== 'all' && n.status !== statusF) return false;
      if (groupF !== 'all' && !(n.audienceKind === 'segments' && n.groups.includes(groupF as GroupMemberType))) return false;
      if (needle) {
        const hay = `${n.title} ${n.body} ${n.category} ${n.recipient} ${n.groups.join(' ')}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [notifications, query, electionF, groupF, statusF]);

  const sentHistory = useMemo(
    () => notifications.filter(n => n.status === 'sent'),
    [notifications],
  );
  const historyFiltered = useMemo(
    () => sentHistory.filter(n => {
      if (histElectionF !== 'all' && n.election !== histElectionF) return false;
      if (histGroupF !== 'all' && !(n.audienceKind === 'segments' && n.groups.includes(histGroupF as GroupMemberType))) return false;
      return true;
    }),
    [sentHistory, histElectionF, histGroupF],
  );

  const stats: Stat[] = [
    { icon: Bell, label: 'Total notifications', value: notifications.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Send, label: 'Sent', value: notifications.filter(n => n.status === 'sent').length, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: ShieldAlert, label: 'Critical alerts', value: notifications.filter(n => n.priority === 'critical').length, color: 'text-red-500', bg: 'bg-red-500/10' },
    { icon: Users, label: 'Recipients reached', value: fmt(notifications.filter(n => n.status === 'sent').reduce((s, n) => s + n.reach, 0)), color: 'text-purple-500', bg: 'bg-purple-500/10' },
  ];

  function handleSubmit(f: NotifForm, schedule: boolean) {
    const reach = f.audienceKind === 'user' ? 1 : segmentsReach(f.groups);
    const status: NotifStatus = formModal.edit ? f.status : (schedule ? 'scheduled' : 'sent');
    const audienceLabel = f.audienceKind === 'user' ? f.recipient : `${f.groups.length} segment(s)`;
    if (formModal.edit) {
      updateNotification(formModal.edit.id, { ...f, reach, when: formModal.edit.when, created: formModal.edit.created });
      log('notification:update', `${formModal.edit.id} · ${f.title}`);
    } else {
      addNotification({ ...f, status, reach, when: schedule ? 'Scheduled' : 'just now', created: new Date().toISOString().slice(0, 10) });
      log('notification:send', `${f.title} · ${audienceLabel} · ${f.channel}`);
    }
    setFormModal({ open: false });
  }

  function changeStatus(n: NotifItem, status: NotifStatus) {
    const { id, ...rest } = n;
    updateNotification(id, { ...rest, status });
    log('notification:update', `${id} → ${status}`);
    setDetail(d => (d && d.id === id ? { ...d, status } : d));
  }

  function confirmDelete() {
    if (!toDelete) return;
    deleteNotification(toDelete.id);
    log('notification:delete', `${toDelete.id} · ${toDelete.title}`);
    setToDelete(null);
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1200px] mx-auto pb-safe">
      <PageHeader icon={Bell} title="Notification Management"
        subtitle="Create, send & manage notifications and alerts across every election"
        actions={
          <button onClick={() => setFormModal({ open: true })} className="btn-primary !py-2 !px-3 text-sm min-h-[40px] px-4"><Plus size={15} /> Add new notification</button>
        } />

      <DemoNote>
        Simulated notification centre. Send notifications &amp; critical alerts to one or many audience segments
        (eyewitness reporters, volunteers, state / LGA / ward coordinators, admin teams &amp; more) or to a single user,
        tie each to an election, then manage its details. Changes persist locally on this device.
      </DemoNote>

      <StatGrid stats={stats} />

      {/* tabs */}
      <div className="flex gap-1.5 sm:gap-1 my-4 sm:my-5 p-1.5 sm:p-1 rounded-xl bg-dim/60 border border-default overflow-x-auto scrollbar-hide">
        {([['all', 'All notifications', Bell], ['send', 'Send notification', Send], ['history', 'Sent history', History]] as [Tab, string, LucideIcon][]).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 sm:gap-1.5 px-4 sm:px-3.5 py-2.5 sm:py-1.5 rounded-xl sm:rounded-lg text-sm font-semibold transition-all whitespace-nowrap min-h-[40px] sm:min-h-0 ${tab === id ? 'bg-page text-primary shadow-sm border border-default sm:border-transparent' : 'text-muted hover:text-secondary'}`}>
            <Icon size={15} className="w-4 h-4 sm:w-[15px] sm:h-[15px]" /> {label}
          </button>
        ))}
      </div>

      {tab === 'all' && (
        <>
          {/* toolbar */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 mb-4">
            <div className="flex-1 min-w-[200px]">
              <SearchInput value={query} onChange={setQuery} placeholder="Search notifications…" />
            </div>
            <div className="flex overflow-x-auto scrollbar-hide gap-2 pb-1 sm:pb-0">
              <SelectFilter icon={Calendar} value={electionF} onChange={setElectionF}
                options={[{ v: 'all', label: 'All elections' }, { v: '', label: 'General (no election)' }, ...elections.map(e => ({ v: e.id, label: e.name }))]} />
              <SelectFilter icon={UsersRound} value={groupF} onChange={setGroupF}
                options={[{ v: 'all', label: 'All groups' }, ...GROUP_MEMBER_TYPES.map(g => ({ v: g, label: g }))]} />
              <SelectFilter icon={Filter} value={statusF} onChange={setStatusF}
                options={[{ v: 'all', label: 'All statuses' }, ...STATUS_ORDER.map(s => ({ v: s, label: NOTIF_STATUS_META[s].label }))]} />
            </div>
          </div>

          <SectionCard noPad
            title={electionF === 'all' ? 'All notifications' : electionName(electionF)}
            subtitle={`${filtered.length} notification${filtered.length === 1 ? '' : 's'}${electionF === 'all' ? ' across every election' : ''}`}>
            {filtered.length === 0 ? (
              <div className="p-5"><EmptyState icon={Bell} title="No notifications found" sub="Try a different election, group, status or search — or send a new notification." /></div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-3 sm:p-4">
                {filtered.map(n => (
                  <NotifCard key={n.id} n={n} electionName={electionName}
                    onEdit={() => setFormModal({ open: true, edit: n })}
                    onDelete={() => setToDelete(n)}
                    onView={() => setDetail(n)} />
                ))}
              </div>
            )}
          </SectionCard>
        </>
      )}

      {tab === 'send' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-3">
            <SectionCard title="Compose notification" subtitle="Send a notification or critical alert to groups or a single user">
              <Composer elections={elections} electionName={electionName}
                onSubmit={(f, schedule) => { addNotificationFromComposer(f, schedule); }} />
            </SectionCard>
          </div>
          <div className="lg:col-span-2">
            <SectionCard noPad title="Recently sent" subtitle={`${notifications.length} total`}>
              {notifications.length === 0 ? <div className="p-5"><EmptyState icon={Bell} title="No notifications yet" /></div> : (
                <ul className="divide-y divide-dim max-h-[640px] overflow-y-auto">
                  {notifications.slice(0, 10).map(n => {
                    const Icon = CHANNEL_ICON[n.channel];
                    return (
                      <li key={n.id} className="flex items-start gap-3 px-5 py-3.5">
                        <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0 mt-0.5"><Icon size={16} className="text-accent" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary leading-tight truncate">{n.title}</p>
                          <p className="text-[11px] text-muted mt-0.5 truncate">{n.audienceKind === 'user' ? n.recipient : n.groups.join(', ')}</p>
                          <p className="text-[11px] text-muted mt-0.5">{n.channel} · reach {fmt(n.reach)} · {n.when}</p>
                        </div>
                        <Pill cls={NOTIF_STATUS_META[n.status].cls}>{NOTIF_STATUS_META[n.status].label}</Pill>
                      </li>
                    );
                  })}
                </ul>
              )}
            </SectionCard>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <>
          {/* history filters */}
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <SelectFilter icon={Calendar} value={histElectionF} onChange={setHistElectionF}
              options={[{ v: 'all', label: 'All elections' }, { v: '', label: 'General (no election)' }, ...elections.map(e => ({ v: e.id, label: e.name }))]} />
            <SelectFilter icon={UsersRound} value={histGroupF} onChange={setHistGroupF}
              options={[{ v: 'all', label: 'All groups' }, ...GROUP_MEMBER_TYPES.map(g => ({ v: g, label: g }))]} />
            <span className="text-[11px] text-muted ml-auto inline-flex items-center gap-1"><Filter size={12} /> {historyFiltered.length} of {sentHistory.length} sent</span>
          </div>

          <SectionCard noPad title="Sent notification history"
            subtitle="Every notification delivered across all groups & elections, most recent first">
            {historyFiltered.length === 0 ? (
              <div className="p-5"><EmptyState icon={History} title="Nothing sent yet" sub="No sent notifications match these filters." /></div>
            ) : (
              <ul className="divide-y divide-dim">
                {historyFiltered.map(n => {
                  const Icon = CHANNEL_ICON[n.channel];
                  const isUser = n.audienceKind === 'user';
                  return (
                    <li key={n.id}>
                      <button onClick={() => setDetail(n)} className="flex items-start gap-3 w-full px-5 py-3.5 text-left hover:bg-dim transition-colors">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${n.priority === 'critical' ? 'bg-red-500/10' : 'bg-accent/10'}`}>
                          {n.priority === 'critical' ? <BellRing size={16} className="text-red-500" /> : <Icon size={16} className="text-accent" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-primary truncate">{n.title}</span>
                            <Pill cls={NOTIF_PRIORITY_META[n.priority].cls}>{NOTIF_PRIORITY_META[n.priority].label}</Pill>
                          </div>
                          <p className="text-sm text-secondary leading-snug mt-1 line-clamp-2">{n.body}</p>
                          <p className="text-[11px] text-muted mt-1 inline-flex items-center gap-1.5 flex-wrap">
                            {isUser ? <><User size={11} /> {n.recipient}</> : <><Users size={11} /> {n.groups.join(', ') || 'No audience'}</>}
                            <span>·</span>{electionName(n.election)}
                            <span>·</span>{n.channel} · reach {fmt(n.reach)} · {n.when}
                          </p>
                        </div>
                        <ArrowRight size={15} className="text-muted shrink-0 mt-1" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>
        </>
      )}

      {/* create / edit notification modal */}
      {formModal.open && (
        <Modal open onClose={() => setFormModal({ open: false })} title={formModal.edit ? 'Edit notification' : 'Add new notification'} wide>
          <Composer key={formModal.edit?.id ?? 'new'} edit={formModal.edit} elections={elections} electionName={electionName}
            onSubmit={handleSubmit} />
        </Modal>
      )}

      {/* detail modal */}
      {detail && (
        <NotifDetailModal n={detail} electionName={electionName}
          onClose={() => setDetail(null)}
          onEdit={() => { setFormModal({ open: true, edit: detail }); setDetail(null); }}
          onStatus={s => changeStatus(detail, s)} />
      )}

      {/* delete confirm */}
      {toDelete && (
        <Modal open onClose={() => setToDelete(null)} title="Delete notification"
          footer={<>
            <button onClick={() => setToDelete(null)} className="btn-secondary !py-2 text-sm">Cancel</button>
            <button onClick={confirmDelete} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"><Trash2 size={15} /> Delete notification</button>
          </>}>
          <p className="text-sm text-secondary">Delete <span className="font-semibold text-primary">{toDelete.title}</span>? This removes it from the notification list and cannot be undone in the demo.</p>
        </Modal>
      )}
    </div>
  );

  // composer on the "Send" tab dispatches a brand-new notification (never an edit)
  function addNotificationFromComposer(f: NotifForm, schedule: boolean) {
    const reach = f.audienceKind === 'user' ? 1 : segmentsReach(f.groups);
    const audienceLabel = f.audienceKind === 'user' ? f.recipient : `${f.groups.length} segment(s)`;
    addNotification({ ...f, status: schedule ? 'scheduled' : 'sent', reach, when: schedule ? 'Scheduled' : 'just now', created: new Date().toISOString().slice(0, 10) });
    log('notification:send', `${f.title} · ${audienceLabel} · ${f.channel}`);
    setTab('all');
  }
}

/* ─── notification card ─────────────────────────────────────────────────── */
function NotifCard({
  n, electionName, onEdit, onDelete, onView,
}: {
  n: NotifItem; electionName: (id: string) => string;
  onEdit: () => void; onDelete: () => void; onView: () => void;
}) {
  const Icon = CHANNEL_ICON[n.channel];
  const isUser = n.audienceKind === 'user';
  return (
    <div className="rounded-2xl border border-default bg-page/40 p-4 flex flex-col">
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${n.priority === 'critical' ? 'bg-red-500/10' : 'bg-accent/10'}`}>
          {n.priority === 'critical' ? <BellRing size={18} className="text-red-500" /> : <Icon size={18} className="text-accent" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-primary leading-snug truncate">{n.title}</p>
          <p className="text-[11px] text-muted mt-0.5 truncate">{electionName(n.election)}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Pill cls={NOTIF_PRIORITY_META[n.priority].cls}>{NOTIF_PRIORITY_META[n.priority].label}</Pill>
          <button onClick={onEdit} className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-xl sm:rounded-lg bg-page border border-default sm:border-transparent sm:bg-transparent text-secondary hover:text-primary transition-colors" title="Edit notification"><Pencil size={14} /></button>
          <button onClick={onDelete} className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-xl sm:rounded-lg bg-page border border-default sm:border-transparent sm:bg-transparent text-secondary hover:text-red-600 transition-colors" title="Delete notification"><Trash2 size={14} /></button>
        </div>
      </div>

      <p className="text-sm text-secondary leading-snug mt-3 line-clamp-2">{n.body}</p>

      <div className="flex flex-wrap gap-1.5 mt-3">
        {isUser ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-secondary bg-dim rounded-full px-2 py-0.5">
            <User size={10} className="text-muted" /> {n.recipient}
          </span>
        ) : n.groups.length ? n.groups.map(g => (
          <span key={g} className="inline-flex items-center gap-1 text-[10px] font-semibold text-secondary bg-dim rounded-full px-2 py-0.5">
            <Users size={10} className="text-muted" /> {g}
          </span>
        )) : <span className="text-[11px] text-muted italic">No audience</span>}
      </div>

      <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-dim">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <Pill cls={NOTIF_STATUS_META[n.status].cls}>{NOTIF_STATUS_META[n.status].label}</Pill>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted whitespace-nowrap"><Icon size={12} /> {n.channel}</span>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted whitespace-nowrap"><Users size={12} /> {fmt(n.reach)}</span>
        </div>
        <button onClick={onView} className="inline-flex items-center gap-1 text-sm sm:text-xs font-semibold text-accent hover:underline whitespace-nowrap min-h-[40px] px-2 sm:min-h-0 sm:px-0">
          Details <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}

/* ─── detail modal ──────────────────────────────────────────────────────── */
function NotifDetailModal({
  n, electionName, onClose, onEdit, onStatus,
}: {
  n: NotifItem; electionName: (id: string) => string;
  onClose: () => void; onEdit: () => void; onStatus: (s: NotifStatus) => void;
}) {
  const Icon = CHANNEL_ICON[n.channel];
  return (
    <Modal open onClose={onClose} title="Notification details" wide
      footer={<>
        <button onClick={onClose} className="btn-secondary !py-2 text-sm">Close</button>
        <button onClick={onEdit} className="btn-primary !py-2 text-sm"><Pencil size={15} /> Edit notification</button>
      </>}>
      <div className="flex items-start gap-3 mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${n.priority === 'critical' ? 'bg-red-500/10' : 'bg-accent/10'}`}>
          {n.priority === 'critical' ? <BellRing size={20} className="text-red-500" /> : <Icon size={20} className="text-accent" />}
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-primary leading-snug">{n.title}</h3>
          <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
            <Pill cls={NOTIF_PRIORITY_META[n.priority].cls}>{NOTIF_PRIORITY_META[n.priority].label}</Pill>
            <Pill cls={NOTIF_STATUS_META[n.status].cls}>{NOTIF_STATUS_META[n.status].label}</Pill>
            <span className="text-[10px] font-semibold text-secondary bg-dim rounded-full px-2 py-1">{n.category}</span>
          </div>
        </div>
      </div>

      <p className="text-sm text-secondary leading-relaxed mb-4">{n.body}</p>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 mb-4">
        <Row k="Election" v={electionName(n.election)} />
        <Row k="Channel" v={n.channel} />
        <Row k="Recipients reached" v={`${fmt(n.reach)} ${n.audienceKind === 'user' ? 'user' : 'members'}`} />
        <Row k="Sent" v={n.when} />
        <Row k="Created" v={n.created} />
        <Row k="Notification ID" v={n.id} />
      </dl>

      <div className="mb-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Audience</p>
        <div className="flex flex-wrap gap-1.5">
          {n.audienceKind === 'user' ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary border border-default rounded-xl px-2.5 py-1.5">
              <User size={12} className="text-muted" /> {n.recipient}
            </span>
          ) : n.groups.length ? n.groups.map(g => (
            <span key={g} className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary border border-default rounded-xl px-2.5 py-1.5">
              <Users size={12} className="text-muted" /> {g}
              <span className="opacity-60">{fmt(MEMBER_TYPE_SIZE[g] ?? 0)}</span>
            </span>
          )) : <span className="text-xs text-muted italic">No audience</span>}
        </div>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Update status</p>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_ORDER.map(s => (
            <button key={s} onClick={() => onStatus(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition-all inline-flex items-center gap-1.5
                ${n.status === s ? 'border-accent bg-accent/10 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
              {n.status === s && <CheckCircle2 size={13} />}{NOTIF_STATUS_META[s].label}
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

/* ─── composer (create / edit) ──────────────────────────────────────────── */
function Composer({
  edit, elections, electionName, onSubmit,
}: {
  edit?: NotifItem; elections: { id: string; name: string }[];
  electionName: (id: string) => string;
  onSubmit: (f: NotifForm, schedule: boolean) => void;
}) {
  const [form, setForm] = useState<NotifForm>(
    edit
      ? { title: edit.title, body: edit.body, audienceKind: edit.audienceKind, groups: [...edit.groups], recipient: edit.recipient, channel: edit.channel, priority: edit.priority, category: edit.category, election: edit.election, status: edit.status }
      : EMPTY_FORM,
  );
  const [touched, setTouched] = useState(false);
  const [userQuery, setUserQuery] = useState('');

  const titleValid = form.title.trim().length > 0;
  const bodyValid = form.body.trim().length > 0;
  const audienceValid = form.audienceKind === 'user' ? form.recipient.trim().length > 0 : form.groups.length > 0;
  const valid = titleValid && bodyValid && audienceValid;

  const toggleGroup = (g: GroupMemberType) =>
    setForm(f => ({ ...f, groups: f.groups.includes(g) ? f.groups.filter(x => x !== g) : [...f.groups, g] }));

  const reach = form.audienceKind === 'user' ? (form.recipient ? 1 : 0) : segmentsReach(form.groups);

  const userMatches = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return [];
    return PLATFORM_USERS.filter(u => u.name.toLowerCase().includes(q)).slice(0, 6);
  }, [userQuery]);

  function submit(schedule: boolean) {
    setTouched(true);
    if (!valid) return;
    onSubmit({ ...form, title: form.title.trim(), body: form.body.trim(), recipient: form.recipient.trim() }, schedule);
    if (!edit) { setForm(EMPTY_FORM); setUserQuery(''); setTouched(false); }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* audience kind toggle */}
      <div className="flex gap-2">
        <button type="button" onClick={() => setForm(f => ({ ...f, audienceKind: 'segments' }))}
          className={`flex-1 text-sm font-semibold px-3 py-2 rounded-xl border inline-flex items-center justify-center gap-1.5 ${form.audienceKind === 'segments' ? 'border-accent bg-accent/8 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
          <Users size={15} /> Group of users
        </button>
        <button type="button" onClick={() => setForm(f => ({ ...f, audienceKind: 'user' }))}
          className={`flex-1 text-sm font-semibold px-3 py-2 rounded-xl border inline-flex items-center justify-center gap-1.5 ${form.audienceKind === 'user' ? 'border-accent bg-accent/8 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
          <User size={15} /> Single user
        </button>
      </div>

      {form.audienceKind === 'segments' ? (
        <Field label={`Target groups${form.groups.length ? ` · ${form.groups.length} selected` : ''}`} required
          error={touched && !audienceValid ? 'Select at least one group' : ''}>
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
      ) : (
        <Field label="Recipient" required error={touched && !audienceValid ? 'Choose a recipient' : ''}>
          {form.recipient ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent bg-accent/10 border border-accent/25 rounded-xl px-3 py-1.5">
                <User size={14} /> {form.recipient}
              </span>
              <button type="button" onClick={() => { setForm(f => ({ ...f, recipient: '' })); setUserQuery(''); }} className="text-xs font-semibold text-muted hover:text-red-600">Change</button>
            </div>
          ) : (
            <div className="relative">
              <Search size={14} className="text-muted pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={userQuery} onChange={e => setUserQuery(e.target.value)} placeholder="Search a user by name…" className="input-field text-sm pl-9" />
              {userMatches.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-xl border border-default bg-page shadow-card overflow-hidden">
                  {userMatches.map(u => (
                    <button key={u.id} type="button" onClick={() => { setForm(f => ({ ...f, recipient: u.name })); setUserQuery(''); }}
                      className="flex items-center gap-2 w-full px-3 py-2 text-left text-sm text-primary hover:bg-dim transition-colors">
                      <User size={14} className="text-muted" /> <span className="font-medium">{u.name}</span>
                      <span className="text-[11px] text-muted ml-auto">{u.type}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Field>
      )}

      <Field label="Title" required error={touched && !titleValid ? 'Title is required' : ''}>
        <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Submit final results by 5PM" className="input-field text-sm" />
      </Field>

      <Field label="Message" required error={touched && !bodyValid ? 'Message is required' : ''}>
        <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} rows={3} placeholder="Write the notification message…" className="input-field text-sm resize-none" />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Election">
          <SelectInput value={form.election} onChange={v => setForm(f => ({ ...f, election: v }))}
            options={['', ...elections.map(e => e.id)]}
            labels={v => (v === '' ? 'General · all elections' : electionName(v))} />
        </Field>
        <Field label="Category">
          <SelectInput value={form.category} onChange={v => setForm(f => ({ ...f, category: v as NotifCategory }))}
            options={NOTIF_CATEGORIES} />
        </Field>
      </div>

      <Field label="Priority">
        <div className="grid grid-cols-3 gap-2">
          {(['normal', 'important', 'critical'] as NotifPriority[]).map(p => (
            <button key={p} type="button" onClick={() => setForm(f => ({ ...f, priority: p }))}
              className={`text-xs font-semibold py-2 rounded-xl border transition-all inline-flex items-center justify-center gap-1.5 ${form.priority === p ? 'border-accent bg-accent/8 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
              {p === 'critical' && <ShieldAlert size={13} />}{NOTIF_PRIORITY_META[p].label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Channel">
        <div className="grid grid-cols-5 gap-2">
          {COMMS_CHANNELS.map(c => {
            const Icon = CHANNEL_ICON[c];
            return (
              <button key={c} type="button" onClick={() => setForm(f => ({ ...f, channel: c }))}
                className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border text-[11px] font-semibold transition-all ${form.channel === c ? 'border-accent bg-accent/8 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
                <Icon size={16} />{c}
              </button>
            );
          })}
        </div>
      </Field>

      {reach > 0 && (
        <div className="flex items-center gap-2 text-[11px] text-muted">
          <Users size={13} /> Estimated reach <span className="font-semibold text-secondary">{fmt(reach)}</span> {form.audienceKind === 'user' ? 'user' : `members across ${form.groups.length} group(s)`}
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {!edit && (
          <button onClick={() => submit(true)} disabled={!valid} className="btn-secondary !py-2 text-sm disabled:opacity-40"><Clock size={15} /> Schedule</button>
        )}
        <button onClick={() => submit(false)} disabled={!valid} className="btn-primary !py-2 text-sm disabled:opacity-40">
          {edit ? <><Pencil size={15} /> Save changes</> : (form.priority === 'critical' ? <><Megaphone size={15} /> Send alert</> : <><Send size={15} /> Send notification</>)}
        </button>
      </div>
    </div>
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
        className="appearance-none h-10 sm:h-9 pl-9 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer max-w-[210px] truncate">
        {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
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
