'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  HandCoins, CreditCard, RefreshCcw, Clock, CheckCircle2, Inbox, Filter,
  KeyRound, ShieldCheck, Receipt, X, Bitcoin, Repeat, EyeOff, Download, type LucideIcon,
} from 'lucide-react';
import {
  getAllCryptoDonations, currencyById, fmtCrypto, shortHash,
  SEED_CRYPTO_DONATIONS, PROVIDER_META, providerOf, reconcilePendingCryptoDonations,
  type CryptoDonationRecord,
} from '@/data/cryptoDonations';
import {
  onCommunityChange, getLocalPlatformDonations, getLocalBulkSponsorships, getLocalAdoptionPayments,
  type DonationRecord, type BulkSponsorshipRecord, type AdoptionPayment,
} from '@/data/communityLedger';
import {
  PageHeader, SectionCard, Pill, StatGrid, EmptyState, SearchInput, DemoNote, Avatar, type Stat,
} from '@/components/super-admin/ui';
import { GatewayManager, SelectFilter, ThCell, TdCell, methodIcon } from '@/components/super-admin/gateways';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira, type DonationItem, type DonationStatus } from '@/data/superAdminMock';

/* ─── meta ──────────────────────────────────────────────────────────────── */
const STATUS_META: Record<DonationStatus, { label: string; cls: string }> = {
  settled:            { label: 'Completed',       cls: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' },
  pending:            { label: 'Pending',         cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25' },
  'refund-requested': { label: 'Refund requested', cls: 'bg-orange-500/12 text-orange-600 dark:text-orange-400 border border-orange-500/25' },
  'refund-approved':  { label: 'Refund approved',  cls: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25' },
  refunded:           { label: 'Refunded',        cls: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25' },
};

type Tab = 'donations' | 'requests' | 'processed' | 'crypto' | 'gateways';

/* ─── view ──────────────────────────────────────────────────────────────── */
export default function DonationsView() {
  const { donations, gateways, setDonationStatus, log } = useSuperAdmin();

  const [tab, setTab] = useState<Tab>('donations');
  const [query, setQuery] = useState('');
  const [methodF, setMethodF] = useState('all');
  const [statusF, setStatusF] = useState('all');

  /* Live platform donations placed on the public Donate page (this browser).
     Their receipt details (name, email, state/country) are admin-only — the
     public ledger never shows them, even for anonymous gifts. */
  const [localDons, setLocalDons] = useState<DonationRecord[]>([]);
  const [localBulk, setLocalBulk] = useState<BulkSponsorshipRecord[]>([]);
  const [localAdoptions, setLocalAdoptions] = useState<AdoptionPayment[]>([]);
  useEffect(() => {
    const load = () => {
      setLocalDons(getLocalPlatformDonations());
      setLocalBulk(getLocalBulkSponsorships());
      setLocalAdoptions(getLocalAdoptionPayments());
    };
    load();
    return onCommunityChange(load);
  }, []);

  const allDonations = useMemo<DonationItem[]>(() => {
    const mapped: DonationItem[] = localDons
      /* Crypto gifts already appear in the Crypto donations tab with full detail. */
      .filter(d => !String(d.method).startsWith('crypto'))
      .map(d => ({
        id: d.id,
        donor: d.donorName || 'Supporter',
        donorType: d.anonymous ? 'Anonymous' : 'Individual',
        email: d.donorEmail || 'not provided',
        amount: d.amount,
        method: d.method,
        purpose: d.message || (d.allocation ? `Allocation: ${d.allocation}` : 'General Donation'),
        status: 'settled',
        date: d.date,
        locale: d.diaspora ? 'Diaspora' : 'Local',
        state: d.diaspora ? undefined : d.donorLocation,
        country: d.diaspora ? d.donorLocation : undefined,
      } as DonationItem));
    const mappedBulk: DonationItem[] = localBulk.map(b => ({
      id: b.id,
      donor: b.donorName || 'Supporter',
      donorType: b.anonymous ? 'Anonymous' : 'Individual',
      email: b.donorEmail || 'not provided',
      amount: b.amount,
      method: b.method,
      purpose: `Bulk sponsorship — ${b.name} (${b.reporters.toLocaleString('en-NG')} reporters)`,
      status: 'settled',
      date: b.date,
      locale: b.diaspora ? 'Diaspora' : 'Local',
      state: b.diaspora ? undefined : b.donorLocation,
      country: b.diaspora ? b.donorLocation : undefined,
    } as DonationItem));
    const mappedAdoptions: DonationItem[] = localAdoptions.map(a => ({
      id: a.id,
      donor: a.donorName || 'Supporter',
      donorType: a.anonymous ? 'Anonymous' : 'Individual',
      email: a.donorEmail || 'not provided',
      amount: a.amount,
      method: a.method,
      purpose: `Reporter adoption (${a.reporters} reporter${a.reporters > 1 ? 's' : ''})`,
      status: 'settled',
      date: a.date,
      locale: a.diaspora ? 'Diaspora' : 'Local',
      state: a.diaspora ? undefined : a.donorLocation,
      country: a.diaspora ? a.donorLocation : undefined,
    } as DonationItem));
    const live = [...mapped, ...mappedBulk, ...mappedAdoptions].sort((a, b) => (b.id > a.id ? 1 : -1));
    return [...live, ...donations];
  }, [localDons, localBulk, localAdoptions, donations]);

  /* Ids of merged live rows — refund workflow only exists for the managed
     (context) collection, so hide the Refund action on these. */
  const localIds = useMemo(
    () => new Set([...localDons.map(d => d.id), ...localBulk.map(b => b.id), ...localAdoptions.map(a => a.id)]),
    [localDons, localBulk, localAdoptions],
  );

  const methods = useMemo(
    () => Array.from(new Set(allDonations.map(d => d.method))).sort(),
    [allDonations],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDonations.filter(d => {
      if (q && !(d.donor.toLowerCase().includes(q) || d.email.toLowerCase().includes(q) || d.purpose.toLowerCase().includes(q) || d.id.toLowerCase().includes(q))) return false;
      if (methodF !== 'all' && d.method !== methodF) return false;
      if (statusF !== 'all' && d.status !== statusF) return false;
      return true;
    });
  }, [allDonations, query, methodF, statusF]);

  const refundRequests = useMemo(() => donations.filter(d => d.status === 'refund-requested'), [donations]);
  const refundProcessed = useMemo(
    () => donations.filter(d => d.status === 'refund-approved' || d.status === 'refunded'),
    [donations],
  );

  const totalRaised = allDonations.filter(d => d.status === 'settled').reduce((s, d) => s + d.amount, 0);

  const stats: Stat[] = [
    { icon: HandCoins, label: 'Total raised', value: naira(totalRaised), color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Receipt, label: 'Transactions', value: allDonations.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: RefreshCcw, label: 'Refund requests', value: refundRequests.length, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { icon: ShieldCheck, label: 'Active gateways', value: gateways.filter(g => g.status === 'active').length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
  ];

  /* ── refund lifecycle actions ── */
  function approveRefund(d: DonationItem) {
    setDonationStatus(d.id, 'refund-approved');
    log('donation:refund', `Approved refund request ${d.id} · ${naira(d.amount)} → ${d.donor}`, true);
  }
  function declineRefund(d: DonationItem) {
    setDonationStatus(d.id, 'settled');
    log('donation:refund', `Declined refund request ${d.id} · ${d.donor} (kept as completed)`);
  }
  function completeRefund(d: DonationItem) {
    setDonationStatus(d.id, 'refunded');
    log('donation:refund', `Refund completed ${d.id} · ${naira(d.amount)} returned to ${d.donor}`, true);
  }
  function requestRefund(d: DonationItem) {
    setDonationStatus(d.id, 'refund-requested');
    log('donation:refund', `Admin opened refund on ${d.id} · ${d.donor}`);
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1180px] mx-auto">
      <PageHeader icon={HandCoins} title="Donation Management"
        subtitle="Track every contribution, process refunds & manage payment gateways across all channels" />

      <DemoNote>
        Simulated donation desk. See all donations across every payment method &amp; donor, process refunds back
        to donors, review &amp; approve refund requests, and add, edit or remove local &amp; international payment
        gateways (Paystack, Flutterwave, Stripe, PayPal, Google&nbsp;Pay, Apple&nbsp;Pay, Crypto &amp; more) including
        their API security keys. Changes persist locally on this device.
      </DemoNote>

      <StatGrid stats={stats} cols={4} />

      {/* tabs */}
      <div className="flex flex-wrap gap-1 my-5 p-1 rounded-xl bg-dim/60 border border-default w-fit">
        {([
          ['donations', 'All donations', Receipt],
          ['requests', `Refund requests${refundRequests.length ? ` (${refundRequests.length})` : ''}`, RefreshCcw],
          ['processed', 'Approved & completed', CheckCircle2],
          ['crypto', 'Crypto donations', Bitcoin],
          ['gateways', 'Payment gateways', CreditCard],
        ] as [Tab, string, LucideIcon][]).map(([id, label, Icon]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all ${tab === id ? 'bg-page text-primary shadow-sm' : 'text-muted hover:text-secondary'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ── ALL DONATIONS ───────────────────────────────────────────── */}
      {tab === 'donations' && (
        <>
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="flex-1 min-w-[200px]"><SearchInput value={query} onChange={setQuery} placeholder="Search donor, email, purpose…" /></div>
            <SelectFilter icon={CreditCard} value={methodF} onChange={setMethodF}
              options={[{ v: 'all', label: 'All payment methods' }, ...methods.map(m => ({ v: m, label: m }))]} />
            <SelectFilter icon={Filter} value={statusF} onChange={setStatusF}
              options={[{ v: 'all', label: 'All statuses' }, ...(Object.keys(STATUS_META) as DonationStatus[]).map(s => ({ v: s, label: STATUS_META[s].label }))]} />
          </div>

          <SectionCard noPad title="All donations" subtitle={`${filtered.length} of ${allDonations.length} contributions across every channel · receipt details are admin-only`}>
            {filtered.length === 0 ? (
              <div className="p-5"><EmptyState icon={Inbox} title="No donations match" sub="Try clearing a filter or search term." /></div>
            ) : (
              <>
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-default text-left">
                        <ThCell>Donor</ThCell><ThCell>Amount</ThCell><ThCell>Method</ThCell>
                        <ThCell className="hidden md:table-cell">Purpose</ThCell><ThCell>Status</ThCell>
                        <ThCell className="hidden sm:table-cell">Date</ThCell><ThCell className="text-right">Action</ThCell>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dim">
                      {filtered.map(d => {
                        const Icon = methodIcon(d.method);
                        return (
                          <tr key={d.id} className="hover:bg-dim/40">
                            <TdCell>
                              <div className="flex items-center gap-2.5">
                                <Avatar name={d.donor} size={34} />
                                <div className="min-w-0">
                                  <p className="font-semibold text-primary leading-tight truncate">{d.donor}</p>
                                  <p className="text-[11px] text-muted truncate">{d.donorType} · {d.id}</p>
                                  <p className="text-[11px] text-muted truncate">{d.email}{(d.state || d.country) ? ` · ${d.state ?? d.country}${d.country ? ' (diaspora)' : ''}` : ''}</p>
                                </div>
                              </div>
                            </TdCell>
                            <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(d.amount)}</TdCell>
                            <TdCell><span className="inline-flex items-center gap-1.5 text-xs text-secondary whitespace-nowrap"><Icon size={14} className="text-muted" />{d.method}</span></TdCell>
                            <TdCell className="hidden md:table-cell text-xs text-secondary">{d.purpose}</TdCell>
                            <TdCell><Pill cls={STATUS_META[d.status].cls}>{STATUS_META[d.status].label}</Pill></TdCell>
                            <TdCell className="hidden sm:table-cell text-xs whitespace-nowrap">{d.date}</TdCell>
                            <TdCell className="text-right">
                              {localIds.has(d.id)
                                ? <span className="text-sm sm:text-xs text-muted" title="Live donation from the public Donate page — refunds are handled via the payment gateway">Live</span>
                                : d.status === 'settled'
                                ? <button onClick={() => requestRefund(d)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><RefreshCcw size={13} /> Refund</button>
                                : d.status === 'refund-requested'
                                  ? <button onClick={() => setTab('requests')} className="text-sm sm:text-xs font-semibold text-orange-500 hover:underline whitespace-nowrap min-h-[40px] px-2 sm:min-h-0 sm:px-0">Review request</button>
                                  : <span className="text-sm sm:text-xs text-muted">—</span>}
                            </TdCell>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="lg:hidden divide-y divide-dim">
                  {filtered.map(d => {
                    const Icon = methodIcon(d.method);
                    return (
                      <div key={d.id} className="p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar name={d.donor} size={34} />
                            <div className="min-w-0">
                              <p className="font-semibold text-primary truncate">{d.donor}</p>
                              <p className="text-[11px] text-muted truncate">{d.donorType} · {d.id}</p>
                              <p className="text-[11px] text-muted truncate">{d.email}{(d.state || d.country) ? ` · ${d.state ?? d.country}${d.country ? ' (diaspora)' : ''}` : ''}</p>
                            </div>
                          </div>
                          <span className="font-data font-bold text-primary">{naira(d.amount)}</span>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="inline-flex items-center gap-1.5 text-xs text-secondary whitespace-nowrap"><Icon size={14} className="text-muted" />{d.method}</span>
                          <Pill cls={STATUS_META[d.status].cls}>{STATUS_META[d.status].label}</Pill>
                        </div>
                        <div className="flex items-center justify-between mt-1 text-sm sm:text-xs">
                          <span className="text-muted">{d.date}</span>
                          {localIds.has(d.id)
                            ? <span className="text-sm sm:text-xs text-muted">Live</span>
                            : d.status === 'settled'
                            ? <button onClick={() => requestRefund(d)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><RefreshCcw size={13} /> Refund</button>
                            : d.status === 'refund-requested'
                              ? <button onClick={() => setTab('requests')} className="text-sm sm:text-xs font-semibold text-orange-500 hover:underline whitespace-nowrap min-h-[40px] px-2 sm:min-h-0 sm:px-0">Review request</button>
                              : <span className="text-sm sm:text-xs text-muted">—</span>}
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

      {/* ── REFUND REQUESTS ─────────────────────────────────────────── */}
      {tab === 'requests' && (
        <SectionCard noPad title="Refund requests" subtitle="Review each request and approve it for payout, or decline">
          {refundRequests.length === 0 ? (
            <div className="p-5"><EmptyState icon={RefreshCcw} title="No pending refund requests" sub="When a donor asks for a refund it appears here for review." /></div>
          ) : (
            <div className="divide-y divide-dim">
              {refundRequests.map(d => (
                <div key={d.id} className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3">
                      <Avatar name={d.donor} size={40} />
                      <div className="min-w-0">
                        <p className="font-bold text-primary leading-tight">{d.donor} <span className="font-normal text-muted text-xs">· {d.donorType}</span></p>
                        <p className="text-[11px] text-muted truncate">{d.email} · {d.id}</p>
                      </div>
                    </div>
                    <p className="text-sm text-secondary leading-snug mt-3 rounded-xl border border-default bg-page/50 px-3.5 py-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted block mb-1">Reason from {d.refundRequestedBy ?? d.donor}</span>
                      {d.refundReason ?? 'No reason provided.'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                      <Pill cls={STATUS_META[d.status].cls}>{STATUS_META[d.status].label}</Pill>
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted"><CreditCard size={12} /> {d.method}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Clock size={12} /> {d.date}</span>
                    </div>
                  </div>
                  <div className="sm:w-56 shrink-0 flex sm:flex-col items-stretch justify-start gap-2">
                    <div className="rounded-xl border border-default bg-dim/40 px-3.5 py-2.5 text-center sm:text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Refund amount</p>
                      <p className="font-data font-bold text-lg text-primary leading-tight">{naira(d.amount)}</p>
                    </div>
                    <button onClick={() => approveRefund(d)} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 text-sm w-full"><KeyRound size={15} /> Approve refund</button>
                    <button onClick={() => declineRefund(d)} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 text-sm w-full"><X size={15} /> Decline</button>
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
          subtitle="Approved refunds awaiting payout, plus refunds already returned to donors">
          {refundProcessed.length === 0 ? (
            <div className="p-5"><EmptyState icon={CheckCircle2} title="No approved or completed refunds yet" sub="Refunds you approve will appear here until they are marked complete." /></div>
          ) : (
            <>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-default text-left">
                      <ThCell>Donor</ThCell><ThCell>Amount</ThCell><ThCell className="hidden sm:table-cell">Method</ThCell>
                      <ThCell>Status</ThCell><ThCell className="hidden md:table-cell">Date</ThCell><ThCell className="text-right">Action</ThCell>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dim">
                    {refundProcessed.map(d => (
                      <tr key={d.id} className="hover:bg-dim/40">
                        <TdCell>
                          <p className="font-semibold text-primary leading-tight">{d.donor}</p>
                          <p className="text-[11px] text-muted">{d.id}</p>
                        </TdCell>
                        <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(d.amount)}</TdCell>
                        <TdCell className="hidden sm:table-cell text-xs">{d.method}</TdCell>
                        <TdCell><Pill cls={STATUS_META[d.status].cls}>{STATUS_META[d.status].label}</Pill></TdCell>
                        <TdCell className="hidden md:table-cell text-xs whitespace-nowrap">{d.date}</TdCell>
                        <TdCell className="text-right">
                          {d.status === 'refund-approved'
                            ? <button onClick={() => completeRefund(d)} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><CheckCircle2 size={13} /> Mark complete</button>
                            : <span className="inline-flex items-center gap-1 text-sm sm:text-xs font-semibold text-blue-500 whitespace-nowrap"><CheckCircle2 size={13} /> Returned</span>}
                        </TdCell>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="lg:hidden divide-y divide-dim">
                {refundProcessed.map(d => (
                  <div key={d.id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-primary">{d.donor}</p>
                        <p className="text-[11px] text-muted">{d.id}</p>
                      </div>
                      <span className="font-data font-bold text-primary">{naira(d.amount)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-secondary">{d.method}</span>
                      <Pill cls={STATUS_META[d.status].cls}>{STATUS_META[d.status].label}</Pill>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-sm sm:text-xs">
                      <span className="text-muted">{d.date}</span>
                      {d.status === 'refund-approved'
                        ? <button onClick={() => completeRefund(d)} className="btn-primary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs whitespace-nowrap"><CheckCircle2 size={13} /> Mark complete</button>
                        : <span className="inline-flex items-center gap-1 text-sm sm:text-xs font-semibold text-blue-500 whitespace-nowrap"><CheckCircle2 size={13} /> Returned</span>}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </SectionCard>
      )}

      {/* ── CRYPTO DONATIONS (NOWPayments) ──────────────────────────── */}
      {tab === 'crypto' && <CryptoDonationsPanel />}

      {/* ── PAYMENT GATEWAYS ────────────────────────────────────────── */}
      {tab === 'gateways' && (
        <GatewayManager subtitle="Set up & manage the local and international gateways that collect donations, plus their API keys" />
      )}
    </div>
  );
}

/* ─── Crypto donations analytics & reporting (NOWPayments demo pipeline) ── */
function CryptoDonationsPanel() {
  // SSR-safe: render seeds first, layer browser records after mount.
  const [records, setRecords] = useState<CryptoDonationRecord[]>(SEED_CRYPTO_DONATIONS);
  useEffect(() => {
    /* Drop abandoned `waiting` invoices before the admin ledger renders. */
    reconcilePendingCryptoDonations();
    const load = () => setRecords(getAllCryptoDonations());
    load();
    return onCommunityChange(load);
  }, []);

  const confirmed = records.filter(r => r.status === 'confirmed');
  const totalNgn = confirmed.reduce((s, r) => s + r.amountNgn, 0);
  const recurring = confirmed.filter(r => r.frequency === 'monthly');
  const anonymous = confirmed.filter(r => r.anonymous);

  /* per-currency breakdown */
  const byCurrency = useMemo(() => {
    const m = new Map<string, { ngn: number; count: number }>();
    confirmed.forEach(r => {
      const e = m.get(r.currency) ?? { ngn: 0, count: 0 };
      e.ngn += r.amountNgn; e.count += 1;
      m.set(r.currency, e);
    });
    return Array.from(m.entries())
      .map(([id, v]) => ({ cur: currencyById(id), ...v }))
      .sort((a, b) => b.ngn - a.ngn);
  }, [confirmed]);
  const maxNgn = byCurrency[0]?.ngn || 1;

  const stats: Stat[] = [
    { icon: Bitcoin, label: 'Crypto raised (confirmed)', value: naira(totalNgn), color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Receipt, label: 'Confirmed transactions', value: confirmed.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Repeat, label: 'Recurring monthly donors', value: recurring.length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
    { icon: EyeOff, label: 'Anonymous gifts', value: anonymous.length, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  ];

  function exportCsv() {
    const rows = [
      ['id', 'donor', 'email', 'location', 'anonymous', 'purpose', 'frequency', 'amount_ngn', 'crypto_amount', 'currency', 'provider', 'pay_address', 'tx_hash', 'status', 'confirmations', 'date'],
      ...records.map(r => [
        r.id, r.donor, r.email ?? '', r.location ?? '', String(r.anonymous), r.purpose ?? '', r.frequency, String(r.amountNgn),
        String(r.cryptoAmount), currencyById(r.currency).symbol, PROVIDER_META[providerOf(r)].name, r.payAddress, r.txHash, r.status,
        String(r.confirmations), r.date,
      ]),
    ];
    const csv = rows.map(row => row.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'crypto-donations.csv'; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <DemoNote>
        NOWPayments &amp; MoonPay crypto pipeline (simulated). Donations placed on the public Donate page appear here after
        webhook-style confirmation, and every confirmed gift is published to the public&nbsp;
        <a href="/transparency" className="font-semibold text-accent hover:underline">Transparency Ledger</a> with its transaction hash.
      </DemoNote>

      <StatGrid stats={stats} cols={4} />

      {/* currency breakdown */}
      <SectionCard title="Raised by cryptocurrency" subtitle="Confirmed donations only" >
        <div className="space-y-3">
          {byCurrency.map(({ cur, ngn, count }) => (
            <div key={cur.id} className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full grid place-items-center text-[9px] font-black text-white shrink-0" style={{ background: cur.color }}>{cur.symbol[0]}</span>
              <span className="w-14 text-xs font-bold text-primary shrink-0">{cur.symbol}</span>
              <div className="flex-1 h-2.5 rounded-full bg-dim overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${Math.max(4, Math.round((ngn / maxNgn) * 100))}%`, background: cur.color }} />
              </div>
              <span className="w-32 text-right font-data text-xs font-bold text-primary shrink-0">{naira(ngn)}</span>
              <span className="w-14 text-right text-[11px] text-muted shrink-0">{count} txn{count === 1 ? '' : 's'}</span>
            </div>
          ))}
          {byCurrency.length === 0 && <EmptyState icon={Bitcoin} title="No confirmed crypto donations yet" sub="Confirmed donations will appear here." />}
        </div>
      </SectionCard>

      <div className="h-5" />

      <SectionCard noPad title="All crypto donations" subtitle={`${records.length} transactions · confirmed gifts publish to the Transparency Ledger`}
        actions={<button onClick={exportCsv} className="btn-secondary !py-1.5 !px-2.5 text-xs whitespace-nowrap"><Download size={13} /> Export CSV</button>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="border-b border-default text-left">
                <ThCell>Donor</ThCell><ThCell>Amount</ThCell><ThCell>Crypto</ThCell>
                <ThCell>Via</ThCell><ThCell>Tx hash</ThCell><ThCell>Status</ThCell><ThCell>Date</ThCell>
              </tr>
            </thead>
            <tbody className="divide-y divide-dim">
              {records.map(r => {
                const cur = currencyById(r.currency);
                return (
                  <tr key={r.id} className="hover:bg-dim/40">
                    <TdCell>
                      <div className="min-w-0">
                        <p className="font-semibold text-primary leading-tight flex items-center gap-1.5">
                          {r.anonymous && <EyeOff size={12} className="text-muted" />}{r.donor}
                          {r.frequency === 'monthly' && <span className="rounded-full bg-accent/10 text-accent text-[9px] font-bold uppercase px-1.5 py-0.5">monthly</span>}
                        </p>
                        <p className="text-[11px] text-muted truncate">{r.email ?? 'no email (anonymous)'}{r.location ? ` · ${r.location}` : ''} · {r.id}{r.purpose ? ` · ${r.purpose}` : ''}</p>
                      </div>
                    </TdCell>
                    <TdCell className="font-data font-bold text-primary whitespace-nowrap">{naira(r.amountNgn)}</TdCell>
                    <TdCell className="whitespace-nowrap text-xs text-secondary">{fmtCrypto(r.cryptoAmount, r.currency)} <span className="text-muted">· {cur.network}</span></TdCell>
                    <TdCell>
                      <span className="inline-flex items-center rounded-full border border-default px-2 py-0.5 text-[10px] font-bold whitespace-nowrap"
                        style={{ color: PROVIDER_META[providerOf(r)].color }}>
                        {PROVIDER_META[providerOf(r)].name}
                      </span>
                    </TdCell>
                    <TdCell><span className="font-mono text-[11px] text-secondary" title={r.txHash}>{shortHash(r.txHash)}</span></TdCell>
                    <TdCell>
                      {r.status === 'confirmed'
                        ? <Pill cls="bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25">Confirmed</Pill>
                        : r.status === 'confirming'
                          ? <Pill cls="bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25">Confirming</Pill>
                          : <Pill cls="bg-dim text-muted border border-default">Awaiting payment</Pill>}
                    </TdCell>
                    <TdCell className="text-xs whitespace-nowrap">{r.date}</TdCell>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </>
  );
}
