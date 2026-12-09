'use client';

import { useMemo, useState } from 'react';
import {
  LifeBuoy, Clock, CheckCircle2, Inbox, Reply, Send, MessageSquare, ArrowRight,
  ChevronDown, Filter, Calendar, UsersRound, ShieldQuestion,
  HelpCircle, Lightbulb, Wrench, UserCog, CreditCard, Briefcase, Eye,
  type LucideIcon,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, StatGrid, Avatar, EmptyState, SearchInput, DemoNote, type Stat,
} from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import {
  SUPPORT_TYPES, SUPPORT_TYPE_META, SUPPORT_USER_GROUPS,
  TICKET_PRIORITY_META, TICKET_STATUS_META,
  type TicketItem, type SupportType, type TicketStatus,
} from '@/data/superAdminMock';

/* ─── helpers ───────────────────────────────────────────────────────────── */
const TYPE_ICON: Record<SupportType, LucideIcon> = {
  'Enquiry': HelpCircle,
  'Feedback': MessageSquare,
  'Suggestion': Lightbulb,
  'Technical Issue': Wrench,
  'Account': UserCog,
  'Payment': CreditCard,
  'Partnership': Briefcase,
};

const STATUS_ORDER: TicketStatus[] = ['open', 'reviewing', 'resolved'];
/** sort weight so unresolved tickets surface first in the respond workspace */
const ATTN_WEIGHT: Record<TicketStatus, number> = { open: 0, reviewing: 1, resolved: 2 };

type Tab = 'inbox' | 'respond';

