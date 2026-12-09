'use client';

import { useMemo, useState } from 'react';
import { RefreshCcw, KeyRound, Info, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { SectionCard, Pill, Table, Th, Td, FilterChips, Modal, DemoNote, EmptyState } from '@/components/super-admin/ui';
import { useSuperAdmin, CURRENT_ADMIN } from '@/context/SuperAdminContext';
import { naira, orderSummary, type RefundRequest } from '@/data/superAdminMock';
import { REFUND_META } from './meta';

const FILTERS: { key: string; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'denied', label: 'Denied' },
  { key: 'all', label: 'All' },
];

export default function RefundsTab() {
  const { refunds, orders, resolveRefund, log } = useSuperAdmin();
  const [filter, setFilter] = useState('pending');
  const [review, setReview] = useState<RefundRequest | null>(null);

  const rows = useMemo(
    () => refunds.filter(r => filter === 'all' || r.status === filter),
    [refunds, filter],
  );
  const reviewOrder = review ? orders.find(o => o.id === review.orderId) : undefined;

  const pending = refunds.filter(r => r.status === 'pending');
  const pendingAmount = pending.reduce((s, r) => s + r.amount, 0);

  function decide(decision: 'approved' | 'denied') {
    if (!review) return;
    resolveRefund(review.id, decision);
    log('store_refund:' + decision, `${review.id} · ${naira(review.amount)} → ${review.customer}`, decision === 'approved');
    setReview(null);
  }

  return (
    <>
      <DemoNote><strong>Two-key control:</strong> approving a refund moves money out, so it&rsquo;s recorded as a second-key action against the linked order. Denials are single-key.</DemoNote>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="card p-4 flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center"><Clock size={17} className="text-amber-500" /></div><div><p className="font-display text-xl font-bold leading-none text-primary">{pending.length}</p><p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">Pending</p></div></div>
        <div className="card p-4 flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center"><RefreshCcw size={17} className="text-orange-500" /></div><div><p className="font-display text-xl font-bold leading-none text-primary">{naira(pendingAmount)}</p><p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">At risk</p></div></div>
        <div className="card p-4 flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-green-500/10 flex items-center justify-center"><CheckCircle2 size={17} className="text-green-500" /></div><div><p className="font-display text-xl font-bold leading-none text-primary">{refunds.filter(r => r.status === 'approved').length}</p><p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">Approved</p></div></div>
        <div className="card p-4 flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center"><XCircle size={17} className="text-red-500" /></div><div><p className="font-display text-xl font-bold leading-none text-primary">{refunds.filter(r => r.status === 'denied').length}</p><p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">Denied</p></div></div>
      </div>

      <div className="mb-4"><FilterChips options={FILTERS} value={filter} onChange={setFilter} /></div>

      <SectionCard noPad>
        {rows.length === 0 ? (
          <EmptyState icon={RefreshCcw} title="No refund requests" sub="Nothing to review in this view." />
        ) : (
          <Table head={<><Th>Request</Th><Th>Order</Th><Th>Customer</Th><Th>Amount</Th><Th>Reason</Th><Th>Status</Th><Th className="text-right">Action</Th></>}>
            {rows.map(r => (
              <tr key={r.id} className="hover:bg-dim/40">
                <Td className="font-data text-xs">{r.id}<span className="block text-[10px] text-muted">{r.date}</span></Td>
                <Td className="font-data text-xs text-secondary">{r.orderId}</Td>
                <Td className="font-semibold text-primary">{r.customer}</Td>
                <Td className="font-data font-bold text-primary">{naira(r.amount)}</Td>
                <Td className="text-xs max-w-[260px]"><span className="line-clamp-2 text-secondary">{r.reason}</span></Td>
                <Td><Pill cls={REFUND_META[r.status].cls}>{REFUND_META[r.status].label}</Pill></Td>
                <Td className="text-right">
                  {r.status === 'pending'
                    ? <button onClick={() => setReview(r)} className="btn-primary !py-1.5 !px-2.5 text-xs"><KeyRound size={13} /> Review</button>
                    : <span className="text-xs text-muted">{r.resolvedBy ? 'Resolved' : '—'}</span>}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </SectionCard>

      {review && (
        <Modal open wide onClose={() => setReview(null)} title={`Review refund — ${review.id}`}
          footer={<><button onClick={() => setReview(null)} className="btn-secondary !py-2 text-sm">Cancel</button><button onClick={() => decide('denied')} className="btn-secondary !py-2 text-sm"><XCircle size={15} /> Deny</button><button onClick={() => decide('approved')} className="btn-primary !py-2 text-sm"><RefreshCcw size={15} /> Approve refund</button></>}>
          <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 border border-violet-500/25 bg-violet-500/8 mb-4">
            <Info size={16} className="text-violet-500 shrink-0 mt-0.5" />
            <p className="text-xs text-secondary leading-snug">Approving refunds <strong>{naira(review.amount)}</strong> to {review.customer} and marks order <strong>{review.orderId}</strong> as refunded. Recorded as a second key by {CURRENT_ADMIN.name}.</p>
          </div>

          <div className="rounded-xl border border-default p-3.5 mb-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Customer reason</p>
            <p className="text-sm text-secondary leading-relaxed">{review.reason}</p>
          </div>

          {reviewOrder ? (
            <div className="rounded-xl border border-default p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Linked order {reviewOrder.id}</p>
              <div className="flex items-center justify-between text-sm"><span className="text-secondary truncate pr-2">{orderSummary(reviewOrder)}</span><span className="font-data font-bold text-primary shrink-0">{naira(reviewOrder.amount)}</span></div>
              <p className="text-[11px] text-muted mt-1">{reviewOrder.date} · {reviewOrder.payMethod} · {reviewOrder.channel}</p>
            </div>
          ) : (
            <p className="text-xs text-muted">Linked order {review.orderId} is no longer on file (archived transaction).</p>
          )}
        </Modal>
      )}
    </>
  );
}
