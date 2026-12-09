'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  PERMISSION_MATRIX, type AccessLevel,
} from '@/data/superAdminRbac';
import {
  PAYOUTS, RESULT_BATCHES, PU_RESULTS, DONATIONS, ADOPTIONS, STORE_ORDERS, PRODUCTS, REFUND_REQUESTS, DISCOUNTS, PERMISSION_REQUESTS, AUDIT_LOG_SEED,
  ELECTIONS, PARTIES, CANDIDATES,
  GROUP_CHATS, BROADCASTS, TASKS, MANAGED_NOTIFICATIONS, TICKETS, PAYMENT_GATEWAYS,
  stockStatus,
  type PayoutItem, type ResultBatch, type PuResult, type SubmissionStatus, type PuResultStatus,
  type DonationItem, type AdoptionItem, type PaymentGateway, type StoreOrderItem, type ProductItem, type RefundRequest, type DiscountItem, type ElectionItem,
  type PartyItem, type CandidateItem, type GroupChatItem, type GroupMessage, type BroadcastItem,
  type PermissionRequest, type AuditEntry, type PlatformUser, type TaskItem, type NotifItem,
  type TicketItem, type TicketReply, type TicketStatus,
} from '@/data/superAdminMock';

/* The signed-in admin (simulated) */
export const CURRENT_ADMIN = { name: 'Chinedu Okafor', roleId: 'SA-00', initials: 'CO', title: 'Super Admin' };

/** The acting staff member — Super Admin by default, overridable per portal (e.g. Administrator tier). */
export interface CurrentActor { name: string; roleId: string; initials: string; title: string }
const ActorContext = createContext<CurrentActor>(CURRENT_ADMIN);
export const useCurrentActor = () => useContext(ActorContext);

type MatrixOverrides = Record<string, Record<string, AccessLevel>>;

interface SAState {
  /** One-time seed-migration marker: bump GATEWAY_SEED_VERSION when adding new
      seed gateways so old persisted blobs receive them exactly once (an admin
      deleting a gateway afterwards stays deleted). */
  gatewaySeedVersion?: number;
  overrides: MatrixOverrides;
  payouts: PayoutItem[];
  results: ResultBatch[];
  puResults: PuResult[];
  donations: DonationItem[];
  adoptions: AdoptionItem[];
  gateways: PaymentGateway[];
  orders: StoreOrderItem[];
  products: ProductItem[];
  refunds: RefundRequest[];
  discounts: DiscountItem[];
  elections: ElectionItem[];
  parties: PartyItem[];
  candidates: CandidateItem[];
  groupChats: GroupChatItem[];
  broadcasts: BroadcastItem[];
  tasks: TaskItem[];
  notifications: NotifItem[];
  tickets: TicketItem[];
  requests: PermissionRequest[];
  audit: AuditEntry[];
  /** id → status overrides so KYC decisions reflect on User Management */
  userStatus: Record<string, PlatformUser['status']>;
}