/* ─── view ──────────────────────────────────────────────────────────────── */
export default function SupportView() {
  const { tickets, elections, replyTicket, setTicketStatus, log } = useSuperAdmin();

  const electionName = useMemo(() => {
    const m = new Map(elections.map(e => [e.id, e.name]));
    return (id: string) => (id ? m.get(id) ?? id : 'General · not election-specific');
  }, [elections]);

  const [tab, setTab] = useState<Tab>('inbox');
  const [query, setQuery] = useState('');
  const [typeF, setTypeF] = useState('all');
  const [electionF, setElectionF] = useState('all');
  const [groupF, setGroupF] = useState('all');
  const [statusF, setStatusF] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter(t => {
      if (q && !(t.subject.toLowerCase().includes(q) || t.body.toLowerCase().includes(q) || t.requester.toLowerCase().includes(q))) return false;
      if (typeF !== 'all' && t.type !== typeF) return false;
      if (electionF !== 'all' && t.election !== electionF) return false;
      if (groupF !== 'all' && t.group !== groupF) return false;
      if (statusF !== 'all' && t.status !== statusF) return false;
      return true;
    });
  }, [tickets, query, typeF, electionF, groupF, statusF]);

  // respond workspace: unresolved first, then by recency of seed order
  const respondList = useMemo(
    () => [...tickets].sort((a, b) => ATTN_WEIGHT[a.status] - ATTN_WEIGHT[b.status]),
    [tickets],
  );
  const selected = useMemo(
    () => tickets.find(t => t.id === selectedId) ?? null,
    [tickets, selectedId],
  );

  const stats: Stat[] = [
    { icon: Inbox, label: 'Total tickets', value: tickets.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: LifeBuoy, label: 'Open', value: tickets.filter(t => t.status === 'open').length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Clock, label: 'Under review', value: tickets.filter(t => t.status === 'reviewing').length, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: CheckCircle2, label: 'Resolved', value: tickets.filter(t => t.status === 'resolved').length, color: 'text-accent', bg: 'bg-accent/10' },
  ];

  function openInRespond(t: TicketItem) {
    setSelectedId(t.id);
    setTab('respond');
  }

  function handleReply(body: string, status?: TicketStatus) {
    if (!selected) return;
    replyTicket(selected.id, body, status);
    log('ticket:respond', `${selected.id} · ${selected.subject}${status ? ` → ${TICKET_STATUS_META[status].label}` : ' · replied'}`);
  }

  function handleStatus(t: TicketItem, status: TicketStatus) {
    setTicketStatus(t.id, status);
    log('ticket:respond', `${t.id} · ${t.subject} → ${TICKET_STATUS_META[status].label}`);
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1180px] mx-auto pb-safe">
      <PageHeader icon={LifeBuoy} title="Support & Ticket Management"
        subtitle="Review, respond to & resolve every enquiry, feedback, suggestion & technical ticket" />

      <DemoNote>
        Simulated support desk. Triage user enquiries, feedback, suggestions, partnership requests & technical
        tickets from any group of users (subscribers, eyewitness reporters, volunteers, state / LGA / ward
        coordinators, admin teams & more), reply or update requesters, and mark issues under review or resolved.
        Changes persist locally on this device.
      </DemoNote>

      <StatGrid stats={stats} />

      {/* tabs */}
      <div className="flex gap-1.5 sm:gap-1 my-4 sm:my-5 p-1.5 sm:p-1 rounded-xl bg-dim/60 border border-default overflow-x-auto scrollbar-hide">
        {([['inbox', 'All tickets', Inbox], ['respond', 'Respond & resolve', Reply]] as [Tab, string, LucideIcon][]).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 sm:gap-1.5 px-4 sm:px-3.5 py-2.5 sm:py-1.5 rounded-xl sm:rounded-lg text-sm font-semibold transition-all whitespace-nowrap min-h-[40px] sm:min-h-0 border sm:border-transparent ${tab === id ? 'bg-page text-primary shadow-sm border-default' : 'text-muted hover:text-secondary'}`}>
            <Icon size={15} className="w-4 h-4 sm:w-[15px] sm:h-[15px]" /> {label}
          </button>
        ))}
      </div>

      {/* ── ALL TICKETS ─────────────────────────────────────────────── */}
      {tab === 'inbox' && (
        <>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="flex-1 min-w-[200px]"><SearchInput value={query} onChange={setQuery} placeholder="Search tickets, requesters…" /></div>
            <SelectFilter icon={ShieldQuestion} value={typeF} onChange={setTypeF}
              options={[{ v: 'all', label: 'All types' }, ...SUPPORT_TYPES.map(t => ({ v: t, label: t }))]} />
            <SelectFilter icon={Calendar} value={electionF} onChange={setElectionF}
              options={[{ v: 'all', label: 'All elections' }, { v: '', label: 'General (no election)' }, ...elections.map(e => ({ v: e.id, label: e.name }))]} />
            <SelectFilter icon={UsersRound} value={groupF} onChange={setGroupF}
              options={[{ v: 'all', label: 'All groups' }, ...SUPPORT_USER_GROUPS.map(g => ({ v: g, label: g }))]} />
            <SelectFilter icon={Filter} value={statusF} onChange={setStatusF}
              options={[{ v: 'all', label: 'All statuses' }, ...STATUS_ORDER.map(s => ({ v: s, label: TICKET_STATUS_META[s].label }))]} />
          </div>

          <SectionCard noPad title="All tickets & enquiries" subtitle={`${filtered.length} of ${tickets.length} across every type, group & election`}>
            {filtered.length === 0 ? (
              <div className="p-5"><EmptyState icon={Inbox} title="No tickets match" sub="Try clearing a filter or search term." /></div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-4">
                {filtered.map(t => (
                  <TicketCard key={t.id} t={t} electionName={electionName} onOpen={() => openInRespond(t)} />
                ))}
              </div>
            )}
          </SectionCard>
        </>
      )}

      {/* ── RESPOND & RESOLVE ───────────────────────────────────────── */}
      {tab === 'respond' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* ticket list */}
          <div className="lg:col-span-2">
            <SectionCard noPad title="Inbox" subtitle="Unresolved tickets first">
              <ul className="divide-y divide-dim max-h-[640px] overflow-y-auto">
                {respondList.map(t => {
                  const Icon = TYPE_ICON[t.type];
                  const on = t.id === selectedId;
                  return (
                    <li key={t.id}>
                      <button onClick={() => setSelectedId(t.id)}
                        className={`flex items-start gap-3 w-full px-4 py-3 text-left transition-colors ${on ? 'bg-accent/8' : 'hover:bg-dim'}`}>
                        <div className="w-9 h-9 rounded-xl bg-dim flex items-center justify-center shrink-0 mt-0.5"><Icon size={15} className="text-muted" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary leading-tight truncate">{t.subject}</p>
                          <p className="text-[11px] text-muted mt-0.5 truncate">{t.requester} · {t.group}</p>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <Pill cls={TICKET_STATUS_META[t.status].cls}>{TICKET_STATUS_META[t.status].label}</Pill>
                            <Pill cls={SUPPORT_TYPE_META[t.type].cls}>{t.type}</Pill>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>
          </div>

          {/* conversation + reply */}
          <div className="lg:col-span-3">
            {selected ? (
              <ConversationPanel t={selected} electionName={electionName} onReply={handleReply} onStatus={s => handleStatus(selected, s)} />
            ) : (
              <SectionCard><EmptyState icon={MessageSquare} title="Select a ticket" sub="Choose a ticket on the left to read the conversation and reply." /></SectionCard>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── ticket card (inbox grid) ──────────────────────────────────────────── */
function TicketCard({ t, electionName, onOpen }: { t: TicketItem; electionName: (id: string) => string; onOpen: () => void }) {
  const Icon = TYPE_ICON[t.type];
  return (
    <div className="rounded-2xl border border-default bg-page/40 p-4 flex flex-col">
      <div className="flex items-start gap-3">
        <Avatar name={t.requester} size={40} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-primary leading-snug truncate">{t.subject}</p>
          <p className="text-[11px] text-muted mt-0.5 truncate">{t.requester} · {t.group}</p>
        </div>
        <Pill cls={TICKET_PRIORITY_META[t.priority].cls}>{TICKET_PRIORITY_META[t.priority].label}</Pill>
      </div>

      <p className="text-sm text-secondary leading-snug mt-3 line-clamp-2">{t.body}</p>

      <div className="flex flex-wrap items-center gap-1.5 mt-3">
        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold rounded-full px-2 py-0.5 ${SUPPORT_TYPE_META[t.type].cls}`}>
          <Icon size={11} /> {t.type}
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-secondary bg-dim rounded-full px-2 py-0.5">
          <Calendar size={10} className="text-muted" /> {electionName(t.election)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-dim">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <Pill cls={TICKET_STATUS_META[t.status].cls}>{TICKET_STATUS_META[t.status].label}</Pill>
          <span className="inline-flex items-center gap-1 text-[11px] text-muted whitespace-nowrap"><MessageSquare size={12} /> {t.replies.length}</span>
          <span className="text-[11px] text-muted whitespace-nowrap">{t.updated}</span>
        </div>
        <button onClick={onOpen} className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline whitespace-nowrap">
          <Reply size={13} /> Review &amp; reply <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}

