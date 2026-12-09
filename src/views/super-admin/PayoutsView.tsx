'use client';

import { useMemo, useState } from 'react';
import {
  Wallet, Send, Clock, CheckCircle2, KeyRound, Filter, CreditCard, Inbox, X,
  ShieldCheck, MapPin, Mail, Coins, Eye, Layers, type LucideIcon,
} from 'lucide-react';
import {
  PageHeader, SectionCard, Pill, StatGrid, EmptyState, SearchInput, DemoNote, Modal, Avatar, type Stat,
} from '@/components/super-admin/ui';
import { GatewayManager, SelectFilter, ThCell, TdCell, PlainSelect, Field, methodIcon } from '@/components/super-admin/gateways';
import { useSuperAdmin, CURRENT_ADMIN } from '@/context/SuperAdminContext';
import { naira, type PayoutItem, type PayoutStatus } from '@/data/superAdminMock';

/* ─── meta ──────────────────────────────────────────────────────────────── */
const STATUS_META: Record<PayoutStatus, { label: string; cls: string }> = {
  requested: { label: 'Awaiting review', cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  approved:  { label: 'Approved',        cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
  disbursed: { label: 'Disbursed',       cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  rejected:  { label: 'Rejected',        cls: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25' },
};

type Tab = 'requests' | 'history' | 'gateways';

function todayLabel() {
  return new Date().toLocaleString('en-US', { month: 'short', day: 'numeric' });
}

/* ─── view ──────────────────────────────────────────────────────────────── */
export default function PayoutsView() {
  const { payouts, gateways, updatePayout, bulkUpdatePayouts, log } = useSuperAdmin();

  const [tab, setTab] = useState<Tab>('requests');
  const [query, setQuery] = useState('');
  const [methodF, setMethodF] = useState('all');
  const [statusF, setStatusF] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);

  // modals
  const [detail, setDetail] = useState<PayoutItem | null>(null);
  const [reject, setReject] = useState<PayoutItem | null>(null);
  const [disburse, setDisburse] = useState<{ ids: string[]; from: PayoutItem | null } | null>(null);

  const activeMethods = useMemo(() => gateways.filter(g => g.status === 'active').map(g => g.name), [gateways]);
  const allMethods = useMemo(() => Array.from(new Set(payouts.map(p => p.method))).sort(), [payouts]);

  const matches = (p: PayoutItem) => {
    const q = query.trim().toLowerCase();
    if (q && !(p.recipient.toLowerCase().includes(q) || p.email.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.recipientType.toLowerCase().includes(q))) return false;
    if (methodF !== 'all' && p.method !== methodF) return false;
    return true;
  };

  const requestQueue = useMemo(
    () => payouts.filter(p => (p.status === 'requested' || p.status === 'approved') && matches(p)),
    [payouts, query, methodF],
  );
  const history = useMemo(
    () => payouts.filter(p => (p.status === 'approved' || p.status === 'disbursed' || p.status === 'rejected') && matches(p) && (statusF === 'all' || p.status === statusF)),
    [payouts, query, methodF, statusF],
  );

  const dueTotal = payouts.filter(p => p.status === 'requested' || p.status === 'approved').reduce((s, p) => s + p.amount, 0);
  const disbursedTotal = payouts.filter(p => p.status === 'disbursed').reduce((s, p) => s + p.amount, 0);
  const awaiting = payouts.filter(p => p.status === 'requested').length;
  const ready = payouts.filter(p => p.status === 'approved').length;

  const stats: Stat[] = [
    { icon: Wallet, label: 'Total due', value: naira(dueTotal), color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Clock, label: 'Awaiting review', value: awaiting, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: Send, label: 'Ready to disburse', value: ready, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: CheckCircle2, label: 'Disbursed', value: naira(disbursedTotal), color: 'text-green-500', bg: 'bg-green-500/10' },
  ];

  // selectable = approved rows in the current request queue
  const selectableIds = useMemo(() => requestQueue.filter(p => p.status === 'approved').map(p => p.id), [requestQueue]);
  const sel = selected.filter(id => selectableIds.includes(id));
  const allSelected = selectableIds.length > 0 && sel.length === selectableIds.length;
  const selTotal = payouts.filter(p => sel.includes(p.id)).reduce((s, p) => s + p.amount, 0);

  function toggleOne(id: string) {
    setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  }
  function toggleAll() {
    setSelected(allSelected ? [] : selectableIds);
  }

  /* ── lifecycle actions ── */
  function approve(p: PayoutItem) {
    updatePayout(p.id, { status: 'approved', approvedBy: CURRENT_ADMIN.name });
    log('payout:approve', `Approved payout ${p.id} · ${naira(p.amount)} → ${p.recipient}`, true);
    setDetail(null);
  }
  function doReject(p: PayoutItem, reason: string) {
    updatePayout(p.id, { status: 'rejected', note: reason || p.note, processedDate: todayLabel() });
    log('payout:reject', `Rejected payout ${p.id} · ${p.recipient}`);
    setReject(null);
    setDetail(null);
  }
  function doDisburse(ids: string[], method: string) {
    const payable = payouts.filter(p => ids.includes(p.id) && p.status === 'approved').map(p => p.id);
    if (payable.length === 0) { setDisburse(null); setDetail(null); return; }
    bulkUpdatePayouts(payable, { status: 'disbursed', method, processedDate: todayLabel(), approvedBy: CURRENT_ADMIN.name });
    const total = payouts.filter(p => payable.includes(p.id)).reduce((s, p) => s + p.amount, 0);
    log('payout:disburse', `Disbursed ${payable.length} payout${payable.length > 1 ? 's' : ''} · ${naira(total)} via ${method}`, true);
    setDisburse(null);
    setDetail(null);
    setSelected(s => s.filter(id => !payable.includes(id)));
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1180px] mx-auto">
      <PageHeader icon={Wallet} title="Finance · Payout Management"
        subtitle="Review payout requests, disburse single or bulk payments & manage payout gateways" />

      <DemoNote>
        Simulated payout desk. See every payout request due for disbursement from reporters, agents &amp; coordinators,
        review and approve each one, disburse a single payment or run a bulk disbursement via any payment method, and
        track a full history of approved, rejected &amp; processed payouts. Manage the local &amp; international payment
        gateways (Paystack, Flutterwave, Stripe, PayPal, Crypto &amp; more) and their API keys. Changes persist locally.
      </DemoNote>

      <StatGrid stats={stats} cols={4} />

      {/* tabs */}
      <div className="flex flex-wrap gap-1 my-5 p-1 rounded-xl bg-dim/60 border border-default w-fit">
        {([
          ['requests', `Payout requests${awaiting + ready ? ` (${awaiting + ready})` : ''}`, Send],
          ['history', 'Payout history', Layers],
          ['gateways', 'Payment gateways', CreditCard],
        ] as [Tab, string, LucideIcon][]).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${tab === id ? 'bg-page text-primary shadow-sm' : 'text-muted hover:text-secondary'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ── PAYOUT REQUESTS ─────────────────────────────────────────── */}
      {tab === 'requests' && (
        <>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="flex-1 min-w-[200px]"><SearchInput value={query} onChange={setQuery} placeholder="Search recipient, email, type…" /></div>
            <SelectFilter icon={CreditCard} value={methodF} onChange={setMethodF}
              options={[{ v: 'all', label: 'All payment methods' }, ...allMethods.map(m => ({ v: m, label: m }))]} />
          </div>

          {/* bulk action bar */}
          {sel.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 mb-3 rounded-xl border border-accent/30 bg-accent/8 px-4 py-2.5">
              <span className="text-sm font-semibold text-primary">{sel.length} selected · <span className="font-data">{naira(selTotal)}</span></span>
              <div className="flex items-center gap-2 ml-auto">
                <button onClick={() => setDisburse({ ids: sel, from: null })} className="btn-primary !py-1.5 !px-3 text-xs"><Send size={13} /> Disburse selected</button>
                <button onClick={() => setSelected([])} className="btn-secondary !py-1.5 !px-3 text-xs">Clear</button>
              </div>
            </div>
          )}

          <SectionCard noPad title="Requests due for disbursement"
            subtitle={`${requestQueue.length} pending · approved rows can be paid singly or in bulk`}>
            {requestQueue.length === 0 ? (
              <div className="p-5"><EmptyState icon={Inbox} title="No payout requests" sub="Approved & pending requests appear here. Try clearing a filter." /></div>
            ) : (
              <>
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-default text-left">
                        <ThCell className="w-10">
                          <input type="checkbox" checked={allSelected} onChange={toggleAll} disabled={selectableIds.length === 0}
                            className="w-4 h-4 rounded accent-[var(--accent)] cursor-pointer disabled:opacity-30" aria-label="Select all approved" />
                        </ThCell>
                        <ThCell>Recipient</ThCell><ThCell className="hidden md:table-cell">Type</ThCell>
                        <ThCell>Amount</ThCell><ThCell className="hidden sm:table-cell">Method</ThCell>
                        <ThCell>Status</ThCell><ThCell className="text-right">Action</ThCell>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dim">
                      {requestQueue.map(p => {
                        const Icon = methodIcon(p.method);
                        const checkable = p.status === 'approved';
                        return (
                          <tr key={p.id} className={`hover:bg-dim/40 ${sel.includes(p.id) ? 'bg-accent/5' : ''}`}>
                            <TdCell>
                              <input type="checkbox" checked={sel.includes(p.id)} onChange={() => toggleOne(p.id)} disabled={!checkable}
                                className="w-4 h-4 rounded accent-[var(--accent)] cursor-pointer disabled:opacity-25" aria-label={`Select ${p.recipient}`} />
                            </TdCell>
                            <TdCell>
                              <div className="flex items-center gap-2.5">
                                <Avatar name={p.recipient} size={34} />
                                <div className="min-w-0">
                                  <p className="font-semibold text-primary leading-tight truncate">{p.recipient}</p>
                                  <p className="text-[11px] text-muted truncate">{p.id} · {p.location}</p>
                                </div>
                              </div>
                            </TdCell>
                            <TdCell className="hidden md:table-cell text-xs text-secondary">{p.recipientType}</TdCell>
                            <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(p.amount)}</TdCell>
                            <TdCell className="hidden sm:table-cell"><span className="inline-flex items-center gap-1.5 text-xs text-secondary whitespace-nowrap"><Icon size={14} className="text-muted" />{p.method}</span></TdCell>
                            <TdCell><Pill cls={STATUS_META[p.status].cls}>{STATUS_META[p.status].label}</Pill></TdCell>
                            <TdCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button onClick={() => setDetail(p)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><Eye size={13} /> Review</button>
                                {p.status === 'requested' && (
                                  <button onClick={() => approve(p)} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><KeyRound size={13} /> Approve</button>
                                )}
                                {p.status === 'approved' && (
                                  <button onClick={() => setDisburse({ ids: [p.id], from: p })} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><Send size={13} /> Disburse</button>
                                )}
                              </div>
                            </TdCell>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="lg:hidden divide-y divide-dim">
                  {requestQueue.map(p => {
                    const Icon = methodIcon(p.method);
                    const checkable = p.status === 'approved';
                    return (
                      <div key={p.id} className={`p-4 flex gap-3 ${sel.includes(p.id) ? 'bg-accent/5' : ''}`}>
                        <div className="pt-1 shrink-0">
                          <input type="checkbox" checked={sel.includes(p.id)} onChange={() => toggleOne(p.id)} disabled={!checkable}
                                className="w-5 h-5 rounded accent-[var(--accent)] cursor-pointer disabled:opacity-25" aria-label={`Select ${p.recipient}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar name={p.recipient} size={32} />
                              <div className="min-w-0">
                                <p className="font-semibold text-primary truncate">{p.recipient}</p>
                                <p className="text-[11px] text-muted truncate">{p.recipientType} · {p.id}</p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mb-3 text-sm">
                            <span className="font-data font-bold text-primary">{naira(p.amount)}</span>
                            <Pill cls={STATUS_META[p.status].cls}>{STATUS_META[p.status].label}</Pill>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-xs text-secondary whitespace-nowrap"><Icon size={14} className="text-muted" />{p.method}</span>
                            <div className="flex items-center gap-1.5">
                              <button onClick={() => setDetail(p)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><Eye size={13} /> Review</button>
                              {p.status === 'requested' && (
                                <button onClick={() => approve(p)} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><KeyRound size={13} /> Approve</button>
                              )}
                              {p.status === 'approved' && (
                                <button onClick={() => setDisburse({ ids: [p.id], from: p })} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><Send size={13} /> Disburse</button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </SectionCard>
        </>
      )}

      {/* ── PAYOUT HISTORY ──────────────────────────────────────────── */}
      {tab === 'history' && (
        <>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="flex-1 min-w-[200px]"><SearchInput value={query} onChange={setQuery} placeholder="Search recipient, email, type…" /></div>
            <SelectFilter icon={CreditCard} value={methodF} onChange={setMethodF}
              options={[{ v: 'all', label: 'All payment methods' }, ...allMethods.map(m => ({ v: m, label: m }))]} />
            <SelectFilter icon={Filter} value={statusF} onChange={setStatusF}
              options={[{ v: 'all', label: 'All outcomes' }, { v: 'approved', label: 'Approved' }, { v: 'disbursed', label: 'Disbursed' }, { v: 'rejected', label: 'Rejected' }]} />
          </div>

          <SectionCard noPad title="Processed payouts"
            subtitle={`${history.length} approved, disbursed & rejected payouts — filterable by payment method`}>
            {history.length === 0 ? (
              <div className="p-5"><EmptyState icon={Layers} title="No history yet" sub="Disbursed and rejected payouts appear here." /></div>
            ) : (
              <>
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-default text-left">
                        <ThCell>Recipient</ThCell><ThCell className="hidden md:table-cell">Type</ThCell>
                        <ThCell>Amount</ThCell><ThCell className="hidden sm:table-cell">Method</ThCell>
                        <ThCell>Status</ThCell><ThCell className="hidden md:table-cell">Processed</ThCell>
                        <ThCell className="text-right">Action</ThCell>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dim">
                      {history.map(p => {
                        const Icon = methodIcon(p.method);
                        return (
                          <tr key={p.id} className="hover:bg-dim/40">
                            <TdCell>
                              <div className="flex items-center gap-2.5">
                                <Avatar name={p.recipient} size={32} />
                                <div className="min-w-0">
                                  <p className="font-semibold text-primary leading-tight truncate">{p.recipient}</p>
                                  <p className="text-[11px] text-muted truncate">{p.id}</p>
                                </div>
                              </div>
                            </TdCell>
                            <TdCell className="hidden md:table-cell text-xs text-secondary">{p.recipientType}</TdCell>
                            <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(p.amount)}</TdCell>
                            <TdCell className="hidden sm:table-cell"><span className="inline-flex items-center gap-1.5 text-xs text-secondary whitespace-nowrap"><Icon size={14} className="text-muted" />{p.method}</span></TdCell>
                            <TdCell><Pill cls={STATUS_META[p.status].cls}>{STATUS_META[p.status].label}</Pill></TdCell>
                            <TdCell className="hidden md:table-cell text-xs whitespace-nowrap">{p.processedDate ?? '—'}</TdCell>
                            <TdCell className="text-right">
                              <button onClick={() => setDetail(p)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><Eye size={13} /> View</button>
                            </TdCell>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="lg:hidden divide-y divide-dim">
                  {history.map(p => {
                    const Icon = methodIcon(p.method);
                    return (
                      <div key={p.id} className="p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={p.recipient} size={32} />
                            <div className="min-w-0">
                              <p className="font-semibold text-primary truncate">{p.recipient}</p>
                              <p className="text-[11px] text-muted truncate">{p.recipientType} · {p.id}</p>
                            </div>
                          </div>
                          <button onClick={() => setDetail(p)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap shrink-0"><Eye size={13} /> View</button>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-data font-bold text-primary">{naira(p.amount)}</span>
                          <Pill cls={STATUS_META[p.status].cls}>{STATUS_META[p.status].label}</Pill>
                        </div>
                        <div className="flex items-center justify-between text-xs text-secondary mt-1">
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Icon size={14} className="text-muted" />{p.method}</span>
                          {p.processedDate && <span>{p.processedDate}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </SectionCard>
        </>
      )}

      {/* ── PAYMENT GATEWAYS ────────────────────────────────────────── */}
      {tab === 'gateways' && (
        <GatewayManager subtitle="Set up & manage the local and international gateways used to disburse payouts, plus their API keys" />
      )}

      {/* ── detail / review modal ── */}
      {detail && (
        <Modal open onClose={() => setDetail(null)} title={`Payout ${detail.id}`}
          footer={
            detail.status === 'requested' ? (
              <>
                <button onClick={() => { setReject(detail); }} className="btn-secondary !py-2 text-sm !text-red-500"><X size={15} /> Reject</button>
                <button onClick={() => approve(detail)} className="btn-primary !py-2 text-sm"><KeyRound size={15} /> Approve request</button>
              </>
            ) : detail.status === 'approved' ? (
              <>
                <button onClick={() => setDetail(null)} className="btn-secondary !py-2 text-sm">Close</button>
                <button onClick={() => setDisburse({ ids: [detail.id], from: detail })} className="btn-primary !py-2 text-sm"><Send size={15} /> Disburse now</button>
              </>
            ) : (
              <button onClick={() => setDetail(null)} className="btn-secondary !py-2 text-sm">Close</button>
            )
          }>
          <div className="flex items-center gap-3 mb-4">
            <Avatar name={detail.recipient} size={44} />
            <div className="min-w-0">
              <p className="font-bold text-primary leading-tight">{detail.recipient}</p>
              <p className="text-xs text-muted">{detail.recipientType}</p>
            </div>
            <Pill cls={`${STATUS_META[detail.status].cls} ml-auto`}>{STATUS_META[detail.status].label}</Pill>
          </div>
          <div className="rounded-xl border border-default bg-dim/40 px-3.5 py-3 mb-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Payout amount</p>
            <p className="font-data font-bold text-2xl text-primary leading-tight mt-0.5">{naira(detail.amount)}</p>
            <p className="text-[11px] text-muted mt-0.5">{detail.points.toLocaleString()} points redeemed</p>
          </div>
          <div className="space-y-2 text-sm">
            <DetailRow icon={Mail} k="Email" v={detail.email} />
            <DetailRow icon={Wallet} k="Destination" v={detail.account} />
            <DetailRow icon={CreditCard} k="Method" v={detail.method} />
            <DetailRow icon={MapPin} k="Location" v={detail.location} />
            <DetailRow icon={Clock} k="Requested" v={detail.requestedDate} />
            {detail.approvedBy && <DetailRow icon={ShieldCheck} k="Approved by" v={detail.approvedBy} />}
            {detail.processedDate && <DetailRow icon={CheckCircle2} k="Processed" v={detail.processedDate} />}
          </div>
          {detail.note && (
            <p className="text-sm text-secondary leading-snug mt-3 rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted block mb-1">{detail.status === 'rejected' ? 'Rejection note' : 'Request note'}</span>
              {detail.note}
            </p>
          )}
        </Modal>
      )}

      {/* ── reject modal ── */}
      {reject && <RejectModal p={reject} onClose={() => setReject(null)} onConfirm={doReject} />}

      {/* ── disburse modal (single & bulk) ── */}
      {disburse && (
        <DisburseModal
          ids={disburse.ids}
          from={disburse.from}
          payouts={payouts}
          activeMethods={activeMethods.length ? activeMethods : allMethods}
          onClose={() => setDisburse(null)}
          onConfirm={doDisburse} />
      )}
    </div>
  );
}

/* ─── detail row ────────────────────────────────────────────────────────── */
function DetailRow({ icon: Icon, k, v }: { icon: LucideIcon; k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-dim pb-2">
      <span className="inline-flex items-center gap-1.5 text-muted"><Icon size={13} /> {k}</span>
      <span className="text-primary font-semibold text-right truncate">{v}</span>
    </div>
  );
}

/* ─── reject modal ──────────────────────────────────────────────────────── */
function RejectModal({ p, onClose, onConfirm }: { p: PayoutItem; onClose: () => void; onConfirm: (p: PayoutItem, reason: string) => void }) {
  const [reason, setReason] = useState('');
  return (
    <Modal open onClose={onClose} title={`Reject payout ${p.id}`}
      footer={<>
        <button onClick={onClose} className="btn-secondary !py-2 text-sm">Cancel</button>
        <button onClick={() => onConfirm(p, reason.trim())} className="inline-flex items-center gap-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold px-3.5 py-2 text-sm transition-colors"><X size={15} /> Reject request</button>
      </>}>
      <p className="text-sm text-secondary leading-snug mb-3">
        Rejecting returns this request to <strong className="text-primary">{p.recipient}</strong> unpaid. The reason
        below is recorded against the payout and written to the audit log.
      </p>
      <Field label="Reason for rejection">
        <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
          placeholder="e.g. Duplicate request — already paid under another reference."
          className="input-field text-sm w-full resize-none" />
      </Field>
    </Modal>
  );
}

/* ─── disburse modal (single & bulk) ────────────────────────────────────── */
function DisburseModal({ ids, from, payouts, activeMethods, onClose, onConfirm }: {
  ids: string[];
  from: PayoutItem | null;
  payouts: PayoutItem[];
  activeMethods: string[];
  onClose: () => void;
  onConfirm: (ids: string[], method: string) => void;
}) {
  const rows = payouts.filter(p => ids.includes(p.id));
  const total = rows.reduce((s, p) => s + p.amount, 0);
  const initial = from && activeMethods.includes(from.method) ? from.method : (activeMethods[0] ?? from?.method ?? '');
  const [method, setMethod] = useState(initial);
  const bulk = ids.length > 1;

  return (
    <Modal open onClose={onClose} title={bulk ? `Disburse ${ids.length} payouts` : `Disburse payout ${ids[0]}`}
      footer={<>
        <button onClick={onClose} className="btn-secondary !py-2 text-sm">Cancel</button>
        <button onClick={() => method && onConfirm(ids, method)} disabled={!method} className="btn-primary !py-2 text-sm disabled:opacity-40"><Send size={15} /> {bulk ? `Disburse ${naira(total)}` : 'Disburse now'}</button>
      </>}>
      <div className="rounded-xl border border-default bg-dim/40 px-3.5 py-3 mb-3.5 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{bulk ? `${ids.length} recipients` : 'Recipient'}</p>
          <p className="font-semibold text-primary leading-tight mt-0.5">{bulk ? `${rows[0]?.recipient} + ${ids.length - 1} more` : rows[0]?.recipient}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Total</p>
          <p className="font-data font-bold text-lg text-primary leading-tight">{naira(total)}</p>
        </div>
      </div>

      <Field label="Disburse via payment method">
        <PlainSelect value={method} onChange={setMethod}
          options={activeMethods.map(m => ({ v: m, label: m }))} />
      </Field>

      <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 border border-violet-500/25 bg-violet-500/8 mt-3.5">
        <Coins size={15} className="text-violet-500 shrink-0 mt-0.5" />
        <p className="text-[11px] text-secondary leading-snug">
          Funds are sent to {bulk ? 'each recipient’s' : 'the recipient’s'} account through <strong className="text-primary">{method || 'the selected gateway'}</strong>.
          This money-movement action is recorded against {CURRENT_ADMIN.name} in the audit log.
        </p>
      </div>
    </Modal>
  );
}
