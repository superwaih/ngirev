'use client';

import { useMemo, useState } from 'react';
import {
  HeartHandshake, CreditCard, RefreshCcw, Clock, CheckCircle2, Inbox, Filter,
  KeyRound, ShieldCheck, Vote, X, Users, Eye, Ban, Undo2, type LucideIcon,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, StatGrid, EmptyState, SearchInput, DemoNote, Avatar, Modal, type Stat,
} from '@/components/super-admin/ui';
import { GatewayManager, SelectFilter, ThCell, TdCell, methodIcon } from '@/components/super-admin/gateways';
import { useSuperAdmin, CURRENT_ADMIN } from '@/context/SuperAdminContext';
import { naira, type AdoptionItem, type AdoptionStatus } from '@/data/superAdminMock';

/* ─── meta ──────────────────────────────────────────────────────────────── */
const STATUS_META: Record<AdoptionStatus, { label: string; cls: string }> = {
  active:             { label: 'Active',           cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  'refund-requested': { label: 'Refund requested', cls: 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/25' },
  'refund-approved':  { label: 'Refund approved',  cls: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25' },
  refunded:           { label: 'Refunded',         cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  'refund-declined':  { label: 'Refund declined',  cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

type Tab = 'adoptions' | 'requests' | 'processed' | 'rejected' | 'gateways';

function todayLabel() {
  return new Date().toLocaleString('en-US', { month: 'short', day: 'numeric' });
}

/* ─── view ──────────────────────────────────────────────────────────────── */
export default function FinanceAdoptionView() {
  const { adoptions, gateways, updateAdoption, log } = useSuperAdmin();

  const [tab, setTab] = useState<Tab>('adoptions');
  const [query, setQuery] = useState('');
  const [methodF, setMethodF] = useState('all');
  const [electionF, setElectionF] = useState('all');
  const [reviewing, setReviewing] = useState<AdoptionItem | null>(null);

  const methods = useMemo(() => Array.from(new Set(adoptions.map(a => a.method))).sort(), [adoptions]);
  const electionTypes = useMemo(() => Array.from(new Set(adoptions.map(a => a.electionType))).sort(), [adoptions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return adoptions.filter(a => {
      if (q && !(a.subscriber.toLowerCase().includes(q) || a.reporter.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || a.id.toLowerCase().includes(q))) return false;
      if (methodF !== 'all' && a.method !== methodF) return false;
      if (electionF !== 'all' && a.electionType !== electionF) return false;
      return true;
    });
  }, [adoptions, query, methodF, electionF]);

  const refundRequests = useMemo(() => adoptions.filter(a => a.status === 'refund-requested'), [adoptions]);
  const refundProcessed = useMemo(
    () => adoptions.filter(a => a.status === 'refund-approved' || a.status === 'refunded'),
    [adoptions],
  );
  const refundDeclined = useMemo(() => adoptions.filter(a => a.status === 'refund-declined'), [adoptions]);

  const totalActive = adoptions.filter(a => a.status === 'active').reduce((s, a) => s + a.amount, 0);

  const stats: Stat[] = [
    { icon: HeartHandshake, label: 'Active adoptions value', value: naira(totalActive), color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Users, label: 'Total adoptions', value: adoptions.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: RefreshCcw, label: 'Refund requests', value: refundRequests.length, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { icon: ShieldCheck, label: 'Active gateways', value: gateways.filter(g => g.status === 'active').length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
  ];

  /* ── refund lifecycle actions ── */
  function requestRefund(a: AdoptionItem) {
    updateAdoption(a.id, { status: 'refund-requested' });
    log('adoption:refund', `Admin opened refund on ${a.id} · ${a.subscriber} → ${a.reporter}`);
  }
  function approveRefund(a: AdoptionItem) {
    updateAdoption(a.id, { status: 'refund-approved', approvedBy: CURRENT_ADMIN.name });
    log('adoption:refund', `Approved adoption refund ${a.id} · ${naira(a.amount)} → ${a.subscriber}`, true);
  }
  function declineRefund(a: AdoptionItem) {
    updateAdoption(a.id, { status: 'refund-declined', declinedBy: CURRENT_ADMIN.name, declinedDate: todayLabel() });
    log('adoption:refund', `Declined adoption refund ${a.id} · ${a.subscriber} (request rejected)`);
  }
  function reopenRefund(a: AdoptionItem) {
    updateAdoption(a.id, { status: 'refund-requested', declinedBy: undefined, declinedReason: undefined, declinedDate: undefined });
    log('adoption:refund', `Reopened declined refund ${a.id} · ${a.subscriber} for re-review`);
  }
  function completeRefund(a: AdoptionItem) {
    updateAdoption(a.id, { status: 'refunded', processedDate: todayLabel() });
    log('adoption:refund', `Adoption refund completed ${a.id} · ${naira(a.amount)} returned to ${a.subscriber}`, true);
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1180px] mx-auto pb-safe">
      <PageHeader icon={HeartHandshake} title="Finance · Adoption Management"
        subtitle="Track every reporter adoption payment, process refunds & manage payment gateways" />

      <DemoNote>
        Simulated adoption desk. See every payment subscribers &amp; users make to adopt an eyewitness reporter across
        all payment methods, filter by payment method &amp; election type, and process refunds back to a user&apos;s
        account when needed. Review &amp; approve refund requests, track approved &amp; completed refunds, and add, edit
        or remove local &amp; international payment gateways (Paystack, Flutterwave, Stripe, PayPal, Google&nbsp;Pay,
        Apple&nbsp;Pay, Crypto &amp; more) including their API keys. Changes persist locally on this device.
      </DemoNote>

      <StatGrid stats={stats} />

      {/* tabs */}
      <div className="flex flex-nowrap overflow-x-auto scrollbar-hide gap-1 my-4 sm:my-5 p-1.5 sm:p-1 rounded-xl bg-dim/60 border border-default">
        {([
          ['adoptions', 'All adoptions', HeartHandshake],
          ['requests', `Refund requests${refundRequests.length ? ` (${refundRequests.length})` : ''}`, RefreshCcw],
          ['processed', 'Approved & completed', CheckCircle2],
          ['rejected', `Rejected requests${refundDeclined.length ? ` (${refundDeclined.length})` : ''}`, Ban],
          ['gateways', 'Payment gateways', CreditCard],
        ] as [Tab, string, LucideIcon][]).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 sm:gap-1.5 px-4 sm:px-3.5 py-2.5 sm:py-1.5 rounded-xl sm:rounded-lg text-sm font-semibold transition-all whitespace-nowrap min-h-[40px] sm:min-h-0 border sm:border-transparent ${tab === id ? 'bg-page text-primary shadow-sm border-default' : 'text-muted hover:text-secondary'}`}>
            <Icon size={15} className="w-4 h-4 sm:w-[15px] sm:h-[15px]" /> {label}
          </button>
        ))}
      </div>

      {/* ── ALL ADOPTIONS ───────────────────────────────────────────── */}
      {tab === 'adoptions' && (
        <>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="flex-1 min-w-[200px]"><SearchInput value={query} onChange={setQuery} placeholder="Search subscriber, reporter, email…" /></div>
            <SelectFilter icon={CreditCard} value={methodF} onChange={setMethodF}
              options={[{ v: 'all', label: 'All payment methods' }, ...methods.map(m => ({ v: m, label: m }))]} />
            <SelectFilter icon={Vote} value={electionF} onChange={setElectionF}
              options={[{ v: 'all', label: 'All election types' }, ...electionTypes.map(e => ({ v: e, label: e }))]} />
          </div>

          <SectionCard noPad title="All reporter adoptions"
            subtitle={`${filtered.length} of ${adoptions.length} adoption payments across every channel`}>
            {filtered.length === 0 ? (
              <div className="p-5"><EmptyState icon={Inbox} title="No adoptions match" sub="Try clearing a filter or search term." /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-default text-left">
                      <ThCell>Subscriber</ThCell><ThCell className="hidden md:table-cell">Reporter adopted</ThCell>
                      <ThCell className="hidden lg:table-cell">Election</ThCell><ThCell>Amount</ThCell>
                      <ThCell className="hidden sm:table-cell">Method</ThCell><ThCell>Status</ThCell>
                      <ThCell className="text-right">Action</ThCell>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dim">
                    {filtered.map(a => {
                      const Icon = methodIcon(a.method);
                      return (
                        <tr key={a.id} className="hover:bg-dim/40">
                          <TdCell>
                            <div className="flex items-center gap-2.5">
                              <Avatar name={a.subscriber} size={34} />
                              <div className="min-w-0">
                                <p className="font-semibold text-primary leading-tight truncate">{a.subscriber}</p>
                                <p className="text-[11px] text-muted truncate">{a.subscriberType} · {a.id}</p>
                              </div>
                            </div>
                          </TdCell>
                          <TdCell className="hidden md:table-cell">
                            <p className="text-xs font-semibold text-secondary leading-tight">{a.reporter}</p>
                            <p className="text-[11px] text-muted">{a.reporterLocation}</p>
                          </TdCell>
                          <TdCell className="hidden lg:table-cell"><span className="inline-flex items-center gap-1 text-xs text-secondary whitespace-nowrap"><Vote size={13} className="text-muted" />{a.electionType}</span></TdCell>
                          <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(a.amount)}</TdCell>
                          <TdCell className="hidden sm:table-cell"><span className="inline-flex items-center gap-1.5 text-xs text-secondary whitespace-nowrap"><Icon size={14} className="text-muted" />{a.method}</span></TdCell>
                          <TdCell><Pill cls={STATUS_META[a.status].cls}>{STATUS_META[a.status].label}</Pill></TdCell>
                          <TdCell className="text-right">
                            {a.status === 'active'
                              ? <button onClick={() => requestRefund(a)} className="btn-secondary !py-1.5 !px-2.5 text-xs whitespace-nowrap"><RefreshCcw size={13} /> Refund</button>
                              : a.status === 'refund-requested'
                                ? <button onClick={() => setReviewing(a)} className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 text-orange-600 dark:text-orange-400 font-semibold px-2.5 py-1.5 text-xs whitespace-nowrap hover:bg-orange-500/20 transition-colors"><Eye size={13} /> View &amp; review</button>
                                : a.status === 'refund-declined'
                                  ? <button onClick={() => setTab('rejected')} className="inline-flex items-center gap-1 text-xs font-semibold text-red-500 hover:underline whitespace-nowrap"><Ban size={13} /> Declined</button>
                                  : <span className="text-xs text-muted">—</span>}
                          </TdCell>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </>
      )}

      {/* ── REFUND REQUESTS ─────────────────────────────────────────── */}
      {tab === 'requests' && (
        <SectionCard noPad title="Refund requests" subtitle="Review each request and approve it for refund, or decline">
          {refundRequests.length === 0 ? (
            <div className="p-5"><EmptyState icon={RefreshCcw} title="No pending refund requests" sub="When a user asks for an adoption refund it appears here for review." /></div>
          ) : (
            <div className="divide-y divide-dim">
              {refundRequests.map(a => (
                <div key={a.id} className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3">
                      <Avatar name={a.subscriber} size={40} />
                      <div className="min-w-0">
                        <p className="font-bold text-primary leading-tight">{a.subscriber} <span className="font-normal text-muted text-xs">· {a.subscriberType}</span></p>
                        <p className="text-[11px] text-muted truncate">{a.email} · {a.id}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-3 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-default bg-page/50 px-2 py-1"><Users size={12} /> Adopted: <strong className="text-secondary">{a.reporter}</strong></span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-default bg-page/50 px-2 py-1"><Vote size={12} /> {a.electionType}</span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-default bg-page/50 px-2 py-1"><CreditCard size={12} /> {a.method}</span>
                    </div>
                    <p className="text-sm text-secondary leading-snug mt-3 rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted block mb-1">Reason from {a.refundRequestedBy ?? a.subscriber}</span>
                      {a.refundReason ?? 'No reason provided.'}
                    </p>
                  </div>
                  <div className="sm:w-56 shrink-0 flex sm:flex-col items-stretch justify-start gap-2">
                    <div className="rounded-xl border border-default bg-dim/40 px-3.5 py-2.5 text-center sm:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Refund amount</p>
                      <p className="font-data font-bold text-lg text-primary leading-tight">{naira(a.amount)}</p>
                      <p className="text-[11px] text-muted mt-0.5 truncate">to {a.account}</p>
                    </div>
                    <button onClick={() => approveRefund(a)} className="btn-primary !py-2 text-sm w-full"><KeyRound size={15} /> Approve refund</button>
                    <button onClick={() => declineRefund(a)} className="btn-secondary !py-2 text-sm w-full"><X size={15} /> Decline</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* ── APPROVED & COMPLETED ────────────────────────────────────── */}
      {tab === 'processed' && (
        <SectionCard noPad title="Approved & completed refunds"
          subtitle="Approved refunds awaiting payout, plus refunds already returned to users">
          {refundProcessed.length === 0 ? (
            <div className="p-5"><EmptyState icon={CheckCircle2} title="No approved or completed refunds yet" sub="Refunds you approve will appear here until they are marked complete." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-default text-left">
                    <ThCell>Subscriber</ThCell><ThCell className="hidden md:table-cell">Reporter</ThCell>
                    <ThCell>Amount</ThCell><ThCell className="hidden sm:table-cell">Method</ThCell>
                    <ThCell>Status</ThCell><ThCell className="hidden md:table-cell">Processed</ThCell>
                    <ThCell className="text-right">Action</ThCell>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dim">
                  {refundProcessed.map(a => (
                    <tr key={a.id} className="hover:bg-dim/40">
                      <TdCell>
                        <p className="font-semibold text-primary leading-tight">{a.subscriber}</p>
                        <p className="text-[11px] text-muted truncate">{a.id} · → {a.account}</p>
                      </TdCell>
                      <TdCell className="hidden md:table-cell text-xs text-secondary">{a.reporter}</TdCell>
                      <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(a.amount)}</TdCell>
                      <TdCell className="hidden sm:table-cell text-xs">{a.method}</TdCell>
                      <TdCell><Pill cls={STATUS_META[a.status].cls}>{STATUS_META[a.status].label}</Pill></TdCell>
                      <TdCell className="hidden md:table-cell text-xs whitespace-nowrap">{a.processedDate ?? '—'}</TdCell>
                      <TdCell className="text-right">
                        {a.status === 'refund-approved'
                          ? <button onClick={() => completeRefund(a)} className="btn-primary !py-1.5 !px-2.5 text-xs whitespace-nowrap"><CheckCircle2 size={13} /> Mark complete</button>
                          : <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-500 whitespace-nowrap"><CheckCircle2 size={13} /> Returned</span>}
                      </TdCell>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {/* ── REJECTED REQUESTS ───────────────────────────────────────── */}
      {tab === 'rejected' && (
        <SectionCard noPad title="Rejected refund requests"
          subtitle="Every refund request that was reviewed and declined — the adoption payment was kept">
          {refundDeclined.length === 0 ? (
            <div className="p-5"><EmptyState icon={Ban} title="No rejected refund requests" sub="When you decline a refund request it is recorded here for the audit trail." /></div>
          ) : (
            <div className="divide-y divide-dim">
              {refundDeclined.map(a => (
                <div key={a.id} className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3">
                      <Avatar name={a.subscriber} size={40} />
                      <div className="min-w-0">
                        <p className="font-bold text-primary leading-tight">{a.subscriber} <span className="font-normal text-muted text-xs">· {a.subscriberType}</span></p>
                        <p className="text-[11px] text-muted truncate">{a.email} · {a.id}</p>
                      </div>
                      <span className="ml-auto shrink-0"><Pill cls={STATUS_META[a.status].cls}>{STATUS_META[a.status].label}</Pill></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-3 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1 rounded-lg border border-default bg-page/50 px-2 py-1"><Users size={12} /> Adopted: <strong className="text-secondary">{a.reporter}</strong></span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-default bg-page/50 px-2 py-1"><Vote size={12} /> {a.electionType}</span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-default bg-page/50 px-2 py-1"><CreditCard size={12} /> {a.method}</span>
                    </div>
                    <p className="text-sm text-secondary leading-snug mt-3 rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted block mb-1">Reason from {a.refundRequestedBy ?? a.subscriber}</span>
                      {a.refundReason ?? 'No reason provided.'}
                    </p>
                    {a.declinedReason && (
                      <p className="text-sm text-secondary leading-snug mt-2 rounded-xl border border-red-500/25 bg-red-500/5 px-3.5 py-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-red-500 block mb-1">Why it was declined</span>
                        {a.declinedReason}
                      </p>
                    )}
                  </div>
                  <div className="sm:w-56 shrink-0 flex sm:flex-col items-stretch justify-start gap-2">
                    <div className="rounded-xl border border-default bg-dim/40 px-3.5 py-2.5 text-center sm:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Requested amount</p>
                      <p className="font-data font-bold text-lg text-primary leading-tight">{naira(a.amount)}</p>
                      <p className="text-[11px] text-muted mt-0.5 truncate">{a.declinedBy ? `by ${a.declinedBy}` : ''}{a.declinedDate ? ` · ${a.declinedDate}` : ''}</p>
                    </div>
                    <button onClick={() => reopenRefund(a)} className="btn-secondary !py-2 text-sm w-full"><Undo2 size={15} /> Reopen request</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* ── PAYMENT GATEWAYS ────────────────────────────────────────── */}
      {tab === 'gateways' && (
        <GatewayManager subtitle="Set up & manage the local and international gateways that collect adoption payments, plus their API keys" />
      )}

      {/* ── REVIEW REFUND REQUEST (inline, before processing) ───────── */}
      {reviewing && (
        <Modal open onClose={() => setReviewing(null)} wide
          title="Review refund request"
          footer={
            <>
              <button onClick={() => { declineRefund(reviewing); setReviewing(null); }} className="btn-secondary !py-2 text-sm"><X size={15} /> Decline</button>
              <button onClick={() => { approveRefund(reviewing); setReviewing(null); }} className="btn-primary !py-2 text-sm"><KeyRound size={15} /> Approve refund</button>
            </>
          }>
          <div className="flex items-start gap-3 mb-4">
            <Avatar name={reviewing.subscriber} size={44} />
            <div className="min-w-0">
              <p className="font-bold text-primary leading-tight">{reviewing.subscriber} <span className="font-normal text-muted text-xs">· {reviewing.subscriberType}</span></p>
              <p className="text-[11px] text-muted truncate">{reviewing.email} · {reviewing.id}</p>
            </div>
            <span className="ml-auto shrink-0"><Pill cls={STATUS_META[reviewing.status].cls}>{STATUS_META[reviewing.status].label}</Pill></span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <div className="rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-0.5">Reporter adopted</p>
              <p className="text-sm font-semibold text-primary leading-tight">{reviewing.reporter}</p>
              <p className="text-[11px] text-muted">{reviewing.reporterLocation}</p>
            </div>
            <div className="rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-0.5">Election type</p>
              <p className="inline-flex items-center gap-1 text-sm font-semibold text-primary leading-tight"><Vote size={14} className="text-muted" />{reviewing.electionType}</p>
            </div>
            <div className="rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-0.5">Payment method</p>
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary leading-tight">{(() => { const I = methodIcon(reviewing.method); return <I size={14} className="text-muted" />; })()}{reviewing.method}</p>
            </div>
            <div className="rounded-xl border border-default bg-dim/40 px-3.5 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-0.5">Refund amount</p>
              <p className="font-data font-bold text-lg text-primary leading-tight">{naira(reviewing.amount)}</p>
              <p className="text-[11px] text-muted truncate">to {reviewing.account}</p>
            </div>
          </div>

          <div className="rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">Reason from {reviewing.refundRequestedBy ?? reviewing.subscriber}</p>
            <p className="text-sm text-secondary leading-snug">{reviewing.refundReason ?? 'No reason provided.'}</p>
          </div>

          <p className="text-[11px] text-muted leading-snug mt-3">
            Review the details above before processing. Approving moves this request to <strong className="text-secondary">Approved &amp; completed</strong> for payout; declining keeps the adoption active. This is written to the audit log.
          </p>
        </Modal>
      )}
    </div>
  );
}
