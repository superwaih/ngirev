'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Calendar, CheckCircle2, Clock, Eye, History, Megaphone,
  MessageSquare, MessagesSquare, Phone, RefreshCw, Send, ShieldCheck,
  Trash2, UserMinus, UserPlus, Users, X,
} from 'lucide-react';
import { EmptyState, Modal, PageHeader, Pill, SearchInput, SectionCard, StatGrid, type Stat } from '@/components/super-admin/ui';
import { NIGERIAN_STATES } from '@/data/locations';

type Member = { id: string; name?: string; displayName?: string; role?: string; status?: string; email?: string; state?: string; lga?: string; ward?: string; scopeVerified?: boolean };
type Message = { id: string; body?: string; content?: string; sender?: Member | string; createdAt?: string; sentAt?: string; status?: string; removed?: boolean };
type Conversation = {
  id: string; name?: string; title?: string; type?: string; status?: string; election?: { id?: string; name?: string } | string;
  geography?: { state?: string; lga?: string; ward?: string } | string; members?: Member[]; memberCount?: number;
  lastMessage?: Message | string; lastMessageAt?: string; updatedAt?: string; messages?: Message[]; call?: Record<string, unknown> | null;
  callMetadata?: Record<string, unknown> | null; audit?: AuditItem[];
};
type AuditItem = { id: string; action?: string; reason?: string; actor?: string | Member; createdAt?: string; timestamp?: string };
type Broadcast = { id: string; title?: string; body?: string; status?: string; scheduledAt?: string; createdAt?: string; audience?: string; metrics?: { delivered?: number; read?: number; targeted?: number }; delivered?: number; read?: number; targeted?: number };
type AdminData = { metrics?: Record<string, number>; conversations?: Conversation[]; users?: Member[]; audit?: AuditItem[]; broadcasts?: Broadcast[] };
const ALL = 'all';

const text = (value: unknown) => typeof value === 'string' ? value : '';
const date = (value?: string) => value ? new Date(value).toLocaleString() : 'Not recorded';
const label = (conversation: Conversation) => conversation.name || conversation.title || `Conversation ${conversation.id}`;
const memberName = (member?: Member | string) => typeof member === 'string' ? member : member?.displayName || member?.name || 'Unknown user';
const messageText = (message?: Message | string) => typeof message === 'string' ? message : message?.body || message?.content || '';
const geo = (value?: Conversation['geography']) => typeof value === 'string' ? value : [value?.ward, value?.lga, value?.state].filter(Boolean).join(', ');
const election = (value?: Conversation['election']) => typeof value === 'string' ? value : value?.name || '';
const statusClass = (status?: string) => status === 'closed' || status === 'suspended' ? 'bg-red-500/10 text-red-700 dark:text-red-300' : 'bg-green-500/10 text-green-700 dark:text-green-300';

