'use client';

/*
 * CryptoPayModal — NOWPayments (demo) checkout pop-up used by the
 * "Donate to the platform" form. Amount, frequency and anonymity are
 * decided in the form, so this modal only asks for the cryptocurrency
 * (plus receipt details when not anonymous) and then runs the standard
 * invoice → confirming → confirmed flow. Confirmed gifts are recorded in
 * the crypto ledger (which folds into the community/transparency ledgers
 * exactly once) — callers must NOT also record a regular donation.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Bitcoin, Copy, Check, Loader2, CheckCircle2, ExternalLink, X, ArrowRight, Award, Mail, Wallet, CreditCard,
} from 'lucide-react';
import {
  CRYPTO_CURRENCIES, currencyById, toCrypto, fmtCrypto, shortHash,
  genPayAddress, recordCryptoDonation, updateCryptoDonationStatus, reconcilePendingCryptoDonations,
  cancelCryptoDonation, PROVIDER_META, type CryptoDonationRecord, type CryptoProvider, type CryptoFulfillment,
} from '@/data/cryptoDonations';
import { CertificateModal } from './CryptoDonateSection';

const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

type Step = 'form' | 'invoice' | 'confirming' | 'done';

export default function CryptoPayModal({ amountNgn, monthly = false, anonymous = false, provider = 'nowpayments', initialName, initialEmail, location, purpose, foldToLedger, fulfillment, onClose, onConfirmed }: {
  amountNgn: number;
  monthly?: boolean;
  anonymous?: boolean;
  /** Checkout provider — NOWPayments (pay from a wallet) or MoonPay (card → crypto on-ramp). */
  provider?: CryptoProvider;
  /** Receipt details collected by the donate form — pre-fill the modal fields. */
  initialName?: string;
  initialEmail?: string;
  /** Donor location (admin-only, for receipt delivery) — stored on the record, never shown publicly. */
  location?: string;
  /** What the payment funds (e.g. "Reporter adoption (3 reporters)") — shown on the record. */
  purpose?: string;
  /** Pass false for adoption/bulk payments whose amounts are counted via their own records. */
  foldToLedger?: boolean;
  /** Records to materialize (idempotently) when the payment confirms — survives refreshes. */
  fulfillment?: CryptoFulfillment;
  onClose: () => void;
  onConfirmed?: (record: CryptoDonationRecord) => void;
}) {
  const isMoonPay = provider === 'moonpay';
  const brand = PROVIDER_META[provider].name;
  const [mounted, setMounted] = useState(false);
  const [currency, setCurrency] = useState('btc');
  const [name, setName] = useState(initialName ?? '');
  const [email, setEmail] = useState(initialEmail ?? '');
  const [error, setError] = useState('');

  const [step, setStep] = useState<Step>('form');
  const [record, setRecord] = useState<CryptoDonationRecord | null>(null);
  const [confs, setConfs] = useState(0);
  const [copied, setCopied] = useState<'addr' | 'hash' | null>(null);
  const [certOpen, setCertOpen] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const confirmingRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    reconcilePendingCryptoDonations();
    const t = timers.current;
    return () => { t.forEach(clearTimeout); };
  }, []);

  /* Closing before payment abandons the invoice — remove the `waiting`
     record so the public transparency ledger never lists unpaid invoices. */
  function close() {
    if (step === 'invoice' && record && !confirmingRef.current) cancelCryptoDonation(record.id);
    onClose();
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && step !== 'confirming') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, step, record]);

  const cur = currencyById(currency);
  const cryptoAmt = useMemo(() => toCrypto(amountNgn || 0, currency), [amountNgn, currency]);

  function copy(text: string, which: 'addr' | 'hash') {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(which);
    timers.current.push(setTimeout(() => setCopied(null), 1600));
  }

  function createInvoice() {
    if (!email.trim()) { setError('Enter an email for your receipt.'); return; }
    setError('');
    /* Anonymity controls PUBLIC presentation only (ledger shows "Anonymous") —
       the email is always kept on the record, admin-only, so the team can
       still deliver the payment receipt. */
    const rec = recordCryptoDonation({
      donor: name, email, anonymous,
      frequency: monthly ? 'monthly' : 'one-time',
      amountNgn, currency, provider, location, purpose, foldToLedger, fulfillment,
      payAddress: genPayAddress(currency, Date.now() % 2147483647),
    });
    setRecord(rec);
    setStep('invoice');
  }

  function confirmSent() {
    if (!record || confirmingRef.current) return; // guard double-activation
    confirmingRef.current = true;
    setStep('confirming');
    setConfs(0);
    updateCryptoDonationStatus(record.id, 'confirming', 0);
    [1, 2].forEach(n => timers.current.push(setTimeout(() => setConfs(n), 900 * n)));
    timers.current.push(setTimeout(() => {
      updateCryptoDonationStatus(record.id, 'confirmed', 3);
      setRecord(r => {
        const done = r ? { ...r, status: 'confirmed' as const, confirmations: 3 } : r;
        if (done) onConfirmed?.(done);
        return done;
      });
      setStep('done');
    }, 3100));
  }

  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] grid place-items-center p-4 bg-black/60"
      onClick={() => { if (step !== 'confirming') close(); }}
      role="dialog" aria-modal="true" aria-label="Pay with cryptocurrency">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-page border border-default shadow-2xl"
        onClick={e => e.stopPropagation()}>
        {/* header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-default sticky top-0 bg-page z-10">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-accent">
            {isMoonPay ? <CreditCard size={14} /> : <Bitcoin size={14} />} {brand} checkout (demo)
          </div>
          {step !== 'confirming' && (
            <button onClick={close} className="p-2 rounded-lg text-muted hover:text-primary hover:bg-dim" aria-label="Close"><X size={16} /></button>
          )}
        </div>

        <div className="p-5 sm:p-6">
          {/* ── STEP: choose currency ── */}
          {step === 'form' && (
            <>
              <div className="rounded-xl border border-default bg-dim/40 px-4 py-3 mb-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted">You&apos;re donating</p>
                  <p className="font-display text-xl font-bold text-primary">{naira(amountNgn)}{monthly ? <span className="text-sm font-semibold text-muted"> / month</span> : ''}</p>
                </div>
                <p className="text-sm text-muted text-right">≈ <span className="font-semibold text-secondary">{fmtCrypto(cryptoAmt, currency)}</span><br /><span className="text-[10px]">demo rate{anonymous ? ' · anonymous' : ''}</span></p>
              </div>

              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Cryptocurrency</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-5">
                {CRYPTO_CURRENCIES.map(c => (
                  <button key={c.id} onClick={() => setCurrency(c.id)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${currency === c.id ? 'border-accent bg-accent/5' : 'border-default hover:border-accent/40'}`}>
                    <span className="w-7 h-7 rounded-full grid place-items-center text-[10px] font-black text-white shrink-0" style={{ background: c.color }}>
                      {c.symbol.slice(0, 1)}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[12px] font-bold text-primary truncate">{c.name}</span>
                      <span className="block text-[10px] text-muted truncate">{c.network}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5 mb-1.5">
                {!anonymous && (
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Name shown on ledger (optional)"
                    className="rounded-xl border border-default bg-page px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none" />
                )}
                <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email for receipt & certificate"
                  className={`rounded-xl border border-default bg-page px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none ${anonymous ? 'sm:col-span-2' : ''}`} />
              </div>
              <p className="text-[10px] text-muted mb-4">
                {anonymous
                  ? 'You appear as "Anonymous" on the public ledger — your email is kept admin-only so we can send your receipt.'
                  : 'Your email is never displayed publicly — it is used only for your receipt & certificate.'}
              </p>
              {error && <p className="text-sm font-semibold text-red-500 mb-3">{error}</p>}

              <ul className="space-y-1.5 text-[12px] text-muted mb-5">
                {isMoonPay
                  ? <li className="flex gap-2"><CreditCard size={14} className="text-accent shrink-0 mt-0.5" /> Pay by card, Apple&nbsp;Pay or Google&nbsp;Pay — MoonPay converts your payment to crypto.</li>
                  : null}
                <li className="flex gap-2"><Wallet size={14} className="text-accent shrink-0 mt-0.5" /> Funds settle to a 3-of-5 multisig treasury wallet.</li>
                <li className="flex gap-2"><Mail size={14} className="text-accent shrink-0 mt-0.5" /> Receipt & donation certificate emailed after webhook verification.</li>
              </ul>

              <button onClick={createInvoice}
                className="w-full rounded-xl bg-accent text-white font-bold text-sm py-3 hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
                Continue to payment <ArrowRight size={15} />
              </button>
              <p className="text-[10px] text-muted mt-2.5 text-center">Demo checkout — no real crypto moves.</p>
            </>
          )}

          {/* ── STEP: INVOICE ── */}
          {step === 'invoice' && record && (
            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-accent mb-2">{brand} {isMoonPay ? 'order' : 'invoice'} · {record.id} (demo)</p>
              {isMoonPay ? (
                <>
                  <h3 className="font-display text-lg font-bold text-primary mb-1">Pay {naira(record.amountNgn)} by card</h3>
                  <p className="text-sm text-muted mb-5">MoonPay converts your card payment to <span className="font-semibold text-secondary">{fmtCrypto(record.cryptoAmount, record.currency)}</span> and settles it on the <span className="font-semibold text-secondary">{cur.network}</span> network to the treasury address below.</p>
                </>
              ) : (
                <>
                  <h3 className="font-display text-lg font-bold text-primary mb-1">Send exactly {fmtCrypto(record.cryptoAmount, record.currency)}</h3>
                  <p className="text-sm text-muted mb-5">({naira(record.amountNgn)}) on the <span className="font-semibold text-secondary">{cur.network}</span> network to the treasury address below.</p>
                </>
              )}

              <div className="mx-auto w-36 h-36 rounded-xl border border-default bg-page grid place-items-center mb-4">
                <div className="grid grid-cols-8 gap-[3px]">
                  {Array.from({ length: 64 }).map((_, i) => (
                    <span key={i} className={`w-3 h-3 rounded-[2px] ${(i * 2654435761 >>> 0) % 5 < 2 ? 'bg-primary/80' : 'bg-transparent'}`} />
                  ))}
                </div>
              </div>

              <button onClick={() => copy(record.payAddress, 'addr')}
                className="inline-flex items-center gap-2 rounded-xl border border-default bg-dim/50 px-4 py-2.5 font-mono text-[12px] text-secondary hover:border-accent/40 transition-all mb-6 max-w-full">
                <span className="truncate">{record.payAddress}</span>
                {copied === 'addr' ? <Check size={14} className="text-accent shrink-0" /> : <Copy size={14} className="shrink-0" />}
              </button>

              <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                <button onClick={confirmSent}
                  className="rounded-xl bg-accent text-white font-bold text-sm px-6 py-3 hover:opacity-90 transition-opacity">
                  {isMoonPay ? <>I&apos;ve completed the card payment</> : <>I&apos;ve sent the payment</>}
                </button>
                <button onClick={close} className="rounded-xl border border-default text-secondary font-semibold text-sm px-6 py-3 hover:border-accent/40 transition-all">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* ── STEP: CONFIRMING ── */}
          {step === 'confirming' && record && (
            <div className="max-w-md mx-auto text-center py-6">
              <Loader2 size={34} className="mx-auto text-accent animate-spin mb-4" />
              <h3 className="font-display text-lg font-bold text-primary mb-1">Verifying on-chain payment…</h3>
              <p className="text-sm text-muted mb-4">{brand} webhook received — waiting for network confirmations.</p>
              <div className="rounded-xl border border-default bg-dim/40 px-4 py-3 text-left space-y-1.5">
                <p className="text-[12px] text-muted flex justify-between"><span>Transaction hash</span><span className="font-mono text-secondary">{shortHash(record.txHash)}</span></p>
                <p className="text-[12px] text-muted flex justify-between"><span>Confirmations</span><span className="font-bold text-primary">{confs} / 3</span></p>
              </div>
            </div>
          )}

          {/* ── STEP: DONE ── */}
          {step === 'done' && record && (
            <div className="text-center py-2">
              <CheckCircle2 size={40} className="mx-auto text-accent mb-3" />
              <h3 className="font-display text-xl font-bold text-primary mb-1">Donation confirmed — thank you!</h3>
              <p className="text-sm text-muted mb-5">
                {record.anonymous
                  ? 'Your anonymous gift is now on the public transparency ledger.'
                  : <>A receipt and your donation certificate have been emailed to <span className="font-semibold text-secondary">{record.email}</span> (simulated).</>}
              </p>
              <div className="rounded-xl border border-default bg-dim/40 px-4 py-3 text-left space-y-1.5 mb-6">
                {[
                  ['Reference', record.id],
                  ['Amount', `${naira(record.amountNgn)} · ${fmtCrypto(record.cryptoAmount, record.currency)}`],
                  ['Frequency', record.frequency === 'monthly' ? 'Monthly (recurring)' : 'One-time'],
                  ['Status', `Confirmed · ${record.confirmations} confirmations`],
                ].map(([k, v]) => (
                  <p key={k} className="text-[12px] text-muted flex justify-between gap-4"><span>{k}</span><span className="font-semibold text-secondary text-right">{v}</span></p>
                ))}
                <p className="text-[12px] text-muted flex justify-between gap-4 items-center">
                  <span>Tx hash</span>
                  <button onClick={() => copy(record.txHash, 'hash')} className="font-mono text-secondary inline-flex items-center gap-1.5 hover:text-primary">
                    {shortHash(record.txHash)} {copied === 'hash' ? <Check size={12} className="text-accent" /> : <Copy size={12} />}
                  </button>
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                <button onClick={() => setCertOpen(true)}
                  className="rounded-xl bg-accent text-white font-bold text-sm px-5 py-3 hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2">
                  <Award size={16} /> View donation certificate
                </button>
                <Link href="/transparency"
                  className="rounded-xl border border-default text-secondary font-semibold text-sm px-5 py-3 hover:border-accent/40 transition-all inline-flex items-center justify-center gap-2">
                  Transparency ledger <ExternalLink size={14} />
                </Link>
                <button onClick={onClose} className="rounded-xl border border-default text-secondary font-semibold text-sm px-5 py-3 hover:border-accent/40 transition-all">
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {certOpen && record && <CertificateModal record={record} onClose={() => setCertOpen(false)} />}
    </div>,
    document.body,
  );
}
