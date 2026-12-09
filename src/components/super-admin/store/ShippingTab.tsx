'use client';

import { useMemo, useState } from 'react';
import { Truck, Package, PackageCheck, ClipboardList, MapPin } from 'lucide-react';
import { SectionCard, Pill, Table, Th, Td, SearchInput, FilterChips, Modal, EmptyState } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira, orderSummary, STORE_COURIERS, type StoreOrderItem, type Fulfillment } from '@/data/superAdminMock';
import { FULFIL_META } from './meta';

/* Shipping queue = paid orders only. Orders under refund review or already
   refunded are excluded — fulfillment is paused once a refund is in play. */
const SHIPPABLE: StoreOrderItem['status'][] = ['paid'];

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unfulfilled', label: 'Unfulfilled' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export default function ShippingTab() {
  const { orders, updateOrder, log } = useSuperAdmin();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [ship, setShip] = useState<StoreOrderItem | null>(null);
  const [courier, setCourier] = useState<string>(STORE_COURIERS[0]);
  const [tracking, setTracking] = useState('');

  const queue = useMemo(() => orders.filter(o => SHIPPABLE.includes(o.status)), [orders]);

  const counts = useMemo(() => ({
    unfulfilled: queue.filter(o => o.fulfillment === 'unfulfilled').length,
    processing: queue.filter(o => o.fulfillment === 'processing').length,
    shipped: queue.filter(o => o.fulfillment === 'shipped').length,
    delivered: queue.filter(o => o.fulfillment === 'delivered').length,
  }), [queue]);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return queue.filter(o => {
      if (filter !== 'all' && o.fulfillment !== filter) return false;
      if (!needle) return true;
      return o.id.toLowerCase().includes(needle) || o.customer.toLowerCase().includes(needle)
        || (o.tracking ?? '').toLowerCase().includes(needle) || o.state.toLowerCase().includes(needle);
    });
  }, [queue, q, filter]);

  function openShip(o: StoreOrderItem) {
    setShip(o);
    setCourier(o.courier ?? STORE_COURIERS[0]);
    setTracking(o.tracking ?? '');
  }

  function advance(o: StoreOrderItem, fulfillment: Fulfillment, extra?: Partial<StoreOrderItem>) {
    updateOrder(o.id, { fulfillment, ...extra });
    log('store_shipping:update', `${o.id} → ${fulfillment}${extra?.tracking ? ` · ${extra.courier} ${extra.tracking}` : ''}`);
    setShip(d => (d && d.id === o.id ? { ...d, fulfillment, ...extra } : d));
  }

  const summary = [
    { icon: ClipboardList, label: 'Unfulfilled', value: counts.unfulfilled, color: 'text-zinc-500', bg: 'bg-zinc-500/10' },
    { icon: Package, label: 'Processing', value: counts.processing, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { icon: Truck, label: 'Shipped', value: counts.shipped, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: PackageCheck, label: 'Delivered', value: counts.delivered, color: 'text-green-500', bg: 'bg-green-500/10' },
  ];

  const field = 'input-field !py-2 text-sm';
  const label = 'block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5';

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {summary.map(s => (
          <div key={s.label} className="card p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}><s.icon size={17} className={s.color} /></div>
            <div><p className="font-display text-xl font-bold leading-none text-primary">{s.value}</p><p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">{s.label}</p></div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <SearchInput value={q} onChange={setQ} placeholder="Search order, customer, tracking…" />
      </div>
      <div className="mb-4"><FilterChips options={FILTERS} value={filter} onChange={setFilter} /></div>

      <SectionCard noPad>
        {rows.length === 0 ? (
          <EmptyState icon={Truck} title="Nothing in the queue" sub="No shipments match this view." />
        ) : (
          <Table head={<><Th>Order</Th><Th>Customer</Th><Th>Destination</Th><Th>Courier</Th><Th>Tracking</Th><Th>Stage</Th><Th className="text-right">Action</Th></>}>
            {rows.map(o => (
              <tr key={o.id} className="hover:bg-dim/40">
                <Td className="font-data text-xs">{o.id}<span className="block text-[10px] text-muted">{o.date}</span></Td>
                <Td><span className="font-semibold text-primary block">{o.customer}</span><span className="text-[10px] text-muted truncate max-w-[160px] block">{orderSummary(o)}</span></Td>
                <Td className="text-xs">{o.city}<span className="block text-[10px] text-muted">{o.state}</span></Td>
                <Td className="text-xs">{o.courier ?? <span className="text-muted">—</span>}</Td>
                <Td className="font-data text-xs">{o.tracking ?? <span className="text-muted">—</span>}</Td>
                <Td><Pill cls={FULFIL_META[o.fulfillment].cls}>{FULFIL_META[o.fulfillment].label}</Pill></Td>
                <Td className="text-right"><button onClick={() => openShip(o)} className="btn-secondary !py-1.5 !px-2.5 text-xs"><Truck size={13} /> Manage</button></Td>
              </tr>
            ))}
          </Table>
        )}
      </SectionCard>

      {ship && (
        <Modal open onClose={() => setShip(null)} title={`Shipment — ${ship.id}`}>
          <div className="flex items-center justify-between mb-3">
            <Pill cls={FULFIL_META[ship.fulfillment].cls}>{FULFIL_META[ship.fulfillment].label}</Pill>
            <span className="text-xs text-muted">{ship.customer}</span>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-secondary mb-4"><MapPin size={13} className="text-muted mt-0.5 shrink-0" /> {ship.address}, {ship.city}, {ship.state}</p>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div><label className={label}>Courier</label>
              <select className={field} value={courier} onChange={e => setCourier(e.target.value)}>
                {STORE_COURIERS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div><label className={label}>Tracking no.</label><input className={field} value={tracking} onChange={e => setTracking(e.target.value)} placeholder="e.g. GIG-7741200" /></div>
          </div>

          <div className="flex flex-col gap-2">
            {ship.fulfillment === 'unfulfilled' && (
              <button onClick={() => advance(ship, 'processing')} className="btn-secondary !py-2 text-sm justify-center"><Package size={15} /> Start processing</button>
            )}
            {(ship.fulfillment === 'unfulfilled' || ship.fulfillment === 'processing') && (
              <button disabled={!tracking.trim()} onClick={() => advance(ship, 'shipped', { courier, tracking: tracking.trim() })} className="btn-primary !py-2 text-sm justify-center disabled:opacity-50"><Truck size={15} /> Mark shipped</button>
            )}
            {ship.fulfillment === 'shipped' && (
              <button onClick={() => advance(ship, 'delivered', { courier, tracking: tracking.trim() })} className="btn-primary !py-2 text-sm justify-center"><PackageCheck size={15} /> Mark delivered</button>
            )}
            {ship.fulfillment === 'delivered' && (
              <p className="text-center text-xs text-muted py-1">Delivered via {ship.courier} · {ship.tracking}</p>
            )}
          </div>
          <p className="text-[11px] text-muted mt-3 text-center">Order total {naira(ship.amount)} · {ship.payMethod}</p>
        </Modal>
      )}
    </>
  );
}
