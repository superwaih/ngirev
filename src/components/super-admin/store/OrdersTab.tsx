'use client';

import { useMemo, useState } from 'react';
import { Download, Eye, CheckCircle2, XCircle, Mail, Phone, MapPin, CreditCard } from 'lucide-react';
import { SectionCard, Pill, Table, Th, Td, SearchInput, FilterChips, Modal, EmptyState } from '@/components/super-admin/ui';
import { rowsToCsv, downloadCsv } from '@/components/super-admin/analytics';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira, orderSummary, orderUnits, type StoreOrderItem, type OrderStatus } from '@/data/superAdminMock';
import { ORDER_META, FULFIL_META } from './meta';

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'paid', label: 'Paid' },
  { key: 'refund-requested', label: 'Refund req.' },
  { key: 'refunded', label: 'Refunded' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function OrdersTab() {
  const { orders, setOrderStatus, log } = useSuperAdmin();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [detail, setDetail] = useState<StoreOrderItem | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return orders.filter(o => {
      if (filter !== 'all' && o.status !== filter) return false;
      if (!needle) return true;
      return o.id.toLowerCase().includes(needle)
        || o.customer.toLowerCase().includes(needle)
        || o.email.toLowerCase().includes(needle)
        || o.lines.some(l => l.name.toLowerCase().includes(needle));
    });
  }, [orders, q, filter]);

  function changeStatus(o: StoreOrderItem, status: OrderStatus) {
    setOrderStatus(o.id, status);
    log('store_order:status', `${o.id} → ${status}`, status === 'cancelled');
    setDetail(d => (d && d.id === o.id ? { ...d, status } : d));
  }

  function exportCsv() {
    const data = rows.map(o => ({
      Order: o.id, Date: o.date, Customer: o.customer, Email: o.email, Items: orderSummary(o),
      Units: orderUnits(o), Channel: o.channel, Payment: o.payMethod, Status: o.status, Total: o.amount,
    }));
    downloadCsv('store-orders', rowsToCsv(data));
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <SearchInput value={q} onChange={setQ} placeholder="Search order, customer or item…" />
        <div className="flex-1" />
        <button onClick={exportCsv} className="btn-secondary !py-2 !px-3 text-xs shrink-0"><Download size={14} /> Export</button>
      </div>
      <div className="mb-4"><FilterChips options={FILTERS} value={filter} onChange={setFilter} /></div>

      <SectionCard noPad>
        {rows.length === 0 ? (
          <EmptyState title="No orders found" sub="Try a different search or filter." />
        ) : (
          <Table head={<><Th>Order</Th><Th>Customer</Th><Th>Items</Th><Th>Total</Th><Th>Payment</Th><Th>Status</Th><Th className="text-right">Action</Th></>}>
            {rows.map(o => (
              <tr key={o.id} className="hover:bg-dim/40 cursor-pointer" onClick={() => setDetail(o)}>
                <Td className="font-data text-xs">{o.id}<span className="block text-[10px] text-muted">{o.date}</span></Td>
                <Td><span className="font-semibold text-primary block">{o.customer}</span><span className="text-[10px] text-muted">{o.channel}</span></Td>
                <Td className="text-xs max-w-[200px]"><span className="block truncate">{orderSummary(o)}</span><span className="text-[10px] text-muted">{orderUnits(o)} unit{orderUnits(o) > 1 ? 's' : ''}</span></Td>
                <Td className="font-data font-bold text-primary">{naira(o.amount)}</Td>
                <Td className="text-xs">{o.payMethod}</Td>
                <Td><Pill cls={ORDER_META[o.status].cls}>{ORDER_META[o.status].label}</Pill></Td>
                <Td className="text-right"><button onClick={e => { e.stopPropagation(); setDetail(o); }} className="btn-secondary !py-1.5 !px-2.5 text-xs"><Eye size={13} /> View</button></Td>
              </tr>
            ))}
          </Table>
        )}
      </SectionCard>

      {detail && (
        <Modal open wide onClose={() => setDetail(null)} title={`Order ${detail.id}`}
          footer={
            <div className="flex items-center gap-2">
              {detail.status === 'pending' && (
                <>
                  <button onClick={() => changeStatus(detail, 'cancelled')} className="btn-secondary !py-2 text-sm"><XCircle size={15} /> Cancel order</button>
                  <button onClick={() => changeStatus(detail, 'paid')} className="btn-primary !py-2 text-sm"><CheckCircle2 size={15} /> Mark paid</button>
                </>
              )}
              {detail.status === 'paid' && (
                <button onClick={() => changeStatus(detail, 'cancelled')} className="btn-secondary !py-2 text-sm"><XCircle size={15} /> Cancel order</button>
              )}
              {(detail.status === 'cancelled' || detail.status === 'refunded' || detail.status === 'refund-requested') && (
                <span className="text-xs text-muted">No actions available for this status.</span>
              )}
            </div>
          }>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Pill cls={ORDER_META[detail.status].cls}>{ORDER_META[detail.status].label}</Pill>
              <Pill cls={FULFIL_META[detail.fulfillment].cls}>{FULFIL_META[detail.fulfillment].label}</Pill>
            </div>
            <span className="text-xs text-muted">{detail.date} · {detail.channel}</span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            <div className="rounded-xl border border-default p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Customer</p>
              <p className="text-sm font-semibold text-primary">{detail.customer}</p>
              <p className="flex items-center gap-1.5 text-xs text-secondary mt-1.5"><Mail size={12} className="text-muted" /> {detail.email}</p>
              <p className="flex items-center gap-1.5 text-xs text-secondary mt-1"><Phone size={12} className="text-muted" /> {detail.phone}</p>
            </div>
            <div className="rounded-xl border border-default p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Shipping to</p>
              <p className="flex items-start gap-1.5 text-xs text-secondary"><MapPin size={12} className="text-muted mt-0.5 shrink-0" /> {detail.address}, {detail.city}, {detail.state}</p>
              <p className="flex items-center gap-1.5 text-xs text-secondary mt-1.5"><CreditCard size={12} className="text-muted" /> {detail.payMethod}</p>
            </div>
          </div>

          <div className="rounded-xl border border-default overflow-hidden mb-4">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-default bg-dim/40"><Th>Item</Th><Th className="text-center">Qty</Th><Th className="text-right">Price</Th><Th className="text-right">Line</Th></tr></thead>
              <tbody className="divide-y divide-dim">
                {detail.lines.map(l => (
                  <tr key={l.sku}>
                    <Td><span className="font-semibold text-primary text-xs">{l.name}</span><span className="block text-[10px] text-muted font-data">{l.sku}</span></Td>
                    <Td className="text-center font-data">{l.qty}</Td>
                    <Td className="text-right font-data">{naira(l.price)}</Td>
                    <Td className="text-right font-data font-semibold text-primary">{naira(l.price * l.qty)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-secondary"><span>Subtotal</span><span className="font-data">{naira(detail.subtotal)}</span></div>
            <div className="flex justify-between text-secondary"><span>Shipping</span><span className="font-data">{detail.shippingFee === 0 ? 'Free' : naira(detail.shippingFee)}</span></div>
            <div className="flex justify-between font-bold text-primary pt-1.5 border-t border-default"><span>Total</span><span className="font-data">{naira(detail.amount)}</span></div>
          </div>
        </Modal>
      )}
    </>
  );
}
