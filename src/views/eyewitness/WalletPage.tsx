'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Wallet, Coins, TrendingUp, ArrowUpRight, ArrowDownLeft,
  ClipboardList, BarChart3, Eye, AlertTriangle, Sparkles,
  Building2, Check, X, Info, ShieldCheck, ChevronRight, Banknote, Gift,
  Loader2, RefreshCw,
} from 'lucide-react';
import ResultNotifications from './ResultNotifications';

/* ─── Economy config ──────────────────────────────────────────────────────── */
const POINT_RATE = 15;   // ₦ per point
const MIN_REDEMPTION = 100; // minimum points to redeem

const naira = (pts: number) => `₦${(pts * POINT_RATE).toLocaleString('en-NG')}`;
const fmtPts = (n: number) => `${n.toLocaleString('en-NG')} pts`;

/* ─── API types ───────────────────────────────────────────────────────────── */
interface WalletData {
  available: number;
  lifetime: number;
  withdrawn: number;
  pending: number;
  minWithdrawal?: number;
  payoutDestination?: {
    bankName?: string;
    accountMasked?: string;
    accountName?: string;
    verified?: boolean;
  } | null;
  earnings?: EarningCategory[];
  transactions?: Transaction[];
}

interface EarningCategory {
  label: string;
  desc?: string;
  count: number;
  points: number;
  color?: string;
  iconKey?: string;
}

type TxType = 'earn' | 'payout';
interface Transaction {
  id: string;
  type: TxType;
  title: string;
  detail: string;
  date: string;
  points: number;
  status: 'completed' | 'pending';
}

class EyewitnessSignInRequired extends Error {}

/* ─── Fetch wallet for the current authenticated reporter ────────────────── */
async function fetchWallet(): Promise<WalletData> {
  const res = await fetch('/api/trusted-results/wallet', { credentials: 'include' });
  if (res.status === 401) {
    throw new EyewitnessSignInRequired('Sign in with an approved eyewitness account to view this wallet.');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `HTTP ${res.status}`);
  }
  const data = await res.json();
  return (data?.wallet ?? data) as WalletData;
}

/* ─── Earning icon map ────────────────────────────────────────────────────── */
const ICON_MAP: Record<string, React.ElementType> = {
  pu_results:   ClipboardList,
  election:     BarChart3,
  eyewitness:   Eye,
  incident:     AlertTriangle,
  bonus:        Sparkles,
  referral:     Gift,
};

function earningIcon(cat: EarningCategory): React.ElementType {
  if (cat.iconKey && ICON_MAP[cat.iconKey]) return ICON_MAP[cat.iconKey];
  const lbl = cat.label.toLowerCase();
  if (lbl.includes('pu') || lbl.includes('result')) return ClipboardList;
  if (lbl.includes('election')) return BarChart3;
  if (lbl.includes('eyewitness')) return Eye;
  if (lbl.includes('incident')) return AlertTriangle;
  if (lbl.includes('bonus') || lbl.includes('verif')) return Sparkles;
  if (lbl.includes('referral')) return Gift;
  return Coins;
}