export default function MessagingView() {
  const [data, setData] = useState<AdminData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [typeF, setTypeF] = useState(ALL);
  const [statusF, setStatusF] = useState(ALL);
  const [geoF, setGeoF] = useState(ALL);
  const [electionF, setElectionF] = useState(ALL);
  const [contentF, setContentF] = useState('');
  const [userF, setUserF] = useState(ALL);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Conversation | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [action, setAction] = useState<{ kind: string; payload?: Record<string, unknown> } | null>(null);
  const [broadcastOpen, setBroadcastOpen] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [response, broadcastsResponse] = await Promise.all([
        fetch('/api/messages/admin', { credentials: 'include' }),
        fetch('/api/messages/broadcasts', { credentials: 'include' }),
      ]);
      const body = await response.json().catch(() => ({}));
      const broadcastsBody = await broadcastsResponse.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Failed to load the messaging console');
      if (!broadcastsResponse.ok) throw new Error(broadcastsBody.error || 'Failed to load broadcasts');
      const liveBroadcasts = broadcastsBody.broadcasts ?? broadcastsBody;
      setData({ ...body, conversations: Array.isArray(body.conversations) ? body.conversations : [], users: Array.isArray(body.users) ? body.users : [], audit: Array.isArray(body.audit) ? body.audit : [], broadcasts: Array.isArray(liveBroadcasts) ? liveBroadcasts : [] });
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Failed to load the messaging console');
    } finally { if (!quiet) setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const conversations = data.conversations ?? [];
  const users = data.users ?? [];
  const pendingSubscribers = users.filter(user => user.role === 'subscriber' && user.status === 'approved' && !user.scopeVerified);
  const types = useMemo(() => [...new Set(conversations.map(c => text(c.type)).filter(Boolean))], [conversations]);
  const statuses = useMemo(() => [...new Set(conversations.map(c => text(c.status)).filter(Boolean))], [conversations]);
  const geographies = useMemo(() => [...new Set(conversations.map(c => geo(c.geography)).filter(Boolean))], [conversations]);
  const elections = useMemo(() => [...new Set(conversations.map(c => election(c.election)).filter(Boolean))], [conversations]);
  const shown = useMemo(() => conversations.filter(c => {
    const haystack = `${label(c)} ${messageText(c.lastMessage)} ${c.members?.map(memberName).join(' ') || ''}`.toLowerCase();
    return (typeF === ALL || c.type === typeF) && (statusF === ALL || c.status === statusF) &&
      (geoF === ALL || geo(c.geography) === geoF) && (electionF === ALL || election(c.election) === electionF) &&
      (userF === ALL || c.members?.some(m => m.id === userF)) &&
      (!query.trim() || haystack.includes(query.toLowerCase())) &&
      (!contentF.trim() || `${messageText(c.lastMessage)} ${c.messages?.map(m => messageText(m)).join(' ')}`.toLowerCase().includes(contentF.toLowerCase()));
  }), [conversations, typeF, statusF, geoF, electionF, userF, query, contentF]);
  const metrics = data.metrics ?? {};
  const stats: Stat[] = [
    { icon: MessagesSquare, label: 'Conversations', value: metrics.conversations ?? conversations.length, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Users, label: 'Monitored users', value: metrics.users ?? users.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: AlertTriangle, label: 'Open moderation', value: metrics.flagged ?? metrics.openModeration ?? 0, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: Megaphone, label: 'Broadcasts', value: metrics.broadcasts ?? (data.broadcasts?.length ?? 0), color: 'text-violet-500', bg: 'bg-violet-500/10' },
  ];

  async function inspect(id: string) {
    setSelectedId(id); setDetailLoading(true); setDetail(null);
    try {
      const response = await fetch(`/api/messages/conversations/${id}`, { credentials: 'include' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Failed to load conversation');
      setDetail(body.conversation
        ? { ...body.conversation, messages: body.messages ?? body.conversation.messages }
        : body);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Failed to load conversation'); }
    finally { setDetailLoading(false); }
  }
  async function moderate(kind: string, payload: Record<string, unknown>, reason: string) {
    if (!selectedId) return;
    const response = await fetch(`/api/messages/conversations/${selectedId}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: kind, ...payload, reason }) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'Moderation action failed');
    await load(true); await inspect(selectedId);
  }
  return <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1320px] mx-auto pb-safe">
    <PageHeader icon={MessagesSquare} title="Messaging Monitoring" subtitle="Live supervision, moderation and in-app broadcast delivery." actions={<button onClick={() => setBroadcastOpen(true)} className="btn-primary !py-2 !px-3 text-sm"><Megaphone size={15} /> New in-app broadcast</button>} />
    <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex gap-3"><ShieldCheck className="text-amber-600 shrink-0" size={19} /><p className="text-xs text-secondary leading-relaxed"><strong className="text-primary">Super Admin access notice.</strong> You are authorized to inspect all direct and group message content for safety, electoral integrity and platform operations. Every moderation action is reasoned and recorded in the immutable audit timeline.</p></div>
    <StatGrid stats={stats} />
    <SubscriberScopeVerification users={pendingSubscribers} onVerified={() => load(true)} />
    <SectionCard className="mb-4" title="Live conversation monitor" actions={<button onClick={() => void load()} disabled={loading} className="btn-secondary !py-2 !px-3 text-xs"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh</button>}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <SearchInput value={query} onChange={setQuery} placeholder="Search conversations or members…" />
        <Select value={typeF} onChange={setTypeF} label="Type" options={types} /><Select value={statusF} onChange={setStatusF} label="Status" options={statuses} />
        <Select value={geoF} onChange={setGeoF} label="Geography" options={geographies} />
        <Select value={electionF} onChange={setElectionF} label="Election" options={elections} />
        <Select value={userF} onChange={setUserF} label="User" options={users.map(u => ({ value: u.id, label: memberName(u) }))} />
        <label className="flex flex-col gap-1"><span className="text-[10px] font-bold uppercase tracking-widest text-muted">Content</span><input value={contentF} onChange={e => setContentF(e.target.value)} className="input-field !py-2 text-sm" placeholder="Search message content…" /></label>
      </div>
    </SectionCard>
    {error && <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{error} <button onClick={() => void load()} className="font-semibold underline">Retry</button></div>}
    <SectionCard noPad title="Conversations" subtitle={`Showing ${shown.length} of ${conversations.length}`}>
      {loading && !conversations.length ? <div className="py-16 text-center text-sm text-muted">Loading live messaging data…</div> : !shown.length ? <EmptyState icon={MessagesSquare} title={conversations.length ? 'No matching conversations' : 'No conversations available'} sub="Adjust the monitor filters or wait for new activity." /> : <div className="divide-y divide-dim">{shown.map(c => <button key={c.id} onClick={() => void inspect(c.id)} className="w-full text-left p-4 hover:bg-dim/40 transition-colors"><div className="flex gap-3"><div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0"><MessageSquare size={17} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><strong className="text-sm text-primary">{label(c)}</strong><Pill cls={statusClass(c.status)}>{c.status || 'active'}</Pill><span className="text-[11px] text-muted">{c.type || 'conversation'} · {c.memberCount ?? c.members?.length ?? 0} members</span></div><p className="text-xs text-secondary truncate mt-1">{messageText(c.lastMessage) || 'No preview available'}</p><p className="text-[11px] text-muted mt-1">{[election(c.election), geo(c.geography), date(c.lastMessageAt || c.updatedAt)].filter(Boolean).join(' · ')}</p></div><Eye size={16} className="text-muted mt-1" /></div></button>)}</div>}
    </SectionCard>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4"><Broadcasts broadcasts={data.broadcasts ?? []} /><AuditTimeline audit={data.audit ?? []} /></div>
    <Inspector conversation={detail} loading={detailLoading} onClose={() => { setSelectedId(null); setDetail(null); }} onAction={(kind, payload) => setAction({ kind, payload })} />
    <ModerationModal action={action} onClose={() => setAction(null)} onConfirm={async (reason, payload) => { if (!action) return; await moderate(action.kind, payload, reason); setAction(null); }} />
    <BroadcastModal open={broadcastOpen} users={users} onClose={() => setBroadcastOpen(false)} onSent={async () => { setBroadcastOpen(false); await load(true); }} />
  </div>;
}

function SubscriberScopeVerification({ users, onVerified }: { users: Member[]; onVerified: () => Promise<void> }) {
  return (
    <SectionCard className="mb-4" title="Subscriber messaging access" subtitle={`${users.length} awaiting geography verification`}>
      <p className="text-xs text-secondary mb-3">Self-reported geography never grants messaging access automatically. Confirm the subscriber’s assignment before approving a concrete state scope.</p>
      {users.length ? <div className="space-y-3">{users.map(user => <ScopeVerificationRow key={user.id} user={user} onVerified={onVerified} />)}</div>
        : <div className="text-xs text-muted py-2"><CheckCircle2 size={14} className="inline mr-1.5 text-green-600" />No subscriber scopes are waiting for review.</div>}
    </SectionCard>
  );
}

function ScopeVerificationRow({ user, onVerified }: { user: Member; onVerified: () => Promise<void> }) {
  const [state, setState] = useState(user.state || '');
  const [lga, setLga] = useState(user.lga || '');
  const [ward, setWard] = useState(user.ward || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function verify() {
    setSaving(true); setError('');
    try {
      const response = await fetch(`/api/messages/admin/users/${user.id}/scope`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, lga: lga || null, ward: ward || null }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Scope verification failed');
      await onVerified();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Scope verification failed');
    } finally { setSaving(false); }
  }
  return <div className="rounded-xl border border-default p-3">
    <div className="flex flex-wrap items-center justify-between gap-2 mb-2"><div><p className="text-sm font-semibold text-primary">{memberName(user)}</p><p className="text-[11px] text-muted">Claimed: {[user.ward, user.lga, user.state].filter(Boolean).join(', ') || 'No geography supplied'}</p></div><Pill cls="bg-amber-500/10 text-amber-700 dark:text-amber-300">Pending verification</Pill></div>
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
      <select aria-label={`Verified state for ${memberName(user)}`} value={state} onChange={event => setState(event.target.value)} className="input-field !py-2 text-sm"><option value="">Choose state</option>{NIGERIAN_STATES.map(item => <option key={item} value={item}>{item}</option>)}</select>
      <input aria-label={`Verified LGA for ${memberName(user)}`} value={lga} onChange={event => setLga(event.target.value)} className="input-field !py-2 text-sm" placeholder="LGA (optional)" />
      <input aria-label={`Verified ward for ${memberName(user)}`} value={ward} onChange={event => setWard(event.target.value)} className="input-field !py-2 text-sm" placeholder="Ward (optional)" />
      <button onClick={() => void verify()} disabled={saving || !state} className="btn-primary !py-2 text-sm"><ShieldCheck size={14} />{saving ? 'Verifying…' : 'Verify scope'}</button>
    </div>
    {error && <p role="alert" className="text-xs text-red-600 mt-2">{error}</p>}
  </div>;
}

function Select({ value, onChange, label, options }: {
  value: string; onChange: (v: string) => void; label: string; options: (string | { value: string; label: string })[];
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)} className="input-field !py-2 text-sm">
        <option value={ALL}>All {label.toLowerCase()}s</option>
        {options.map(option => typeof option === 'string'
          ? <option key={option} value={option}>{option}</option>
          : <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

function Broadcasts({ broadcasts }: { broadcasts: Broadcast[] }) {
  return (
    <SectionCard noPad title="In-app broadcasts" subtitle="Delivery and read metrics">
      <div className="divide-y divide-dim">
        {broadcasts.length > 0 ? broadcasts.map(broadcast => (
          <div key={broadcast.id} className="p-4">
            <div className="flex justify-between gap-2">
              <strong className="text-sm text-primary">{broadcast.title || 'Untitled broadcast'}</strong>
              <Pill cls={broadcast.status === 'scheduled' ? 'bg-blue-500/10 text-blue-600' : 'bg-green-500/10 text-green-600'}>
                {broadcast.status || 'sent'}
              </Pill>
            </div>
            <p className="text-xs text-secondary mt-1 line-clamp-2">{broadcast.body}</p>
            <p className="text-[11px] text-muted mt-2">
              In-app only · targeted {broadcast.metrics?.targeted ?? broadcast.targeted ?? 0}
              {' · '}delivered {broadcast.metrics?.delivered ?? broadcast.delivered ?? 0}
              {' · '}read {broadcast.metrics?.read ?? broadcast.read ?? 0}
              {broadcast.scheduledAt ? ` · scheduled ${date(broadcast.scheduledAt)}` : ''}
            </p>
          </div>
        )) : (
          <EmptyState icon={Megaphone} title="No broadcasts yet" sub="Sent and scheduled in-app broadcasts appear here." />
        )}
      </div>
    </SectionCard>
  );
}

function AuditTimeline({ audit }: { audit: AuditItem[] }) {
  return (
    <SectionCard noPad title="Immutable audit timeline" subtitle="Server-recorded messaging oversight">
      <div className="divide-y divide-dim">
        {audit.length > 0 ? audit.map(item => (
          <div key={item.id} className="p-4 border-l-2 border-accent/30">
            <p className="text-xs font-semibold text-primary">{item.action || 'Messaging activity'}</p>
            <p className="text-[11px] text-muted mt-1">{memberName(item.actor)} · {date(item.createdAt || item.timestamp)}</p>
            {item.reason && <p className="text-xs text-secondary mt-1">{item.reason}</p>}
          </div>
        )) : (
          <EmptyState icon={History} title="No audit entries" sub="Moderation activity will be recorded here." />
        )}
      </div>
    </SectionCard>
  );
}

function Inspector({ conversation, loading, onClose, onAction }: { conversation: Conversation | null; loading: boolean; onClose: () => void; onAction: (kind: string, payload?: Record<string, unknown>) => void }) {
  if (!conversation && !loading) return null;
  const members = conversation?.members ?? [];
  const messages = conversation?.messages ?? [];
  const calls = (conversation as Conversation & { calls?: Record<string, unknown>[] })?.calls ?? [];
  const call = conversation?.callMetadata ?? conversation?.call ?? calls[0];
  return <Modal open onClose={onClose} wide title={loading ? 'Loading conversation…' : `Conversation inspector — ${label(conversation!)}`}>
    {loading ? <div className="py-16 text-center text-sm text-muted">Loading messages, members and call metadata…</div> : <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
      <div><div className="rounded-xl border border-default bg-dim/30 max-h-[48vh] overflow-y-auto p-3 space-y-3">{messages.length ? messages.map(m => <div key={m.id} className="rounded-xl bg-page border border-default p-3"><div className="flex justify-between gap-2 text-[11px] text-muted"><span>{memberName(m.sender)}</span><span>{date(m.createdAt || m.sentAt)}</span></div><p className={`text-sm mt-1 ${m.removed ? 'italic text-muted' : 'text-primary'}`}>{m.removed ? 'Message removed' : messageText(m)}</p>{!m.removed && <button onClick={() => onAction('remove_message', { messageId: m.id })} className="mt-2 text-[11px] text-red-600 font-semibold"><Trash2 size={11} className="inline mr-1" />Remove message</button>}</div>) : <p className="py-12 text-center text-xs text-muted">No messages were returned for this conversation.</p>}</div></div>
      <aside className="space-y-3"><div className="rounded-xl border border-default p-3"><p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Conversation controls</p><button onClick={() => onAction('rename')} className="btn-secondary !py-2 !px-3 text-xs w-full mb-2">Rename conversation</button><button onClick={() => onAction('close_group')} className="btn-danger !py-2 !px-3 text-xs w-full">Close group</button></div>
      <div className="rounded-xl border border-default p-3"><p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Membership · {members.length}</p>{members.map(m => <div key={m.id} className="py-2 border-b border-dim last:border-0"><p className="text-xs font-semibold text-primary">{memberName(m)}</p><p className="text-[10px] text-muted">{m.role || 'member'} · {m.status || 'active'}</p><div className="flex gap-2 mt-1.5 text-[10px] font-semibold"><button onClick={() => onAction('promote', { userId: m.id })} className="text-accent">Promote</button><button onClick={() => onAction('demote', { userId: m.id })} className="text-secondary">Demote</button><button onClick={() => onAction('remove_member', { userId: m.id })} className="text-red-600">Remove</button><button onClick={() => onAction('suspend_user', { userId: m.id })} className="text-red-600">Suspend</button></div></div>)}<button onClick={() => onAction('add_members')} className="text-xs font-semibold text-accent mt-3"><UserPlus size={13} className="inline mr-1" />Add member</button></div>
      <div className="rounded-xl border border-default p-3"><p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2"><Phone size={12} className="inline mr-1" />Call metadata</p>{call ? Object.entries(call).map(([key, value]) => <p key={key} className="text-[11px] text-secondary py-0.5"><span className="text-muted">{key}: </span>{String(value)}</p>) : <p className="text-xs text-muted">No call metadata.</p>}</div></aside>
    </div>}
  </Modal>;
}

function ModerationModal({ action, onClose, onConfirm }: { action: { kind: string; payload?: Record<string, unknown> } | null; onClose: () => void; onConfirm: (reason: string, payload: Record<string, unknown>) => Promise<void> }) {
  const [reason, setReason] = useState(''); const [value, setValue] = useState(''); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  useEffect(() => { setReason(''); setValue(''); setError(''); }, [action?.kind]);
  if (!action) return null;
  const currentAction = action;
  const needsValue = currentAction.kind === 'rename' || currentAction.kind === 'add_members';
  const payload: Record<string, unknown> = needsValue
    ? (currentAction.kind === 'rename'
      ? { ...currentAction.payload, name: value.trim() }
      : { ...currentAction.payload, memberIds: [value.trim()] })
    : (currentAction.payload ?? {});
  async function submit() {
    if (reason.trim().length < 3) {
      setError('Enter a moderation reason (at least 3 characters).');
      return;
    }
    if (needsValue && !value.trim()) {
      setError(currentAction.kind === 'rename' ? 'Enter a new conversation name.' : 'Enter a user ID.');
      return;
    }
    setSaving(true);
    try {
      await onConfirm(reason.trim(), payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setSaving(false);
    }
  }
  return <Modal open onClose={onClose} title="Confirm moderation action" footer={<><button onClick={onClose} className="btn-secondary !py-2 text-sm">Cancel</button><button onClick={() => void submit()} disabled={saving} className="btn-danger !py-2 text-sm">{saving ? 'Saving…' : 'Confirm & audit'}</button></>}><p className="text-sm text-secondary">This will perform <strong className="text-primary">{action.kind.replaceAll('_', ' ')}</strong> and add a permanent audit entry.</p>{needsValue && <input value={value} onChange={e => setValue(e.target.value)} className="input-field mt-3 text-sm" placeholder={action.kind === 'rename' ? 'New conversation name' : 'User ID to add'} />}<textarea value={reason} onChange={e => setReason(e.target.value)} className="input-field mt-3 text-sm resize-none" rows={3} placeholder="Required reason for this action" />{error && <p role="alert" className="text-xs text-red-600 mt-2">{error}</p>}</Modal>;
}

function BroadcastModal({ open, users, onClose, onSent }: { open: boolean; users: Member[]; onClose: () => void; onSent: () => Promise<void> }) {
  const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [audience, setAudience] = useState('all'); const [scheduledAt, setScheduledAt] = useState(''); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  async function send() { if (!title.trim() || !body.trim()) return setError('A title and message are required.'); setSaving(true); setError(''); try { const response = await fetch('/api/messages/broadcasts', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: title.trim(), body: body.trim(), audience: audience === 'all' ? { type: 'all' } : { type: 'user', userId: audience }, scheduledAt: scheduledAt || undefined, channel: 'in_app' }) }); const result = await response.json().catch(() => ({})); if (!response.ok) throw new Error(result.error || 'Failed to create broadcast'); await onSent(); } catch (e) { setError(e instanceof Error ? e.message : 'Failed to create broadcast'); } finally { setSaving(false); } }
  return <Modal open={open} onClose={onClose} wide title="New in-app broadcast" footer={<><button className="btn-secondary !py-2 text-sm" onClick={onClose}>Cancel</button><button className="btn-primary !py-2 text-sm" disabled={saving} onClick={() => void send()}><Send size={14} />{scheduledAt ? 'Schedule' : 'Send'} in-app</button></>}><p className="text-xs text-muted mb-4">In-app delivery only. SMS, WhatsApp, email and push are outside this console’s scope.</p><div className="grid gap-3"><input value={title} onChange={e => setTitle(e.target.value)} className="input-field text-sm" placeholder="Broadcast title" /><textarea value={body} onChange={e => setBody(e.target.value)} className="input-field text-sm resize-none" rows={4} placeholder="Broadcast message" /><label className="text-xs font-semibold text-primary">Target audience<select value={audience} onChange={e => setAudience(e.target.value)} className="input-field text-sm mt-1"><option value="all">All eligible users</option>{users.map(u => <option key={u.id} value={u.id}>{memberName(u)}</option>)}</select></label><label className="text-xs font-semibold text-primary">Schedule (optional)<input type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} className="input-field text-sm mt-1" /></label>{error && <p role="alert" className="text-xs text-red-600">{error}</p>}</div></Modal>;
}