interface SAContextValue extends SAState {
  /** effective access = override ?? blueprint default */
  access: (roleId: string, domainKey: string) => AccessLevel;
  setAccess: (roleId: string, domainKey: string, level: AccessLevel) => void;
  resetOverrides: () => void;
  resetAllState: () => void;
  log: (action: string, target: string, flagged?: boolean) => void;
  setPayoutStatus: (id: string, status: PayoutItem['status']) => void;
  updatePayout: (id: string, patch: Partial<PayoutItem>) => void;
  bulkUpdatePayouts: (ids: string[], patch: Partial<PayoutItem>) => void;
  setResultStatus: (id: string, status: ResultBatch['status']) => void;
  setSubmissionStatus: (puId: string, subId: string, status: SubmissionStatus) => void;
  setPuResultStatus: (puId: string, status: PuResultStatus) => void;
  setDonationStatus: (id: string, status: DonationItem['status']) => void;
  updateAdoption: (id: string, patch: Partial<AdoptionItem>) => void;
  addGateway: (g: Omit<PaymentGateway, 'id' | 'totalProcessed' | 'successRate'>) => void;
  updateGateway: (id: string, g: Omit<PaymentGateway, 'id' | 'totalProcessed' | 'successRate'>) => void;
  deleteGateway: (id: string) => void;
  toggleGateway: (id: string) => void;
  setOrderStatus: (id: string, status: StoreOrderItem['status']) => void;
  updateOrder: (id: string, patch: Partial<StoreOrderItem>) => void;
  addProduct: (p: Omit<ProductItem, 'id' | 'sold' | 'status'>) => void;
  updateProduct: (id: string, patch: Partial<ProductItem>) => void;
  restockProduct: (id: string, qty: number) => void;
  archiveProduct: (id: string, archived: boolean) => void;
  resolveRefund: (id: string, decision: 'approved' | 'denied') => void;
  addDiscount: (d: Omit<DiscountItem, 'id' | 'uses'>) => void;
  updateDiscount: (id: string, patch: Partial<DiscountItem>) => void;
  deleteDiscount: (id: string) => void;
  toggleDiscount: (id: string) => void;
  addElection: (e: Omit<ElectionItem, 'id'>) => void;
  updateElection: (id: string, e: Omit<ElectionItem, 'id'>) => void;
  deleteElection: (id: string) => void;
  addParty: (p: Omit<PartyItem, 'id'>) => void;
  addPartiesBulk: (ps: Omit<PartyItem, 'id'>[]) => void;
  updateParty: (id: string, p: Omit<PartyItem, 'id'>) => void;
  deleteParty: (id: string) => void;
  addCandidate: (c: Omit<CandidateItem, 'id'>) => void;
  addCandidatesBulk: (cs: Omit<CandidateItem, 'id'>[]) => void;
  updateCandidate: (id: string, c: Omit<CandidateItem, 'id'>) => void;
  deleteCandidate: (id: string) => void;
  createGroupChat: (g: Omit<GroupChatItem, 'id' | 'messages' | 'unread' | 'lastMessage'>) => void;
  updateGroupChat: (id: string, g: Omit<GroupChatItem, 'id' | 'messages' | 'unread' | 'lastMessage'>) => void;
  deleteGroupChat: (id: string) => void;
  sendGroupMessage: (groupId: string, body: string, kind?: GroupMessage['kind'], channel?: GroupMessage['channel']) => void;
  addBroadcast: (b: Omit<BroadcastItem, 'id'>) => void;
  addTask: (t: Omit<TaskItem, 'id'>) => void;
  updateTask: (id: string, t: Omit<TaskItem, 'id'>) => void;
  deleteTask: (id: string) => void;
  addNotification: (n: Omit<NotifItem, 'id'>) => void;
  updateNotification: (id: string, n: Omit<NotifItem, 'id'>) => void;
  deleteNotification: (id: string) => void;
  replyTicket: (id: string, body: string, status?: TicketStatus) => void;
  setTicketStatus: (id: string, status: TicketStatus) => void;
  resolveRequest: (id: string, decision: 'approved' | 'denied') => void;
  setUserStatus: (id: string, status: PlatformUser['status']) => void;
}

export const SUPER_ADMIN_STORAGE_KEY = 'ng-sa-state-v7';
export const GATEWAY_SEED_VERSION = 3;

const SAContext = createContext<SAContextValue | null>(null);

const initial: SAState = {
  overrides: {},
  payouts: PAYOUTS,
  results: RESULT_BATCHES,
  puResults: PU_RESULTS,
  donations: DONATIONS,
  adoptions: ADOPTIONS,
  gatewaySeedVersion: GATEWAY_SEED_VERSION,
  gateways: PAYMENT_GATEWAYS,
  orders: STORE_ORDERS,
  products: PRODUCTS,
  refunds: REFUND_REQUESTS,
  discounts: DISCOUNTS,
  elections: ELECTIONS,
  parties: PARTIES,
  candidates: CANDIDATES,
  groupChats: GROUP_CHATS,
  broadcasts: BROADCASTS,
  tasks: TASKS,
  notifications: MANAGED_NOTIFICATIONS,
  tickets: TICKETS,
  requests: PERMISSION_REQUESTS,
  audit: AUDIT_LOG_SEED,
  userStatus: {},
};

