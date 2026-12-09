'use client';

import { useMemo, useState } from 'react';
import {
  GraduationCap, Send, BellRing, BadgeCheck, CheckCircle2, Clock, Inbox,
  UserCheck, X, Check,
} from 'lucide-react';
import {
  PageHeader, StatGrid, SectionCard, FilterChips, EmptyState, Pill, Modal, type Stat,
} from '@/components/super-admin/ui';
import { useSuperAdmin, CURRENT_ADMIN } from '@/context/SuperAdminContext';
import { ELECTIONS, TRAINEES, electionName, type Trainee } from '@/data/superAdminMock';
import {
  TraineeTable, TraineeFilters, applyTraineeFilters, EMPTY_FILTERS, type TraineeFilterState,
} from '@/components/super-admin/onboarding/parts';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'in-training', label: 'In Training' },
  { key: 'approvals', label: 'Approvals' },
  { key: 'certified', label: 'Certified' },
  { key: 'requests', label: 'Training Requests' },
];

const NOT_COMPLETE: Trainee['status'][] = ['not-started', 'in-progress'];
const DEFAULT_MSG =
  'Hello, our records show your platform training is still incomplete. Please complete your assigned modules and attend your scheduled session to be certified ahead of your election assignment.';

export default function OnboardingView() {
  const { log } = useSuperAdmin();
  const [people, setPeople] = useState<Trainee[]>(TRAINEES);
  const [tab, setTab] = useState('overview');
  const [filters, setFilters] = useState<TraineeFilterState>(EMPTY_FILTERS);
  const [msgTarget, setMsgTarget] = useState<Trainee | 'bulk' | null>(null);
  const [msgBody, setMsgBody] = useState(DEFAULT_MSG);
  const [confirm, setConfirm] = useState('');

  const stateOptions = useMemo(
    () => Array.from(new Set(people.map(p => p.state))).sort(),
    [people],
  );
  const electionOptions = useMemo(() => ELECTIONS.map(e => ({ id: e.id, name: e.name })), []);

  /* ── bucket by tab, then apply the shared filter set ── */
  const bucket = useMemo(() => {
    switch (tab) {
      case 'in-training': return people.filter(p => NOT_COMPLETE.includes(p.status));
      case 'approvals':   return people.filter(p => p.status === 'completed');
      case 'certified':   return people.filter(p => p.status === 'certified');
      case 'requests':    return people.filter(p => p.status === 'requested');
      default:            return people;
    }
  }, [people, tab]);

  const shown = useMemo(() => applyTraineeFilters(bucket, filters), [bucket, filters]);

  const stats: Stat[] = [
    { icon: BellRing, label: 'In Training', value: people.filter(p => NOT_COMPLETE.includes(p.status)).length, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: Clock, label: 'Awaiting Approval', value: people.filter(p => p.status === 'completed').length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: BadgeCheck, label: 'Certified', value: people.filter(p => p.status === 'certified').length, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Inbox, label: 'Training Requests', value: people.filter(p => p.status === 'requested').length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
  ];

  /* ── actions ── */
  function certify(t: Trainee) {
    setPeople(prev => prev.map(x => x.id === t.id ? { ...x, status: 'certified', approvedBy: `${CURRENT_ADMIN.name} (${CURRENT_ADMIN.roleId})` } : x));
    log('training:certify', `${t.id} · ${t.name} → certified`, true);
  }
  function approveRequest(t: Trainee) {
    setPeople(prev => prev.map(x => x.id === t.id ? { ...x, status: 'not-started', session: 'Cohort 13 · Feb 22' } : x));
    log('training:enroll', `${t.id} · ${t.name} → enrolled`);
  }
  function declineRequest(t: Trainee) {
    setPeople(prev => prev.filter(x => x.id !== t.id));
    log('training:request_decline', `${t.id} · ${t.name}`);
  }
  function sendMessage() {
    if (msgTarget === 'bulk') {
      const targets = applyTraineeFilters(people.filter(p => NOT_COMPLETE.includes(p.status)), filters);
      log('training:reminder_bulk', `${targets.length} trainees`);
      setConfirm(`Reminder sent to ${targets.length} trainee${targets.length === 1 ? '' : 's'}.`);
    } else if (msgTarget) {
      log('training:reminder', `${msgTarget.id} · ${msgTarget.name}`);
      setConfirm(`Reminder sent to ${msgTarget.name}.`);
    }
    setMsgTarget(null);
    setMsgBody(DEFAULT_MSG);
  }

  function openMsg(t: Trainee | 'bulk') { setMsgBody(DEFAULT_MSG); setMsgTarget(t); }

  function switchTab(k: string) { setTab(k); setFilters(EMPTY_FILTERS); }

  /* ── per-row action buttons (contextual) ── */
  function rowActions(t: Trainee) {
    if (t.status === 'requested') {
      return (
        <div className="inline-flex gap-1.5">
          <button onClick={() => approveRequest(t)} className="btn-primary !py-1.5 !px-2.5 text-xs"><UserCheck size={13} /> Enroll</button>
          <button onClick={() => declineRequest(t)} className="btn-secondary !py-1.5 !px-2.5 text-xs text-red-500"><X size={13} /></button>
        </div>
      );
    }
    if (t.status === 'completed') {
      return (
        <div className="inline-flex gap-1.5">
          <button onClick={() => certify(t)} className="btn-primary !py-1.5 !px-2.5 text-xs"><BadgeCheck size={13} /> Approve</button>
          <button onClick={() => openMsg(t)} className="btn-secondary !py-1.5 !px-2.5 text-xs"><Send size={13} /></button>
        </div>
      );
    }
    if (t.status === 'certified') {
      return <span className="inline-flex items-center gap-1 text-[11px] text-muted"><CheckCircle2 size={13} className="text-accent" /> {t.approvedBy ? 'Approved' : 'Certified'}</span>;
    }
    return <button onClick={() => openMsg(t)} className="btn-secondary !py-1.5 !px-2.5 text-xs"><BellRing size={13} /> Remind</button>;
  }

  const emptyByTab: Record<string, string> = {
    'in-training': 'Everyone has completed their training.',
    approvals: 'No trainees are awaiting approval.',
    certified: 'No certified trainees match this view.',
    requests: 'No pending training requests.',
    overview: 'No trainees match these filters.',
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1200px] mx-auto pb-safe">
      <PageHeader icon={GraduationCap} title="Onboarding & Training"
        subtitle="Platform-training certification for reporters, volunteers, coordinators & admins" />
      <StatGrid stats={stats} />

      <div className="mb-4 sm:mb-5 overflow-x-auto scrollbar-hide pb-1"><FilterChips options={TABS} value={tab} onChange={switchTab} /></div>

      {confirm && (
        <div className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 mb-4 border border-green-500/25 bg-green-500/8 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 size={15} /> {confirm}
          <button onClick={() => setConfirm('')} className="ml-auto text-muted hover:text-primary min-h-[40px] px-2"><X size={15} /></button>
        </div>
      )}

      <SectionCard
        noPad
        title={TABS.find(t => t.key === tab)?.label}
        subtitle={`${shown.length} ${shown.length === 1 ? 'trainee' : 'trainees'}`}
        actions={tab === 'in-training' && shown.length > 0
          ? <button onClick={() => openMsg('bulk')} className="btn-primary !py-2 !px-3 text-xs"><Send size={14} /> Message all</button>
          : undefined}>
        <div className="p-5 pb-0">
          <TraineeFilters value={filters} onChange={setFilters} states={stateOptions} elections={electionOptions} showStatus={tab === 'overview'} />
        </div>
        {shown.length === 0
          ? <EmptyState icon={GraduationCap} title="Nothing here" sub={emptyByTab[tab]} />
          : <TraineeTable rows={shown} actions={rowActions} />}
      </SectionCard>

      {msgTarget && (
        <Modal open wide onClose={() => setMsgTarget(null)} title={msgTarget === 'bulk' ? 'Message all in training' : `Message ${msgTarget.name}`}
          footer={<><button onClick={() => setMsgTarget(null)} className="btn-secondary !py-2 text-sm">Cancel</button><button onClick={sendMessage} className="btn-primary !py-2 text-sm"><Send size={15} /> Send reminder</button></>}>
          {msgTarget === 'bulk' ? (
            <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 border border-amber-500/25 bg-amber-500/8 mb-4">
              <BellRing size={16} className="text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs text-secondary leading-snug">This reminder will be sent to <strong>{applyTraineeFilters(people.filter(p => NOT_COMPLETE.includes(p.status)), filters).length}</strong> trainees who have not completed training in the current view.</p>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-4 text-xs text-muted">
              <Pill cls="bg-accent/12 text-accent border border-accent/25">{msgTarget.role}</Pill>
              <span>{msgTarget.email} · {msgTarget.state} / {msgTarget.lga}</span>
            </div>
          )}
          <label className="block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5">Message</label>
          <textarea value={msgBody} onChange={e => setMsgBody(e.target.value)} rows={5} className="input-field text-sm leading-relaxed resize-none" />
          {msgTarget !== 'bulk' && <p className="text-[11px] text-muted mt-2">Assigned election: {electionName(msgTarget.electionId)}</p>}
        </Modal>
      )}
    </div>
  );
}
