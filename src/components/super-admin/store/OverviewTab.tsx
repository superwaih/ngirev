'use client';

import { useMemo } from 'react';
import { TrendingUp, PieChart, Boxes, Download, AlertTriangle, Receipt } from 'lucide-react';
import { SectionCard, Pill, EmptyState } from '@/components/super-admin/ui';
import { BarList, Donut, Legend, groupSum, rowsToCsv, downloadCsv, type Datum } from '@/components/super-admin/analytics';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira, orderSummary } from '@/data/superAdminMock';
import { ORDER_META, PRODUCT_META, countsAsRevenue } from './meta';

export default function OverviewTab() {
  const { orders, products } = useSuperAdmin();

  const skuCat = useMemo(() => {
    const m: Record<string, string> = {};
    for (const p of products) m[p.sku] = p.category;
    return m;
  }, [products]);

  const realized = useMemo(() => orders.filter(countsAsRevenue), [orders]);

  const revByCategory = useMemo<Datum[]>(() => {
    const rows = realized.flatMap(o => o.lines.map(l => ({ cat: skuCat[l.sku] ?? 'Other', rev: l.qty * l.price })));
    return groupSum(rows, r => r.cat, r => r.rev);
  }, [realized, skuCat]);

  const byChannel = useMemo<Datum[]>(
    () => groupSum(realized, o => o.channel, o => o.amount),
    [realized],
  );

  const topProducts = useMemo<Datum[]>(() => {
    const rows = realized.flatMap(o => o.lines.map(l => ({ name: l.name, rev: l.qty * l.price })));
    return groupSum(rows, r => r.name, r => r.rev).slice(0, 6);
  }, [realized]);

  const lowStock = useMemo(
    () => products.filter(p => p.status === 'low-stock' || p.status === 'out-of-stock'),
    [products],
  );

  const channelTotal = byChannel.reduce((s, d) => s + d.value, 0);

  function exportSales() {
    const rows = orders.map(o => ({
      Order: o.id, Date: o.date, Customer: o.customer, Items: orderSummary(o),
      Channel: o.channel, Payment: o.payMethod, Status: o.status, Fulfilment: o.fulfillment,
      Subtotal: o.subtotal, Shipping: o.shippingFee, Total: o.amount,
    }));
    downloadCsv('store-sales-report', rowsToCsv(rows));
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button onClick={exportSales} className="btn-secondary !py-2 !px-3 text-xs"><Download size={14} /> Export sales report</button>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <SectionCard title="Revenue by category" subtitle="Realized sales, grouped by product category">
          <div className="flex items-center gap-2 mb-4 text-accent"><TrendingUp size={16} /><span className="text-xs font-semibold text-muted">Top categories driving store revenue</span></div>
          <BarList items={revByCategory} format={naira} />
        </SectionCard>

        <SectionCard title="Sales by channel" subtitle="Where orders come from">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <Donut items={byChannel} centerValue={naira(channelTotal)} centerLabel="Realized" />
            <div className="flex-1 w-full"><Legend items={byChannel} format={naira} /></div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Top products" subtitle="Best sellers by realized revenue">
        <div className="flex items-center gap-2 mb-4 text-accent"><PieChart size={16} /><span className="text-xs font-semibold text-muted">Ranked by revenue contribution</span></div>
        <BarList items={topProducts} format={naira} colorAt={() => '#3b82f6'} />
      </SectionCard>

      <div className="grid lg:grid-cols-2 gap-5">
        <SectionCard title="Low-stock alerts" subtitle="Items at or below reorder level">
          {lowStock.length === 0 ? (
            <EmptyState icon={Boxes} title="Inventory healthy" sub="No products need restocking right now." />
          ) : (
            <ul className="divide-y divide-dim">
              {lowStock.map(p => (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                    <AlertTriangle size={15} className="text-amber-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-primary truncate">{p.name}</p>
                    <p className="text-[11px] text-muted font-data">{p.sku} · reorder at {p.reorderLevel}</p>
                  </div>
                  <span className="font-data text-sm font-bold text-primary shrink-0">{p.stock} <span className="text-[10px] text-muted font-sans font-normal">left</span></span>
                  <Pill cls={PRODUCT_META[p.status].cls}>{PRODUCT_META[p.status].label}</Pill>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Recent orders" subtitle="Latest transactions">
          <ul className="divide-y divide-dim">
            {orders.slice(0, 6).map(o => (
              <li key={o.id} className="flex items-center gap-3 py-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                  <Receipt size={15} className="text-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary truncate">{o.customer}</p>
                  <p className="text-[11px] text-muted font-data">{o.id} · {o.date}</p>
                </div>
                <span className="font-data text-sm font-bold text-primary shrink-0">{naira(o.amount)}</span>
                <Pill cls={ORDER_META[o.status].cls}>{ORDER_META[o.status].label}</Pill>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