/* ─── conversation panel (respond workspace) ────────────────────────────── */
function ConversationPanel({
  t, electionName, onReply, onStatus,
}: {
  t: TicketItem; electionName: (id: string) => string;
  onReply: (body: string, status?: TicketStatus) => void;
  onStatus: (s: TicketStatus) => void;
}) {
  const [draft, setDraft] = useState('');
  const Icon = TYPE_ICON[t.type];
  const valid = draft.trim().length > 0;

  function send(status?: TicketStatus) {
    if (!valid) return;
    onReply(draft.trim(), status);
    setDraft('');
  }

  return (
    <SectionCard noPad>
      {/* header */}
      <div className="px-5 py-4 border-b border-dim">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-dim flex items-center justify-center shrink-0"><Icon size={19} className="text-muted" /></div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-primary leading-snug">{t.subject}</h3>
            <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
              <Pill cls={SUPPORT_TYPE_META[t.type].cls}>{t.type}</Pill>
              <Pill cls={TICKET_PRIORITY_META[t.priority].cls}>{TICKET_PRIORITY_META[t.priority].label}</Pill>
              <Pill cls={TICKET_STATUS_META[t.status].cls}>{TICKET_STATUS_META[t.status].label}</Pill>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-muted mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1"><UsersRound size={12} /> {t.requester} · {t.group}</span>
          <span className="inline-flex items-center gap-1"><Calendar size={12} /> {electionName(t.election)}</span>
          <span className="inline-flex items-center gap-1"><Eye size={12} /> {t.id}</span>
        </p>
      </div>

      {/* thread */}
      <div className="px-5 py-4 space-y-3 max-h-[360px] overflow-y-auto bg-dim/30">
        <Bubble author={t.requester} role="user" body={t.body} when={t.created} />
        {t.replies.map(r => <Bubble key={r.id} author={r.author} role={r.role} body={r.body} when={r.when} />)}
      </div>

      {/* status actions */}
      <div className="px-5 pt-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Update status</p>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_ORDER.map(s => (
            <button key={s} onClick={() => onStatus(s)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border transition-all inline-flex items-center gap-1.5
                ${t.status === s ? 'border-accent bg-accent/10 text-accent' : 'border-default text-secondary hover:bg-dim'}`}>
              {t.status === s && <CheckCircle2 size={13} />}{TICKET_STATUS_META[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* reply box */}
      <div className="px-5 py-4">
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Reply to {t.requester}</p>
        <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={3}
          placeholder="Write your response to the user…" className="input-field text-sm resize-none w-full" />
        <div className="flex flex-wrap items-center justify-end gap-2 mt-3">
          <button onClick={() => send('reviewing')} disabled={!valid} className="btn-secondary !py-2 text-sm disabled:opacity-40">
            <Clock size={15} /> Reply &amp; mark under review
          </button>
          <button onClick={() => send('resolved')} disabled={!valid} className="btn-secondary !py-2 text-sm disabled:opacity-40">
            <CheckCircle2 size={15} /> Reply &amp; resolve
          </button>
          <button onClick={() => send()} disabled={!valid} className="btn-primary !py-2 text-sm disabled:opacity-40">
            <Send size={15} /> Send reply
          </button>
        </div>
      </div>
    </SectionCard>
  );
}

function Bubble({ author, role, body, when }: { author: string; role: 'admin' | 'user'; body: string; when: string }) {
  const isAdmin = role === 'admin';
  return (
    <div className={`flex gap-2.5 ${isAdmin ? 'flex-row-reverse' : ''}`}>
      <Avatar name={author} size={32} />
      <div className={`max-w-[78%] ${isAdmin ? 'items-end' : ''} flex flex-col`}>
        <div className={`rounded-2xl px-3.5 py-2.5 text-sm leading-snug ${isAdmin ? 'bg-accent text-white rounded-tr-sm' : 'bg-page border border-default text-secondary rounded-tl-sm'}`}>
          {body}
        </div>
        <span className={`text-[10px] text-muted mt-1 ${isAdmin ? 'text-right' : ''}`}>{isAdmin ? `${author} (Support)` : author} · {when}</span>
      </div>
    </div>
  );
}

/* ─── filter select (mirrors sibling views) ─────────────────────────────── */
function SelectFilter({
  icon: Icon, value, onChange, options,
}: { icon: LucideIcon; value: string; onChange: (v: string) => void; options: { v: string; label: string }[] }) {
  return (
    <div className="relative">
      <Icon size={14} className="text-muted pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none h-9 pl-8 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer max-w-[200px] truncate">
        {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
    </div>
  );
}