/* ─── Stat pill ───────────────────────────────────────────────────────────── */
function StatPill({ icon: Icon, label, value, sub, color }: {
  icon: React.ElementType; label: string; value: string; sub: string; color: string;
}) {
  return (
    <div className="card rounded-2xl p-4">
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}18` }}>
          <Icon size={15} style={{ color }} />
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</span>
      </div>
      <p className="font-display text-xl font-bold text-primary leading-none">{value}</p>
      <p className="text-[11px] text-muted mt-1.5">{sub}</p>
    </div>
  );
}

/* ─── Loading skeleton ────────────────────────────────────────────────────── */
function WalletSkeleton() {
  return (
    <div className="min-h-full bg-page" aria-label="Loading wallet">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-dim animate-pulse" />
          <div>
            <div className="h-6 w-32 rounded-lg bg-dim animate-pulse mb-2" />
            <div className="h-3 w-56 rounded-lg bg-dim animate-pulse" />
          </div>
        </div>
        <div className="flex items-center justify-center py-20 gap-3 text-muted">
          <Loader2 size={22} className="animate-spin" />
          <span className="text-sm font-medium">Loading wallet…</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Error state ─────────────────────────────────────────────────────────── */
function WalletError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="min-h-full bg-page">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0">
            <Wallet size={20} className="text-accent" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-primary leading-none">Wallet</h1>
            <p className="text-[11px] sm:text-sm text-muted mt-1.5">Earn points for your election reports and cash them out</p>
          </div>
        </div>
        <div className="card rounded-2xl p-8 text-center max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={24} className="text-red-500" />
          </div>
          <h2 className="font-display text-lg font-bold text-primary">Could not load wallet</h2>
          <p className="text-sm text-muted mt-2 leading-relaxed break-all">{message}</p>
          <button onClick={onRetry}
            className="mt-5 btn-primary px-6 py-2.5 justify-center text-sm font-bold inline-flex items-center gap-2">
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Empty state ─────────────────────────────────────────────────────────── */
function WalletEmpty() {
  return (
    <div className="card rounded-2xl p-8 text-center">
      <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
        <Coins size={24} className="text-accent" />
      </div>
      <h2 className="font-display text-base font-bold text-primary">No wallet activity yet</h2>
      <p className="text-sm text-muted mt-2 leading-relaxed">
        Start submitting verified reports to earn points.
      </p>
    </div>
  );
}

/* ─── Payout modal ────────────────────────────────────────────────────────── */
interface PayoutModalProps {
  available: number;
  minWithdrawal: number;
  payoutDestination: WalletData['payoutDestination'];
  onClose: () => void;
}

function PayoutModal({ available, minWithdrawal, payoutDestination, onClose }: PayoutModalProps) {
  const [amount, setAmount] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const value = parseInt(amount || '0', 10);
  const tooLow = value > 0 && value < minWithdrawal;
  const tooHigh = value > available;
  const invalid = value <= 0 || tooLow || tooHigh;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (invalid) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/trusted-results/redemptions', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points: value }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(text || `Request failed (${res.status})`);
      }
      setDone(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const hasDest = !!payoutDestination;
  const maskedAcct = payoutDestination?.accountMasked ?? null;
  const bankName = payoutDestination?.bankName ?? null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50" onClick={onClose} />
      <div
        className="fixed inset-x-0 bottom-0 sm:inset-0 sm:m-auto z-50 sm:h-fit sm:max-w-md w-full
                    rounded-t-3xl sm:rounded-3xl border border-default overflow-hidden"
        style={{ background: 'var(--bg-card)', animation: 'walletPop 0.22s cubic-bezier(0.16,1,0.3,1) both' }}>

        {done ? (
          <div className="px-6 py-10 text-center">
            <div className="w-16 h-16 rounded-full bg-accent/12 flex items-center justify-center mx-auto mb-4">
              <Check size={30} className="text-accent" />
            </div>
            <h3 className="font-display text-xl font-bold text-primary">Payout Requested</h3>
            <p className="text-sm text-muted mt-2 leading-relaxed">
              Your request for <strong className="text-primary">{naira(value)}</strong> ({fmtPts(value)}) has been
              submitted and will be processed manually by our admin team.
            </p>
            <p className="text-xs text-muted mt-3 leading-relaxed px-4">
              Processing times vary. We will notify you when the payment has been sent.
              Contact support if you have questions.
            </p>
            <button onClick={onClose}
              className="btn-primary w-full py-3 justify-center text-sm font-bold mt-6">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-default">
              <h3 className="font-display text-lg font-bold text-primary">Request Payout</h3>
              <button type="button" onClick={onClose} className="nav-icon-btn"><X size={16} /></button>
            </div>

            <div className="px-6 py-5 space-y-5">
              {/* Destination */}
              {hasDest ? (
                <div className="flex items-center gap-3 p-3.5 rounded-xl bg-dim border border-default">
                  <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
                    <Building2 size={17} className="text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Sending to</p>
                    {bankName && <p className="text-sm font-semibold text-primary truncate">{bankName}</p>}
                    {maskedAcct && <p className="text-xs text-muted font-mono">{maskedAcct}</p>}
                  </div>
                  {payoutDestination?.verified && <ShieldCheck size={16} className="text-accent shrink-0" />}
                </div>
              ) : (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/20">
                  <AlertTriangle size={14} className="text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-muted leading-relaxed">
                    No bank details are collected here. An administrator will handle approved cash-out requests manually.
                  </p>
                </div>
              )}

              {/* Amount */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-muted">Amount to withdraw (points)</label>
                  <button type="button" onClick={() => setAmount(String(available))}
                    className="text-[11px] font-bold text-accent hover:underline">
                    Max {fmtPts(available)}
                  </button>
                </div>
                <div className="relative">
                  <Coins size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    type="number" inputMode="numeric" value={amount}
                    onChange={e => setAmount(e.target.value)}
                    placeholder="0"
                    className={`input-field pl-9 ${(tooLow || tooHigh) ? 'border-red-500 focus:border-red-500' : ''}`}
                  />
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-xs text-muted">≈ <strong className="text-primary">{naira(value || 0)}</strong></span>
                  <span className="text-[11px] text-muted">Min {fmtPts(minWithdrawal)}</span>
                </div>
                {tooLow && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <AlertTriangle size={11} /> Minimum payout is {fmtPts(minWithdrawal)}
                  </p>
                )}
                {tooHigh && (
                  <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                    <AlertTriangle size={11} /> Exceeds available balance
                  </p>
                )}
              </div>

              {/* Notice */}
              <div className="p-3.5 rounded-xl bg-accent/4 border border-default flex items-start gap-2.5">
                <Info size={13} className="text-accent shrink-0 mt-0.5" />
                <p className="text-xs text-muted leading-relaxed">
                  Payouts are reviewed and processed manually by our admin team.
                  Processing times vary — we will notify you when your payment has been sent.
                  To update your payout account, go to Settings.
                </p>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-500/8 border border-red-500/20 flex items-start gap-2">
                  <AlertTriangle size={13} className="text-red-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">{submitError}</p>
                </div>
              )}
            </div>

            <div className="px-6 pb-6">
              <button
                type="submit"
                disabled={invalid || submitting}
                className={`btn-primary w-full py-3 justify-center text-sm font-bold ${(invalid || submitting || !hasDest) ? 'opacity-40 cursor-not-allowed' : ''}`}>
                {submitting
                  ? <><Loader2 size={15} className="animate-spin" /> Submitting…</>
                  : <><Banknote size={16} /> Request {value > 0 ? naira(value) : 'Payout'}</>
                }
              </button>
            </div>
            <div className="h-[env(safe-area-inset-bottom,0px)] sm:hidden" />
          </form>
        )}
      </div>

      <style>{`
        @keyframes walletPop {
          from { transform: translateY(24px); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </>
  );
}

/* ─── Wallet Page ─────────────────────────────────────────────────────────── */
type PageState =
  | { status: 'loading' }
  | { status: 'unauthorised'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ok'; data: WalletData };

export default function WalletPage() {
  const router = useRouter();
  const pathname = usePathname() ?? '/eyewitness/wallet';
  const [pageState, setPageState] = useState<PageState>({ status: 'loading' });
  const [payoutOpen, setPayoutOpen] = useState(false);

  async function load() {
    setPageState({ status: 'loading' });
    try {
      const data = await fetchWallet();
      setPageState({ status: 'ok', data });
    } catch (err) {
      if (err instanceof EyewitnessSignInRequired) {
        setPageState({ status: 'unauthorised', message: err.message });
        return;
      }
      setPageState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (pageState.status === 'loading') return <WalletSkeleton />;
  if (pageState.status === 'unauthorised') {
    return (
      <div className="min-h-full bg-page px-4 py-12">
        <div className="card rounded-2xl p-7 max-w-md mx-auto text-center">
          <ShieldCheck size={28} className="text-accent mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-primary">Eyewitness sign-in required</h1>
          <p className="text-sm text-muted mt-2">{pageState.message}</p>
          <button
            type="button"
            className="btn-primary mt-5"
            onClick={() => router.push(pathname.replace(/\/wallet$/, '/pu-results'))}
          >
            Go to secure sign in
          </button>
        </div>
      </div>
    );
  }
  if (pageState.status === 'error') return <WalletError message={pageState.message} onRetry={load} />;

  const { data } = pageState;
  const available = data.available ?? 0;
  const lifetime  = data.lifetime  ?? 0;
  const withdrawn = data.withdrawn ?? 0;
  const pending   = data.pending   ?? 0;
  const minWithdrawal = data.minWithdrawal ?? MIN_REDEMPTION;
  const earnings  = data.earnings  ?? [];
  const transactions = data.transactions ?? [];
  const maxEarn = earnings.length > 0 ? Math.max(...earnings.map(e => e.points)) : 1;

  const settingsBase = pathname.replace(/\/wallet$/, '');

  return (
    <div className="min-h-full bg-page">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

        {/* Heading */}
        <div className="flex items-center gap-3 mb-4 sm:mb-6">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0">
            <Wallet size={20} className="text-accent" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-primary leading-none">Wallet</h1>
            <p className="text-[11px] sm:text-sm text-muted mt-1.5">Earn points for your election reports and cash them out</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">

          {/* ── Left column ── */}
          <div className="lg:col-span-2 flex flex-col gap-5 lg:gap-6">

            {/* Balance hero */}
            <div className="rounded-3xl p-6 sm:p-7 relative overflow-hidden text-white shadow-card"
              style={{ background: 'linear-gradient(135deg, var(--accent-hi) 0%, var(--accent) 65%)' }}>
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10" />
              <div className="absolute -bottom-16 -left-8 w-44 h-44 rounded-full bg-white/5" />

              <div className="relative">
                <div className="flex items-center gap-2 text-white/80 text-xs font-semibold uppercase tracking-widest">
                  <Coins size={14} /> Available Balance
                </div>
                <div className="flex items-end gap-3 mt-3 flex-wrap">
                  <span className="font-display text-4xl sm:text-5xl font-black leading-none">
                    {available.toLocaleString('en-NG')}
                  </span>
                  <span className="text-base sm:text-lg font-bold text-white/90 mb-0.5">points</span>
                </div>
                <p className="text-white/90 text-xs sm:text-sm font-semibold mt-2">
                  ≈ {naira(available)}{' '}
                  <span className="text-white/60 font-normal">· ₦{POINT_RATE} per point</span>
                </p>

                <div className="flex items-center gap-2 sm:gap-3 mt-5 sm:mt-6">
                  <button
                    onClick={() => setPayoutOpen(true)}
                    disabled={available < minWithdrawal}
                    className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 min-h-[40px] rounded-xl bg-white text-accent text-sm font-bold shadow-sm
                               hover:bg-white/90 active:scale-95 transition-all ${available < minWithdrawal ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <Banknote size={16} /> Request Payout
                  </button>
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 backdrop-blur">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    <span className="text-xs font-semibold">Earning active</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Stat row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              <StatPill icon={TrendingUp}    label="Lifetime"  value={fmtPts(lifetime)}  sub={`≈ ${naira(lifetime)} earned`}   color="#16a34a" />
              <StatPill icon={ArrowUpRight}  label="Withdrawn" value={fmtPts(withdrawn)} sub={`≈ ${naira(withdrawn)} paid out`} color="#4169E1" />
              <StatPill icon={ArrowDownLeft} label="Pending"   value={fmtPts(pending)}
                sub={pending === 0 ? 'No pending requests' : 'In processing'} color="#f59e0b" />
            </div>

            {/* Earnings breakdown */}
            {earnings.length > 0 ? (
              <div className="card rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-default flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-primary">How you earned</h2>
                    <p className="text-xs text-muted mt-0.5">Points from your election monitoring activity</p>
                  </div>
                  <Coins size={18} className="text-accent shrink-0" />
                </div>
                <div className="divide-y divide-dim">
                  {earnings.map(e => {
                    const Icon = earningIcon(e);
                    const color = e.color ?? '#4169E1';
                    return (
                      <div key={e.label} className="flex items-center gap-3 sm:gap-4 px-5 sm:px-6 py-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ background: `${color}18` }}>
                          <Icon size={17} style={{ color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-primary truncate">{e.label}</p>
                            <p className="font-display text-sm font-bold text-primary shrink-0">
                              +{e.points.toLocaleString('en-NG')}
                            </p>
                          </div>
                          <p className="text-xs text-muted truncate mt-0.5">
                            {e.count} submission{e.count !== 1 ? 's' : ''}
                            {e.desc ? ` · ${e.desc}` : ''}
                          </p>
                          <div className="h-1.5 rounded-full bg-dim overflow-hidden mt-2">
                            <div className="h-full rounded-full"
                              style={{ width: `${(e.points / maxEarn) * 100}%`, background: color }} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <WalletEmpty />
            )}

            {/* Transactions */}
            {transactions.length > 0 && (
              <div className="card rounded-2xl overflow-hidden">
                <div className="px-5 sm:px-6 py-4 border-b border-default">
                  <h2 className="font-display text-lg font-bold text-primary">Recent activity</h2>
                  <p className="text-xs text-muted mt-0.5">Earnings and payouts — immutable ledger</p>
                </div>
                <div className="divide-y divide-dim">
                  {transactions.map(t => {
                    const isEarn = t.type === 'earn';
                    return (
                      <div key={t.id} className="flex items-center gap-3 sm:gap-4 px-5 sm:px-6 py-3.5">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isEarn ? 'bg-accent/12' : 'bg-blue-500/12'}`}>
                          {isEarn
                            ? <ArrowDownLeft size={16} className="text-accent" />
                            : <ArrowUpRight  size={16} className="text-blue-500" />
                          }
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary truncate">{t.title}</p>
                          <p className="text-xs text-muted truncate">{t.detail} · {t.date}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={`font-display text-sm font-bold ${isEarn ? 'text-accent' : 'text-primary'}`}>
                            {isEarn ? '+' : '−'}{t.points.toLocaleString('en-NG')}
                          </p>
                          {!isEarn && (
                            <p className="text-[10px] text-muted">{naira(t.points)}</p>
                          )}
                          {t.status === 'pending' && (
                            <span className="text-[9px] font-bold uppercase tracking-wide text-amber-500">pending</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* ── Right column ── */}
          <div className="flex flex-col gap-5 lg:gap-6">

            {/* Result Notifications panel */}
            <ResultNotifications />

            {/* Payout account */}
            <div className="card rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg font-bold text-primary">Payout Account</h2>
                {data.payoutDestination?.verified && (
                  <span className="badge-green text-[10px]">Verified</span>
                )}
              </div>

              {data.payoutDestination ? (
                <div className="rounded-2xl p-5 text-white relative overflow-hidden"
                  style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
                  <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/5" />
                  <div className="flex items-center justify-between relative">
                    <Building2 size={20} className="text-white/80" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">Bank</span>
                  </div>
                  {data.payoutDestination.accountMasked && (
                    <p className="font-mono text-lg tracking-[0.2em] mt-6 relative">
                      {data.payoutDestination.accountMasked}
                    </p>
                  )}
                  <div className="flex items-end justify-between mt-4 relative">
                    <div>
                      {data.payoutDestination.accountName && (
                        <>
                          <p className="text-[9px] uppercase tracking-widest text-white/50">Account Name</p>
                          <p className="text-sm font-semibold">{data.payoutDestination.accountName}</p>
                        </>
                      )}
                    </div>
                    {data.payoutDestination.bankName && (
                      <p className="text-xs font-semibold text-white/80">{data.payoutDestination.bankName}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl p-5 bg-dim border border-dashed border-default text-center">
                  <Building2 size={22} className="mx-auto text-muted mb-2 opacity-50" />
                  <p className="text-sm text-muted">No payout account on file</p>
                  <p className="text-xs text-muted mt-1 leading-relaxed">
                    Cash-out requests are reviewed and arranged manually after approval.
                  </p>
                </div>
              )}

              <p className="text-xs text-muted leading-relaxed mt-4">
                {data.payoutDestination
                  ? 'This is the account registered for your payouts.'
                  : 'Provide a bank account to receive your points as cash.'}
              </p>
              <button
                onClick={() => router.push(`${settingsBase}/settings?tab=account`)}
                className="w-full mt-3 flex items-center justify-between px-4 py-3 rounded-xl bg-dim border border-default
                           text-sm font-semibold text-secondary hover:bg-glow transition-colors">
                <span>{data.payoutDestination ? 'Update in Settings' : 'Add Account in Settings'}</span>
                <ChevronRight size={15} className="text-muted" />
              </button>
            </div>

            {/* Quick payout CTA */}
            <div className="card rounded-2xl p-5 sm:p-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-3">
                <Banknote size={22} className="text-accent" />
              </div>
              <h3 className="font-display text-base font-bold text-primary">Ready to cash out?</h3>
              <p className="text-xs text-muted mt-1.5 leading-relaxed">
                You have <strong className="text-primary">{fmtPts(available)}</strong> ({naira(available)}) available to withdraw.
              </p>
              <button
                onClick={() => setPayoutOpen(true)}
                disabled={available < minWithdrawal}
                className={`btn-primary w-full py-3 justify-center text-sm font-bold mt-4 ${available < minWithdrawal ? 'opacity-50 cursor-not-allowed' : ''}`}>
                Request Payout
              </button>
              <p className="text-[11px] text-muted mt-2.5">
                Minimum {fmtPts(minWithdrawal)} · processed manually by admin
              </p>
            </div>

            {/* How points work */}
            <div className="card rounded-2xl p-5 sm:p-6">
              <h3 className="font-display text-base font-bold text-primary mb-3">How points work</h3>
              <ul className="space-y-3">
                {[
                  { icon: ClipboardList, text: 'Submit verified results from your polling unit' },
                  { icon: BarChart3,     text: 'Upload collation & election result sheets' },
                  { icon: Eye,           text: 'File GPS-verified eyewitness reports' },
                  { icon: Sparkles,      text: 'Earn bonuses for accuracy & consistency' },
                ].map((r, i) => {
                  const Icon = r.icon;
                  return (
                    <li key={i} className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                        <Icon size={14} className="text-accent" />
                      </div>
                      <p className="text-xs text-secondary leading-relaxed pt-0.5">{r.text}</p>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-4 pt-4 border-t border-default flex items-center justify-between">
                <span className="text-xs text-muted">Conversion rate</span>
                <span className="text-sm font-bold text-primary">1 pt = ₦{POINT_RATE}</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {payoutOpen && (
        <PayoutModal
          available={available}
          minWithdrawal={minWithdrawal}
          payoutDestination={data.payoutDestination}
          onClose={() => setPayoutOpen(false)}
        />
      )}
    </div>
  );
}