export function SuperAdminProvider({ children, actor = CURRENT_ADMIN }: { children: ReactNode; actor?: CurrentActor }) {
  const [state, setState] = useState<SAState>(initial);
  const loaded = useRef(false);

  // hydrate from localStorage (client only — avoids SSR mismatch)
  // NOTE: shallow-merge over `initial` means PURELY ADDITIVE collections (e.g. `adoptions`)
  // need NO KEY bump — a persisted blob missing the key keeps `initial`'s seed.
  // Only bump KEY when changing the SHAPE of an EXISTING collection (stale entries would crash).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SUPER_ADMIN_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        // One-time merge of seed gateways added after the user's blob was
        // persisted (e.g. BTCPay Server, seed v2). Gated on gatewaySeedVersion
        // so gateways an admin later deletes stay deleted across reloads.
        if ((saved.gatewaySeedVersion ?? 1) < GATEWAY_SEED_VERSION) {
          if (Array.isArray(saved.gateways)) {
            const have = new Set(saved.gateways.map((g: { id: string }) => g.id));
            const missing = PAYMENT_GATEWAYS.filter(g => !have.has(g.id));
            if (missing.length) saved.gateways = [...saved.gateways, ...missing];
          }
          saved.gatewaySeedVersion = GATEWAY_SEED_VERSION;
        }
        setState(prev => ({ ...prev, ...saved }));
      }
    } catch { /* ignore */ }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(SUPER_ADMIN_STORAGE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state]);

  const access = (roleId: string, domainKey: string): AccessLevel =>
    state.overrides[roleId]?.[domainKey] ?? PERMISSION_MATRIX[roleId]?.[domainKey] ?? 'none';

  const log: SAContextValue['log'] = (action, target, flagged = false) => {
    const entry: AuditEntry = {
      id: 'LOG-' + Math.floor(10000 + Math.random() * 89999),
      actor: `${actor.name} (${actor.roleId})`,
      action, target, flagged,
      time: 'just now',
    };
    setState(s => ({ ...s, audit: [entry, ...s.audit] }));
  };

  const setAccess: SAContextValue['setAccess'] = (roleId, domainKey, level) => {
    setState(s => ({
      ...s,
      overrides: { ...s.overrides, [roleId]: { ...s.overrides[roleId], [domainKey]: level } },
    }));
  };

  const resetOverrides = () => setState(s => ({ ...s, overrides: {} }));

  const resetAllState = () => {
    loaded.current = false;
    try { localStorage.removeItem(SUPER_ADMIN_STORAGE_KEY); } catch { /* ignore */ }
    setState(initial);
    requestAnimationFrame(() => { loaded.current = true; });
  };

  const setPayoutStatus: SAContextValue['setPayoutStatus'] = (id, status) =>
    setState(s => ({ ...s, payouts: s.payouts.map(p => (p.id === id ? { ...p, status } : p)) }));

  const updatePayout: SAContextValue['updatePayout'] = (id, patch) =>
    setState(s => ({ ...s, payouts: s.payouts.map(p => (p.id === id ? { ...p, ...patch } : p)) }));

  const bulkUpdatePayouts: SAContextValue['bulkUpdatePayouts'] = (ids, patch) =>
    setState(s => ({ ...s, payouts: s.payouts.map(p => (ids.includes(p.id) ? { ...p, ...patch } : p)) }));

  const setResultStatus: SAContextValue['setResultStatus'] = (id, status) =>
    setState(s => ({ ...s, results: s.results.map(r => (r.id === id ? { ...r, status } : r)) }));

  const setSubmissionStatus: SAContextValue['setSubmissionStatus'] = (puId, subId, status) =>
    setState(s => ({
      ...s,
      puResults: s.puResults.map(p => p.id === puId
        ? { ...p, submissions: p.submissions.map(sub => (sub.id === subId ? { ...sub, status } : sub)) }
        : p),
    }));

  const setPuResultStatus: SAContextValue['setPuResultStatus'] = (puId, status) =>
    setState(s => ({ ...s, puResults: s.puResults.map(p => (p.id === puId ? { ...p, status } : p)) }));

  const setDonationStatus: SAContextValue['setDonationStatus'] = (id, status) =>
    setState(s => ({ ...s, donations: s.donations.map(d => (d.id === id ? { ...d, status } : d)) }));

  const updateAdoption: SAContextValue['updateAdoption'] = (id, patch) =>
    setState(s => ({ ...s, adoptions: s.adoptions.map(a => (a.id === id ? { ...a, ...patch } : a)) }));

  const addGateway: SAContextValue['addGateway'] = (g) =>
    setState(s => ({ ...s, gateways: [...s.gateways, { ...g, id: newSeqId('PG-', s.gateways), totalProcessed: 0, successRate: 0 }] }));

  const updateGateway: SAContextValue['updateGateway'] = (id, g) =>
    setState(s => ({ ...s, gateways: s.gateways.map(x => (x.id === id ? { ...x, ...g } : x)) }));

  const deleteGateway: SAContextValue['deleteGateway'] = (id) =>
    setState(s => ({ ...s, gateways: s.gateways.filter(x => x.id !== id) }));

  const toggleGateway: SAContextValue['toggleGateway'] = (id) =>
    setState(s => ({ ...s, gateways: s.gateways.map(x => (x.id === id ? { ...x, status: x.status === 'active' ? 'disabled' : 'active' } : x)) }));

  const setOrderStatus: SAContextValue['setOrderStatus'] = (id, status) =>
    setState(s => ({ ...s, orders: s.orders.map(o => (o.id === id ? { ...o, status } : o)) }));

  const updateOrder: SAContextValue['updateOrder'] = (id, patch) =>
    setState(s => ({ ...s, orders: s.orders.map(o => (o.id === id ? { ...o, ...patch } : o)) }));

  const addProduct: SAContextValue['addProduct'] = (p) =>
    setState(s => ({
      ...s,
      products: [
        { ...p, id: newSeqId('PR-', s.products), sold: 0, status: stockStatus(p.stock, p.reorderLevel) },
        ...s.products,
      ],
    }));

  const updateProduct: SAContextValue['updateProduct'] = (id, patch) =>
    setState(s => ({
      ...s,
      products: s.products.map(p => {
        if (p.id !== id) return p;
        const next = { ...p, ...patch };
        const archived = next.status === 'archived';
        return { ...next, status: stockStatus(next.stock, next.reorderLevel, archived) };
      }),
    }));

  const restockProduct: SAContextValue['restockProduct'] = (id, qty) =>
    setState(s => ({
      ...s,
      products: s.products.map(p => {
        if (p.id !== id) return p;
        const stock = Math.max(0, p.stock + qty);
        const archived = p.status === 'archived';
        return { ...p, stock, status: stockStatus(stock, p.reorderLevel, archived) };
      }),
    }));

  const archiveProduct: SAContextValue['archiveProduct'] = (id, archived) =>
    setState(s => ({
      ...s,
      products: s.products.map(p =>
        p.id === id ? { ...p, status: archived ? 'archived' : stockStatus(p.stock, p.reorderLevel) } : p),
    }));

  const resolveRefund: SAContextValue['resolveRefund'] = (id, decision) =>
    setState(s => {
      const ref = s.refunds.find(r => r.id === id);
      const resolvedBy = `${actor.name} (${actor.roleId})`;
      return {
        ...s,
        refunds: s.refunds.map(r => (r.id === id ? { ...r, status: decision, resolvedBy } : r)),
        orders: ref
          ? s.orders.map(o => (o.id === ref.orderId
              ? { ...o, status: decision === 'approved' ? 'refunded' : 'paid' }
              : o))
          : s.orders,
      };
    });

  const addDiscount: SAContextValue['addDiscount'] = (d) =>
    setState(s => ({ ...s, discounts: [{ ...d, id: newSeqId('DSC-', s.discounts), uses: 0 }, ...s.discounts] }));

  const updateDiscount: SAContextValue['updateDiscount'] = (id, patch) =>
    setState(s => ({ ...s, discounts: s.discounts.map(d => (d.id === id ? { ...d, ...patch } : d)) }));

  const deleteDiscount: SAContextValue['deleteDiscount'] = (id) =>
    setState(s => ({ ...s, discounts: s.discounts.filter(d => d.id !== id) }));

  const toggleDiscount: SAContextValue['toggleDiscount'] = (id) =>
    setState(s => ({ ...s, discounts: s.discounts.map(d => (d.id === id ? { ...d, active: !d.active } : d)) }));

  const addElection: SAContextValue['addElection'] = (e) =>
    setState(s => {
      let id = '';
      do { id = 'EL-' + Math.floor(100000 + Math.random() * 899999); }
      while (s.elections.some(x => x.id === id));
      return { ...s, elections: [{ id, ...e }, ...s.elections] };
    });

  const updateElection: SAContextValue['updateElection'] = (id, e) =>
    setState(s => ({ ...s, elections: s.elections.map(x => (x.id === id ? { id, ...e } : x)) }));

  const deleteElection: SAContextValue['deleteElection'] = (id) =>
    setState(s => ({
      ...s,
      elections: s.elections.filter(x => x.id !== id),
      parties: s.parties.map(p =>
        p.elections.includes(id) ? { ...p, elections: p.elections.filter(e => e !== id) } : p,
      ),
    }));

  const newPartyId = (existing: PartyItem[]) => {
    let id = '';
    do { id = 'PTY-' + Math.floor(100000 + Math.random() * 899999); }
    while (existing.some(x => x.id === id));
    return id;
  };

  const addParty: SAContextValue['addParty'] = (p) =>
    setState(s => ({ ...s, parties: [{ id: newPartyId(s.parties), ...p }, ...s.parties] }));

  const addPartiesBulk: SAContextValue['addPartiesBulk'] = (ps) =>
    setState(s => {
      const added: PartyItem[] = [];
      for (const p of ps) added.push({ id: newPartyId([...s.parties, ...added]), ...p });
      return { ...s, parties: [...added, ...s.parties] };
    });

  const updateParty: SAContextValue['updateParty'] = (id, p) =>
    setState(s => ({ ...s, parties: s.parties.map(x => (x.id === id ? { id, ...p } : x)) }));

  const deleteParty: SAContextValue['deleteParty'] = (id) =>
    setState(s => ({ ...s, parties: s.parties.filter(x => x.id !== id) }));

  const newCandidateId = (existing: CandidateItem[]) => {
    let n = existing.length + 1;
    let id = '';
    do { id = 'CN-' + String(n).padStart(3, '0'); n++; }
    while (existing.some(x => x.id === id));
    return id;
  };

  const addCandidate: SAContextValue['addCandidate'] = (c) =>
    setState(s => ({ ...s, candidates: [{ id: newCandidateId(s.candidates), ...c }, ...s.candidates] }));

  const addCandidatesBulk: SAContextValue['addCandidatesBulk'] = (cs) =>
    setState(s => {
      const added: CandidateItem[] = [];
      for (const c of cs) added.push({ id: newCandidateId([...s.candidates, ...added]), ...c });
      return { ...s, candidates: [...added, ...s.candidates] };
    });

  const updateCandidate: SAContextValue['updateCandidate'] = (id, c) =>
    setState(s => ({ ...s, candidates: s.candidates.map(x => (x.id === id ? { id, ...c } : x)) }));

  const deleteCandidate: SAContextValue['deleteCandidate'] = (id) =>
    setState(s => ({ ...s, candidates: s.candidates.filter(x => x.id !== id) }));

  const newSeqId = (prefix: string, existing: { id: string }[]) => {
    let n = existing.length + 1;
    let id = '';
    do { id = prefix + String(n).padStart(3, '0'); n++; }
    while (existing.some(x => x.id === id));
    return id;
  };

  const createGroupChat: SAContextValue['createGroupChat'] = (g) =>
    setState(s => ({
      ...s,
      groupChats: [{ id: newSeqId('GC-', s.groupChats), unread: 0, lastMessage: 'just now', messages: [], ...g }, ...s.groupChats],
    }));

  const updateGroupChat: SAContextValue['updateGroupChat'] = (id, g) =>
    setState(s => ({
      ...s,
      groupChats: s.groupChats.map(x => (x.id === id ? { ...x, ...g } : x)),
    }));

  const deleteGroupChat: SAContextValue['deleteGroupChat'] = (id) =>
    setState(s => ({ ...s, groupChats: s.groupChats.filter(x => x.id !== id) }));

  const nextCommSeq = (s: SAState) => {
    let max = 0;
    s.groupChats.forEach(g => g.messages.forEach(m => { if ((m.seq ?? 0) > max) max = m.seq ?? 0; }));
    s.broadcasts.forEach(b => { if ((b.seq ?? 0) > max) max = b.seq ?? 0; });
    return max + 1;
  };

  const sendGroupMessage: SAContextValue['sendGroupMessage'] = (groupId, body, kind = 'message', channel) =>
    setState(s => {
      const seq = nextCommSeq(s);
      return {
        ...s,
        groupChats: s.groupChats.map(x => {
          if (x.id !== groupId) return x;
          const msg: GroupMessage = {
            id: newSeqId('GM-', x.messages), sender: actor.name, body, when: 'just now', kind, channel, seq,
          };
          return { ...x, messages: [...x.messages, msg], lastMessage: 'just now', unread: 0 };
        }),
      };
    });

  const addBroadcast: SAContextValue['addBroadcast'] = (b) =>
    setState(s => ({ ...s, broadcasts: [{ ...b, id: newSeqId('BC-', s.broadcasts), seq: nextCommSeq(s) }, ...s.broadcasts] }));

  const addTask: SAContextValue['addTask'] = (t) =>
    setState(s => ({ ...s, tasks: [{ ...t, id: newSeqId('TK-', s.tasks) }, ...s.tasks] }));

  const updateTask: SAContextValue['updateTask'] = (id, t) =>
    setState(s => ({ ...s, tasks: s.tasks.map(x => (x.id === id ? { ...t, id } : x)) }));

  const deleteTask: SAContextValue['deleteTask'] = (id) =>
    setState(s => ({ ...s, tasks: s.tasks.filter(x => x.id !== id) }));

  const addNotification: SAContextValue['addNotification'] = (n) =>
    setState(s => ({ ...s, notifications: [{ ...n, id: newSeqId('NT-', s.notifications) }, ...s.notifications] }));

  const updateNotification: SAContextValue['updateNotification'] = (id, n) =>
    setState(s => ({ ...s, notifications: s.notifications.map(x => (x.id === id ? { ...n, id } : x)) }));

  const deleteNotification: SAContextValue['deleteNotification'] = (id) =>
    setState(s => ({ ...s, notifications: s.notifications.filter(x => x.id !== id) }));

  const replyTicket: SAContextValue['replyTicket'] = (id, body, status) =>
    setState(s => ({
      ...s,
      tickets: s.tickets.map(t => {
        if (t.id !== id) return t;
        const reply: TicketReply = {
          id: newSeqId('TR-', t.replies), author: actor.name, role: 'admin', body, when: 'just now',
        };
        return { ...t, replies: [...t.replies, reply], updated: 'just now', status: status ?? t.status };
      }),
    }));

  const setTicketStatus: SAContextValue['setTicketStatus'] = (id, status) =>
    setState(s => ({ ...s, tickets: s.tickets.map(t => (t.id === id ? { ...t, status, updated: 'just now' } : t)) }));

  const resolveRequest: SAContextValue['resolveRequest'] = (id, decision) =>
    setState(s => ({ ...s, requests: s.requests.map(r => (r.id === id ? { ...r, status: decision } : r)) }));

  const setUserStatus: SAContextValue['setUserStatus'] = (id, status) =>
    setState(s => ({ ...s, userStatus: { ...s.userStatus, [id]: status } }));

  const value: SAContextValue = {
    ...state, access, setAccess, resetOverrides, resetAllState, log,
    setPayoutStatus, updatePayout, bulkUpdatePayouts, setResultStatus, setSubmissionStatus, setPuResultStatus,
    setDonationStatus, updateAdoption, addGateway, updateGateway, deleteGateway, toggleGateway,
    setOrderStatus, updateOrder,
    addProduct, updateProduct, restockProduct, archiveProduct,
    resolveRefund, addDiscount, updateDiscount, deleteDiscount, toggleDiscount,
    addElection, updateElection, deleteElection,
    addParty, addPartiesBulk, updateParty, deleteParty,
    addCandidate, addCandidatesBulk, updateCandidate, deleteCandidate,
    createGroupChat, updateGroupChat, deleteGroupChat, sendGroupMessage, addBroadcast,
    addTask, updateTask, deleteTask,
    addNotification, updateNotification, deleteNotification,
    replyTicket, setTicketStatus,
    resolveRequest, setUserStatus,
  };

  return (
    <ActorContext.Provider value={actor}>
      <SAContext.Provider value={value}>{children}</SAContext.Provider>
    </ActorContext.Provider>
  );
}

export function useSuperAdmin() {
  const ctx = useContext(SAContext);
  if (!ctx) throw new Error('useSuperAdmin must be used within SuperAdminProvider');
  return ctx;
}
