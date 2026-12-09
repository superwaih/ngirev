'use client';

import type {
  OrderStatus, Fulfillment, ProductStatus, RefundStatus, StoreOrderItem, ProductItem,
} from '@/data/superAdminMock';

/* ─── Status → label + pill class maps ──────────────────────────────────── */
const ZINC = 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-400 border border-zinc-500/25';
const BLUE = 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25';
const AMBER = 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25';
const GREEN = 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25';
const ORANGE = 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/25';
const RED = 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25';

export const ORDER_META: Record<OrderStatus, { label: string; cls: string }> = {
  pending:            { label: 'Pending',     cls: AMBER },
  paid:               { label: 'Paid',        cls: BLUE },
  cancelled:          { label: 'Cancelled',   cls: ZINC },
  'refund-requested': { label: 'Refund req.', cls: ORANGE },
  refunded:           { label: 'Refunded',    cls: RED },
};

export const FULFIL_META: Record<Fulfillment, { label: string; cls: string }> = {
  unfulfilled: { label: 'Unfulfilled', cls: ZINC },
  processing:  { label: 'Processing',  cls: AMBER },
  shipped:     { label: 'Shipped',     cls: BLUE },
  delivered:   { label: 'Delivered',   cls: GREEN },
};

export const PRODUCT_META: Record<ProductStatus, { label: string; cls: string }> = {
  active:         { label: 'Active',       cls: GREEN },
  'low-stock':    { label: 'Low stock',    cls: AMBER },
  'out-of-stock': { label: 'Out of stock', cls: RED },
  archived:       { label: 'Archived',     cls: ZINC },
};

export const REFUND_META: Record<RefundStatus, { label: string; cls: string }> = {
  pending:  { label: 'Pending',  cls: AMBER },
  approved: { label: 'Approved', cls: GREEN },
  denied:   { label: 'Denied',   cls: RED },
};

/* ─── Money / revenue helpers ───────────────────────────────────────────── */
/** A completed transaction where payment was captured (excludes pending & cancelled). */
export function isCollected(o: StoreOrderItem): boolean {
  return o.status !== 'pending' && o.status !== 'cancelled';
}
/** Orders that contribute to net revenue: payment captured and not refunded. */
export function countsAsRevenue(o: StoreOrderItem): boolean {
  return isCollected(o) && o.status !== 'refunded';
}
/** Net revenue = sum of revenue-contributing orders (paid + refund-requested). */
export function netRevenue(orders: StoreOrderItem[]): number {
  return orders.reduce((sum, o) => (countsAsRevenue(o) ? sum + o.amount : sum), 0);
}
/** Inventory valuation at unit cost (excludes archived). */
export function inventoryValue(products: ProductItem[]): number {
  return products.reduce((s, p) => (p.status === 'archived' ? s : s + p.stock * p.cost), 0);
}
export function marginPct(p: ProductItem): number {
  return p.price <= 0 ? 0 : Math.round(((p.price - p.cost) / p.price) * 100);
}
