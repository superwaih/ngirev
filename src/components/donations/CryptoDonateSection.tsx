'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Bitcoin, Copy, Check, ShieldCheck, Repeat, EyeOff, Award, Landmark, Loader2,
  CheckCircle2, Mail, ExternalLink, X, Printer, ArrowRight, Wallet,
} from 'lucide-react';
import {
  CRYPTO_CURRENCIES, currencyById, toCrypto, fmtCrypto, shortHash,
  genPayAddress, recordCryptoDonation, updateCryptoDonationStatus, reconcilePendingCryptoDonations,
  cancelCryptoDonation, type CryptoDonationRecord, type CryptoFrequency,
} from '@/data/cryptoDonations';

const PRESETS = [50_000, 165_000, 500_000, 1_650_000];
const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

type Step = 'form' | 'invoice' | 'confirming' | 'done';

export default function CryptoDonateSection() {
  /* form state */
  const [amount, setAmount] = useState<number>(165_000);
  const [custom, setCustom] = useState('');
  const [frequency, setFrequency] = useState<CryptoFrequency>('one-time');
  const [currency, setCurrency] = useState('btc');
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  /* flow state */
  const [step, setStep] = useState<Step>('form');
  const [record, setRecord] = useState<CryptoDonationRecord | null>(null);
  const [confs, setConfs] = useState(0);
  const [copied, setCopied] = useState<'addr' | 'hash' | null>(null);
  const [certOpen, setCertOpen] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const confirmingRef = useRef(false);
  useEffect(() => {
    // finalize any donation left mid-confirmation by a refresh/navigation
    reconcilePendingCryptoDonations();
    const t = timers.current;
    return () => { t.forEach(clearTimeout); };
  }, []);

  const effAmount = custom.trim() ? Math.max(0, Math.round(Number(custom.replace(/[^0-9.]/g, '')) || 0)) : amount;
  const cur = currencyById(currency);
  const cryptoAmt = useMemo(() => toCrypto(effAmount || 0, currency), [effAmount, currency]);

  function copy(text: string, which: 'addr' | 'hash') {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(which);
    timers.current.push(setTimeout(() => setCopied(null), 1600));
  }

  function createInvoice() {
    if (!(effAmount > 0)) { setError('Enter a donation amount.'); return; }
    if (!anonymous && !email.trim()) { setError('Enter an email for your receipt, or donate anonymously.'); return; }
    setError('');
    const rec = recordCryptoDonation({
      donor: name, email: anonymous ? undefined : email, anonymous, frequency,
      amountNgn: effAmount, currency,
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
    [1, 2].forEach(n =>
      timers.current.push(setTimeout(() => setConfs(n), 900 * n)),
    );
    timers.current.push(setTimeout(() => {
      updateCryptoDonationStatus(record.id, 'confirmed', 3);
      setRecord(r => (r ? { ...r, status: 'confirmed', confirmations: 3 } : r));
      setStep('done');
    }, 3100));
  }

  function reset() {
    // Abandoning an unpaid invoice removes its `waiting` record so the
    // public transparency ledger never lists unpaid invoices.
    if (record && record.status === 'waiting' && !confirmingRef.current) cancelCryptoDonation(record.id);
    confirmingRef.current = false;
    setStep('form'); setRecord(null); setConfs(0); setCertOpen(false);
  }

  return (
    <section className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pb-14">
      <div className="rounded-2xl border border-default bg-card overflow-hidden">
        {/* header band */}
        <div className="px-5 sm:px-7 pt-6 pb-5 border-b border-default bg-dim/40">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-accent mb-2">
            <Bitcoin size={14} /> Crypto donations · Powered by NOWPayments (demo)
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-primary">Donate with cryptocurrency</h2>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Built for the diaspora — give from any wallet, once or monthly, with optional anonymity.
            Every confirmed gift lands in our multisig treasury and is published with its transaction
            hash on the <Link href="/transparency" className="text-accent font-semibold hover:underline">public transparency ledger</Link>.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            {[
              [ShieldCheck, 'Multisig treasury (3-of-5)'],
              [Repeat, 'One-time & monthly'],
              [EyeOff, 'Anonymous option'],
              [Award, 'Certificate & email receipt'],
              [Landmark, 'On-chain auditable'],
            ].map(([Icon, label]) => {
              const I = Icon as typeof ShieldCheck;
              return (
                <span key={label as string} className="inline-flex items-center gap-1.5 rounded-full border border-default bg-page px-2.5 py-1 text-[11px] font-semibold text-secondary">
                  <I size={12} className="text-accent" /> {label as string}
                </span>
              );
            })}
          </div>
        </div>

        <div className="p-5 sm:p-7">
          {/* ── STEP: FORM ── */}
          {step === 'form' && (
            <div className="grid lg:grid-cols-[1fr_320px] gap-7">
              <div>
                {/* frequency */}
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Frequency</p>
                <div className="inline-flex rounded-xl border border-default p-1 bg-dim/50 mb-5">
                  {(['one-time', 'monthly'] as CryptoFrequency[]).map(f => (
                    <button key={f} onClick={() => setFrequency(f)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${frequency === f ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-secondary'}`}>
                      {f === 'one-time' ? 'Give once' : 'Monthly'}
                    </button>
                  ))}
                </div>

                {/* amount */}
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Amount (₦)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                  {PRESETS.map(p => (
                    <button key={p} onClick={() => { setAmount(p); setCustom(''); }}
                      className={`rounded-xl border px-2 py-2.5 text-sm font-bold transition-all ${!custom && amount === p ? 'border-accent bg-accent/5 text-primary' : 'border-default text-secondary hover:border-accent/40'}`}>
                      {naira(p)}
                    </button>
                  ))}
                </div>
                <input value={custom} onChange={e => setCustom(e.target.value)} inputMode="numeric"
                  placeholder="Custom amount (₦)"
                  className="w-full rounded-xl border border-default bg-page px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none mb-5" />

                {/* currency */}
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

                {/* identity */}
                <label className="flex items-center gap-2.5 rounded-xl border border-default px-3.5 py-2.5 mb-3 cursor-pointer select-none">
                  <input type="checkbox" checked={anonymous} onChange={e => setAnonymous(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4" />
                  <span className="text-sm text-secondary"><span className="font-semibold text-primary">Donate anonymously</span> — your name and email are never published or stored.</span>
                </label>
                {!anonymous && (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <input value={name} onChange={e => setName(e.target.value)} placeholder="Name shown on ledger (optional)"
                      className="rounded-xl border border-default bg-page px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none" />
                    <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="Email for receipt & certificate"
                      className="rounded-xl border border-default bg-page px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none" />
                  </div>
                )}
                {error && <p className="text-sm font-semibold text-red-500 mt-3">{error}</p>}
              </div>

              {/* summary rail */}
              <aside className="rounded-2xl border border-default bg-dim/40 p-5 h-fit">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">You're sending</p>
                <p className="font-display text-2xl font-bold text-primary">{effAmount > 0 ? naira(effAmount) : '—'}</p>
                <p className="text-sm text-muted mb-4">≈ <span className="font-semibold text-secondary">{effAmount > 0 ? fmtCrypto(cryptoAmt, currency) : '—'}</span> · demo rate</p>
                <ul className="space-y-2 text-[12px] text-muted mb-5">
                  <li className="flex gap-2"><Wallet size={14} className="text-accent shrink-0 mt-0.5" /> Funds settle to a 3-of-5 multisig treasury wallet.</li>
                  <li className="flex gap-2"><Mail size={14} className="text-accent shrink-0 mt-0.5" /> Receipt & donation certificate emailed after webhook verification.</li>
                  <li className="flex gap-2"><Landmark size={14} className="text-accent shrink-0 mt-0.5" /> Listed on the public transparency ledger with your tx hash.</li>
                  {frequency === 'monthly' && <li className="flex gap-2"><Repeat size={14} className="text-accent shrink-0 mt-0.5" /> Monthly: we email a fresh invoice each month — cancel anytime.</li>}
                </ul>
                <button onClick={createInvoice}
                  className="w-full rounded-xl bg-accent text-white font-bold text-sm py-3 hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
                  Continue to payment <ArrowRight size={15} />
                </button>
                <p className="text-[10px] text-muted mt-2.5 text-center">Demo checkout — no real crypto moves.</p>
              </aside>
            </div>
          )}

          {/* ── STEP: INVOICE ── */}
          {step === 'invoice' && record && (
            <div className="max-w-xl mx-auto text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-accent mb-2">NOWPayments invoice · {record.id} (demo)</p>
              <h3 className="font-display text-lg font-bold text-primary mb-1">Send exactly {fmtCrypto(record.cryptoAmount, record.currency)}</h3>
              <p className="text-sm text-muted mb-5">({naira(record.amountNgn)}) on the <span className="font-semibold text-secondary">{cur.network}</span> network to the treasury address below.</p>

              {/* fake QR */}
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
                  I've sent the payment
                </button>
                <button onClick={reset} className="rounded-xl border border-default text-secondary font-semibold text-sm px-6 py-3 hover:border-accent/40 transition-all">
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
              <p className="text-sm text-muted mb-4">NOWPayments webhook received — waiting for network confirmations.</p>
              <div className="rounded-xl border border-default bg-dim/40 px-4 py-3 text-left space-y-1.5">
                <p className="text-[12px] text-muted flex justify-between"><span>Transaction hash</span><span className="font-mono text-secondary">{shortHash(record.txHash)}</span></p>
                <p className="text-[12px] text-muted flex justify-between"><span>Confirmations</span><span className="font-bold text-primary">{confs} / 3</span></p>
              </div>
            </div>
          )}

          {/* ── STEP: DONE ── */}
          {step === 'done' && record && (
            <div className="max-w-xl mx-auto text-center py-2">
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
                <button onClick={reset} className="rounded-xl border border-default text-secondary font-semibold text-sm px-5 py-3 hover:border-accent/40 transition-all">
                  Donate again
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {certOpen && record && <CertificateModal record={record} onClose={() => setCertOpen(false)} />}
    </section>
  );
}

/* ── printable certificate (portal so no ancestor transform/opacity traps it) ── */
export function CertificateModal({ record, onClose }: { record: CryptoDonationRecord; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[200] grid place-items-center p-4 bg-black/60" onClick={onClose} role="dialog" aria-modal="true" aria-label="Donation certificate">
      <div className="w-full max-w-lg rounded-2xl bg-page border border-default shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-default">
          <p className="text-sm font-bold text-primary">Donation certificate</p>
          <div className="flex items-center gap-1.5">
            <button onClick={() => window.print()} className="p-2 rounded-lg text-muted hover:text-primary hover:bg-dim" aria-label="Print certificate"><Printer size={16} /></button>
            <button onClick={onClose} className="p-2 rounded-lg text-muted hover:text-primary hover:bg-dim" aria-label="Close"><X size={16} /></button>
          </div>
        </div>
        <div className="p-7 text-center">
          <div className="rounded-2xl border-2 border-accent/40 px-6 py-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-accent mb-3">NGelectionpolls · Election Monitor</p>
            <Award size={34} className="mx-auto text-accent mb-3" />
            <p className="font-display text-lg font-bold text-primary mb-1">Certificate of Donation</p>
            <p className="text-sm text-muted mb-4">This certifies that</p>
            <p className="font-display text-xl font-bold text-primary mb-4">{record.donor}</p>
            <p className="text-sm text-muted">contributed <span className="font-bold text-primary">₦{record.amountNgn.toLocaleString('en-NG')}</span> ({fmtCrypto(record.cryptoAmount, record.currency)})
              {record.frequency === 'monthly' ? ' as a recurring monthly gift' : ''} toward independent election monitoring in Nigeria.</p>
            <div className="mt-5 pt-4 border-t border-default grid grid-cols-2 gap-2 text-left">
              <div><p className="text-[9px] uppercase tracking-widest text-muted">Reference</p><p className="text-[12px] font-semibold text-secondary">{record.id}</p></div>
              <div><p className="text-[9px] uppercase tracking-widest text-muted">Date</p><p className="text-[12px] font-semibold text-secondary">{record.date}</p></div>
              <div className="col-span-2"><p className="text-[9px] uppercase tracking-widest text-muted">Transaction hash</p><p className="text-[11px] font-mono text-secondary break-all">{record.txHash}</p></div>
            </div>
          </div>
          <p className="text-[10px] text-muted mt-3">Demo certificate — in live mode this is emailed as a PDF after webhook verification.</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
