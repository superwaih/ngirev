'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { recordDonation } from '@/data/communityLedger';
import CryptoPayModal from './CryptoPayModal';
import { NIGERIAN_STATES, DIASPORA_COUNTRIES } from '@/data/locations';
import {
  Heart, CheckCircle2, Loader2, Sparkles, CreditCard, Smartphone, ArrowRight,
  HandCoins, UserCheck, X, Bitcoin,
} from 'lucide-react';

const naira = (n: number) => '₦' + Math.round(n).toLocaleString('en-NG');
/* Estimated ₦/$ rate for diaspora donations — keep in lockstep with the
   Polling Units page and the public Donations page. */
const NGN_PER_USD = 1_530;
const usd = (n: number) => '$' + (n / NGN_PER_USD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ALLOC_COLORS = {
  stipend: '#16a34a',
  platform: '#3b82f6',
  verification: '#8b5cf6',
  most: '#64748b',
} as const;

const PAY_METHODS = [
  { id: 'paystack', name: 'Paystack', desc: 'Card · Bank · USSD', color: '#0BA4DB', icon: CreditCard },
  { id: 'flutterwave', name: 'Flutterwave', desc: 'Card · Transfer', color: '#f5a623', icon: Smartphone },
  { id: 'stripe', name: 'Stripe', desc: 'Card · Apple Pay · Google Pay', color: '#635BFF', icon: CreditCard },
  { id: 'btcpay', name: 'BTCPay Server', desc: 'Bitcoin · Lightning', color: '#51B13E', icon: Bitcoin },
  { id: 'nowpayments', name: 'NOWPayments', desc: 'Crypto · 300+ coins', color: '#0A84FF', icon: Bitcoin },
  { id: 'moonpay', name: 'MoonPay', desc: 'Card → crypto on-ramp', color: '#7D00FF', icon: CreditCard },
] as const;

export type Allocation = 'stipend' | 'platform' | 'verification' | 'most';

const ALLOC: { id: Allocation; label: string; color: string }[] = [
  { id: 'stipend', label: 'Reporter Stipends', color: ALLOC_COLORS.stipend },
  { id: 'platform', label: 'Platform & Tech', color: ALLOC_COLORS.platform },
  { id: 'verification', label: 'Verification', color: ALLOC_COLORS.verification },
  { id: 'most', label: 'Where needed most', color: ALLOC_COLORS.most },
];

interface DonateComposerProps {
  stipend: number;
  /**
   * 'redirect' — public visitors: picking an amount routes them to sign up as a
   * subscriber before any donation is completed.
   * 'complete' — signed-in subscriber dashboard: the donation is completed here.
   */
  mode: 'redirect' | 'complete';
  initialAmount?: number;
  initialAllocation?: Allocation;
}

export default function DonateComposer({ stipend, mode, initialAmount, initialAllocation }: DonateComposerProps) {
  const router = useRouter();

  const PRESETS = [
    { amount: stipend, label: '1 Reporter', sub: `${naira(stipend)} · one stipend` },
    { amount: stipend * 5, label: '1 Polling Unit', sub: `${naira(stipend * 5)} · full PU (5)` },
    { amount: stipend * 50, label: '10 Polling Units', sub: `${naira(stipend * 50)} · 50 reporters` },
  ];

  const validInitial = initialAmount && initialAmount > 0 ? initialAmount : undefined;
  const [amount, setAmount] = useState(validInitial ?? stipend * 5);
  /* On the dashboard ('complete' mode) the presets are hidden, so any incoming
     amount seeds the custom field directly. */
  const [custom, setCustom] = useState(
    validInitial && (mode === 'complete' || !PRESETS.some(p => p.amount === validInitial)) ? String(validInitial) : '',
  );
  const [allocation, setAllocation] = useState<Allocation>(initialAllocation ?? 'stipend');
  const [method, setMethod] = useState<string>('paystack');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [diaspora, setDiaspora] = useState(false);
  const [stipendPrompt, setStipendPrompt] = useState(false);
  const [cryptoOpen, setCryptoOpen] = useState<'nowpayments' | 'moonpay' | null>(null);
  /* Receipt details — admin-only, never displayed publicly. Collected only in
     'complete' mode; the public 'redirect' card collects them on /donate. */
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorLocation, setDonorLocation] = useState('');
  const [detailsError, setDetailsError] = useState('');

  /* Amounts are tracked in naira; diaspora mode converts the display to USD
     and interprets the custom field as US dollars. */
  const customNum = Number(custom.replace(/\D/g, '')) || 0;
  const effective = custom ? (diaspora ? customNum * NGN_PER_USD : customNum) : mode === 'complete' ? 0 : amount;
  const reporters = Math.floor(effective / stipend);
  const fmtAmt = (n: number) => (diaspora ? usd(n) : naira(n));

  const submit = useCallback(() => {
    if (effective <= 0) return;
    if (mode === 'redirect') {
      /* Public visitors complete their gift on the "Donate to the platform"
         page — no sign-up required. */
      const params = new URLSearchParams({
        tab: 'donate',
        amount: String(effective),
        allocation,
      });
      router.push(`/donate?${params.toString()}`);
      return;
    }
    /* Reporter stipends are funded through adoption — direct the subscriber to
       Find Reporters instead of completing a generic donation. */
    if (allocation === 'stipend') {
      setStipendPrompt(true);
      return;
    }
    /* Receipt details are required so the admin team can send the payment receipt. */
    if (!donorName.trim() || !donorEmail.trim() || !donorLocation.trim()) {
      setDetailsError(`Please fill in your name, email and ${diaspora ? 'country of residence' : 'state'} so we can send your receipt.`);
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(donorEmail.trim())) {
      setDetailsError('Please enter a valid email address for your receipt.');
      return;
    }
    setDetailsError('');
    /* NOWPayments / MoonPay → provider-aware crypto checkout pop-up. Confirmed
       crypto gifts fold into the community ledger via the crypto pipeline, so
       we must NOT also call recordDonation here. */
    if (method === 'nowpayments' || method === 'moonpay') {
      setCryptoOpen(method);
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setDone(true);
      recordDonation({
        amount: effective, method, allocation,
        donorName: donorName.trim(), donorEmail: donorEmail.trim(), donorLocation: donorLocation.trim(), diaspora,
      });
    }, 1400);
  }, [effective, mode, allocation, method, router, donorName, donorEmail, donorLocation, diaspora]);

  if (done) {
    return (
      <div className="card p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-glow flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={28} className="text-accent" />
        </div>
        <h3 className="font-display text-lg font-bold text-primary">Thank you! 💚</h3>
        <p className="text-sm text-secondary mt-2 leading-relaxed">
          Your gift of <span className="font-bold text-primary">{fmtAmt(effective)}</span>{diaspora && <span className="text-muted"> (≈ {naira(effective)})</span>} {reporters > 0 && <>sponsors <span className="font-bold text-accent">{reporters} eyewitness reporter{reporters > 1 ? 's' : ''}</span> </>}
          and brings the 2027 election closer to full coverage.
        </p>
        <p className="text-[11px] text-muted mt-3">A receipt has been sent. Payment simulated for this demo.</p>
        <button onClick={() => { setDone(false); setCustom(''); setDonorName(''); setDonorEmail(''); setDonorLocation(''); setDetailsError(''); }} className="btn-secondary mt-5 text-sm w-full justify-center">
          Make another donation
        </button>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-9 h-9 rounded-xl bg-glow flex items-center justify-center"><Heart size={17} className="text-accent" /></span>
        <div>
          <h3 className="font-display text-base font-bold text-primary leading-tight">Make a Donation</h3>
          <p className="text-[11px] text-muted">
            {mode === 'redirect'
              ? 'Choose an amount — complete your gift in seconds, no sign-up needed'
              : 'Fuel transparent elections in minutes'}
          </p>
        </div>
      </div>

      {/* receipt details — only when completing the donation here; the public
          'redirect' card collects them on the Donate page. Admin-only, never
          displayed publicly. */}
      {mode === 'complete' && (
        <>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Your details <span className="text-accent normal-case tracking-normal">(for your payment receipt)</span></p>
          <div className="grid grid-cols-1 gap-2 mb-2">
            <input value={donorName} onChange={e => { setDonorName(e.target.value); setDetailsError(''); }} disabled={submitting}
              placeholder="Full name" className="w-full px-3 py-2.5 rounded-xl bg-surface border border-default text-sm text-primary placeholder:text-muted focus:border-accent outline-none" />
            <input value={donorEmail} onChange={e => { setDonorEmail(e.target.value); setDetailsError(''); }} disabled={submitting}
              type="email" placeholder="Email address" className="w-full px-3 py-2.5 rounded-xl bg-surface border border-default text-sm text-primary placeholder:text-muted focus:border-accent outline-none" />
            <select value={donorLocation} onChange={e => { setDonorLocation(e.target.value); setDetailsError(''); }} disabled={submitting}
              className={`w-full px-3 py-2.5 rounded-xl bg-surface border border-default text-sm focus:border-accent outline-none appearance-none cursor-pointer ${donorLocation ? 'text-primary' : 'text-muted'}`}>
              <option value="" disabled>{diaspora ? 'Select country of residence' : 'Select state (in Nigeria)'}</option>
              {(diaspora ? DIASPORA_COUNTRIES : NIGERIAN_STATES).map(l => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          {detailsError && <p className="text-xs font-semibold text-red-500 mb-2">{detailsError}</p>}
          <p className="text-[10px] text-muted leading-snug mb-3">
            Used only to send your receipt of payment — never displayed publicly.
          </p>
        </>
      )}

      {/* diaspora option — only when completing the donation here */}
      {mode === 'complete' && (
        <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mb-3 cursor-pointer hover:bg-dim/50 transition-colors">
          <input type="checkbox" checked={diaspora} disabled={submitting} onChange={e => { setDiaspora(e.target.checked); setCustom(''); setDonorLocation(''); setDetailsError(''); }}
            className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
          <span>
            <span className="text-sm font-bold text-primary block">I&apos;m donating from the diaspora</span>
            <span className="text-[11px] text-muted leading-snug block mt-0.5">Tick this to complete your donation in US Dollars ($). Estimated rate: $1 ≈ ₦{NGN_PER_USD.toLocaleString('en-NG')}.</span>
          </span>
        </label>
      )}

      {/* presets — hidden on the dashboard, where only a custom amount is entered */}
      {mode !== 'complete' && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {PRESETS.map(p => {
            const active = !custom && amount === p.amount;
            return (
              <button key={p.label} onClick={() => { setAmount(p.amount); setCustom(''); }}
                className={`rounded-xl border p-2.5 text-left transition-all ${active ? 'border-accent bg-accent/5' : 'border-default hover:border-accent/40'}`}>
                <p className="text-xs font-bold text-primary">{p.label}</p>
                <p className="text-[10px] text-muted mt-0.5 leading-tight">{diaspora ? p.sub.replace(naira(p.amount), usd(p.amount)) : p.sub}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* custom */}
      <div className="mb-4">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-4 text-center text-sm leading-none text-muted font-bold font-data pointer-events-none">{diaspora ? '$' : '₦'}</span>
          <input
            inputMode="numeric" value={custom}
            onChange={e => setCustom(e.target.value.replace(/\D/g, ''))}
            placeholder={diaspora ? 'Enter a custom amount in $ USD' : 'Enter a custom amount'}
            className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-surface border border-default text-sm font-data text-primary focus:border-accent outline-none"
          />
        </div>
        {diaspora && custom && customNum > 0 && (
          <p className="text-[10px] text-muted mt-1 text-right">≈ {naira(effective)} at the estimated rate</p>
        )}
      </div>

      {/* allocation */}
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Allocate to</p>
      <div className="grid grid-cols-2 gap-2 mb-4">
        {ALLOC.map(a => (
          <button key={a.id} onClick={() => { setAllocation(a.id); if (a.id === 'stipend' && mode === 'complete') setStipendPrompt(true); }}
            className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${allocation === a.id ? 'border-accent bg-accent/5' : 'border-default hover:border-accent/40'}`}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: a.color }} />
            <span className="text-[11px] font-semibold text-secondary">{a.label}</span>
          </button>
        ))}
      </div>

      {/* payment method — only when completing the donation */}
      {mode === 'complete' && (
        <>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Payment method</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {PAY_METHODS.map(m => {
              const active = method === m.id;
              return (
                <button key={m.id} onClick={() => setMethod(m.id)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-all ${active ? 'border-accent bg-accent/5' : 'border-default hover:border-accent/40'}`}>
                  <m.icon size={16} style={{ color: m.color }} className="shrink-0" />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold text-primary truncate">{m.name}</span>
                    <span className="block text-[9px] text-muted truncate">{m.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {reporters > 0 && (
        <div className="flex items-center gap-2 rounded-xl bg-glow px-3 py-2 mb-3">
          <Sparkles size={14} className="text-accent shrink-0" />
          <p className="text-[11px] text-secondary">
            Sponsors <span className="font-bold text-accent">{reporters} eyewitness reporter{reporters > 1 ? 's' : ''}</span> on the field.
          </p>
        </div>
      )}

      <button onClick={submit} disabled={submitting || effective <= 0}
        className="btn-primary w-full justify-center text-sm gap-2 disabled:opacity-60">
        {mode === 'redirect'
          ? <>Continue to donate {effective > 0 ? naira(effective) : ''} <ArrowRight size={15} /></>
          : submitting
            ? <><Loader2 size={16} className="animate-spin" /> Processing…</>
            : <><Heart size={15} /> Donate {effective > 0 ? fmtAmt(effective) : ''}</>}
      </button>
      {cryptoOpen && (
        <CryptoPayModal
          amountNgn={effective}
          provider={cryptoOpen}
          initialName={donorName.trim()}
          initialEmail={donorEmail.trim()}
          location={donorLocation.trim() ? `${donorLocation.trim()}${diaspora ? ' (diaspora)' : ', Nigeria'}` : undefined}
          onClose={() => setCryptoOpen(null)}
          onConfirmed={() => setDone(true)} /* keep the modal open so the user can view receipt & certificate */
        />
      )}
      {mode === 'complete' && diaspora && effective > 0 && (
        <p className="text-[10px] text-muted text-center mt-1.5">≈ {naira(effective)} at the estimated rate</p>
      )}
      <p className="text-[10px] text-muted text-center mt-2.5">
        {mode === 'redirect'
          ? '🔒 Donations are completed on the Donate to the platform page — no sign-up required'
          : '🔒 Secure checkout · Payment simulated for this demo'}
      </p>

      {/* Reporter Stipends → adopt directly prompt */}
      {stipendPrompt && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setStipendPrompt(false)} />
          <div role="dialog" aria-modal="true"
            className="relative w-full sm:max-w-lg bg-card border border-default rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[88vh] sm:max-h-[85vh]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-dim">
              <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2"><HandCoins size={18} style={{ color: 'var(--accent)' }} /> Fund Reporter Stipends</h3>
              <button onClick={() => setStipendPrompt(false)} className="w-9 h-9 rounded-lg grid place-items-center hover:bg-dim text-muted" aria-label="Close"><X size={18} /></button>
            </div>
            <div className="px-6 py-8 text-center overflow-y-auto">
              <div className="w-16 h-16 rounded-full bg-accent/10 grid place-items-center mx-auto mb-5"><UserCheck size={30} style={{ color: 'var(--accent)' }} /></div>
              <p className="text-sm text-secondary max-w-sm mx-auto leading-relaxed mb-2">
                Reporter stipends are funded directly through adoption. Please go to the{' '}
                <strong className="text-primary">Find Reporters</strong> section to pick a polling unit, choose the eyewitness reporters you want to back, and complete your transaction there.
              </p>
              <p className="text-xs text-muted max-w-sm mx-auto mb-7">Each adoption funds a {naira(stipend)} field stipend for a specific reporter on election day.</p>
              <button onClick={() => { setStipendPrompt(false); router.push('/subscriber/polling-units'); }} className="btn-primary inline-flex items-center gap-1.5">
                Click to Continue <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
