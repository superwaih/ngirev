'use client';

import { useMemo, useState } from 'react';
import { ShoppingBag, Wallet, Receipt, Boxes, RefreshCcw } from 'lucide-react';
import { PageHeader, StatGrid, FilterChips, type Stat } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira } from '@/data/superAdminMock';
import { netRevenue, isCollected } from '@/components/super-admin/store/meta';
import OverviewTab from '@/components/super-admin/store/OverviewTab';
import OrdersTab from '@/components/super-admin/store/OrdersTab';
import InventoryTab from '@/components/super-admin/store/InventoryTab';
import ShippingTab from '@/components/super-admin/store/ShippingTab';
import RefundsTab from '@/components/super-admin/store/RefundsTab';
import DiscountsTab from '@/components/super-admin/store/DiscountsTab';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'orders', label: 'Orders' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'shipping', label: 'Shipping' },
  { key: 'refunds', label: 'Refunds' },
  { key: 'discounts', label: 'Discounts' },
];

export default function StoreView() {
  const { orders, products, refunds } = useSuperAdmin();
  const [tab, setTab] = useState('overview');

  const stats: Stat[] = useMemo(() => {
    const realizedCount = orders.filter(isCollected).length;
    const pendingOrders = orders.filter(o => o.status === 'pending').length;
    const lowStock = products.filter(p => p.status === 'low-stock' || p.status === 'out-of-stock').length;
    const pendingRefunds = refunds.filter(r => r.status === 'pending');
    const refundAmount = pendingRefunds.reduce((s, r) => s + r.amount, 0);
    return [
      { icon: Wallet, label: 'Net Revenue', value: naira(netRevenue(orders)), color: 'text-accent', bg: 'bg-accent/10' },
      { icon: Receipt, label: 'Orders', value: realizedCount, sub: `${pendingOrders} pending`, color: 'text-blue-500', bg: 'bg-blue-500/10' },
      { icon: Boxes, label: 'Low / Out of Stock', value: lowStock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
      { icon: RefreshCcw, label: 'Pending Refunds', value: pendingRefunds.length, sub: naira(refundAmount), color: 'text-orange-500', bg: 'bg-orange-500/10' },
    ];
  }, [orders, products, refunds]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1100px] mx-auto pb-safe">
      <PageHeader icon={ShoppingBag} title="Store" subtitle="Sales, orders, inventory, logistics & refunds" />
      <StatGrid stats={stats} />
      <div className="mb-4 sm:mb-5 overflow-x-auto scrollbar-hide pb-1"><FilterChips options={TABS} value={tab} onChange={setTab} /></div>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'orders' && <OrdersTab />}
      {tab === 'inventory' && <InventoryTab />}
      {tab === 'shipping' && <ShippingTab />}
      {tab === 'refunds' && <RefundsTab />}
      {tab === 'discounts' && <DiscountsTab />}
    </div>
  );
}
