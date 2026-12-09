'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  Landmark, ShieldCheck, Bitcoin, Copy, Check, EyeOff, Repeat, ExternalLink, Search,
} from 'lucide-react';
import {
  SEED_CRYPTO_DONATIONS, getLocalCryptoDonations, currencyById, fmtCrypto, shortHash,
  CRYPTO_CURRENCIES, PROVIDER_META, providerOf, reconcilePendingCryptoDonations,
  type CryptoDonationRecord,
} from '@/data/cryptoDonations';
import { onCommunityChange } from '@/data/communityLedger';

const naira = (n: number) => '₦' + n.toLocaleString('en-NG');

export default function TransparencyPage() {
  // SSR renders seeds only; local (browser) donations layer in after mount.
  const [local, setLocal] = useState<CryptoDonationRecord[]>([]);
  const [query, setQuery] = useState('');
  const [curF, setCurF] = useState('all');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    /* Drop abandoned `waiting` invoices before rendering the public ledger —
       the user may navigate here directly without remounting a checkout. */
    reconcilePendingCryptoDonations();
    const load = () => setLocal(getLocalCryptoDonations());
    load();
    return onCommunityChange(load);
  }, []);

  const all = useMemo(
    () => [...local, ...SEED_CRYPTO_DONATIONS].sort((a, b) => b.ts - a.ts),
    [local],
  );

  const verified = useMemo(() => all.filter(d => d.status === 'confirmed'), [all]);
  const totalNgn = verified.reduce((s, d) => s + d.amountNgn, 0);
  const recurring = verified.filter(d => d.frequency === 'monthly').length;
  const anonPct = verified.length ? Math.round((verified.filter(d => d.anonymous).length / verified.length) * 100) : 0;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(d => {
      if (curF !== 'all' && d.currency !== curF) return false;
      if (q && !(d.donor.toLowerCase().includes(q) || d.txHash.toLowerCase().includes(q) || d.id.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [all, query, curF]);

  function copy(hash: string) {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopied(hash);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Navbar />
      <main className="flex-1">
        {/* hero */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
          <div className="rounded-2xl border border-default bg-card px-6 sm:px-8 py-8">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-accent mb-2">
              <Landmark size={14} /> Public transparency ledger
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary mb-2">Every crypto donation, verifiable on-chain</h1>
            <p className="text-sm text-muted max-w-2xl mb-6">
              All confirmed cryptocurrency donations to NGelectionpolls are published here with their
              blockchain transaction hashes, so anyone can independently audit our funding. Donations
              settle to a 3-of-5 multisig treasury. Anonymous donors are listed without identity.
              <span className="block mt-1 text-[12px]">Demo data — figures and hashes are simulated.</span>
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                [naira(totalNgn), 'Total verified donations'],
                [String(verified.length), 'Confirmed transactions'],
                [String(recurring), 'Recurring monthly donors'],
                [`${anonPct}%`, 'Given anonymously'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-xl border border-default bg-dim/40 px-4 py-3.5">
                  <p className="font-display text-lg sm:text-xl font-bold text-primary">{v}</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-0.5">{l}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ledger */}
        <section className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pb-14">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search donor, tx hash or reference…"
                className="w-full rounded-xl border border-default bg-card pl-9 pr-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-accent focus:outline-none" />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => setCurF('all')}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-all ${curF === 'all' ? 'border-accent bg-accent/10 text-primary' : 'border-default text-muted hover:text-secondary'}`}>
                All
              </button>
              {CRYPTO_CURRENCIES.map(c => (
                <button key={c.id} onClick={() => setCurF(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-bold border transition-all ${curF === c.id ? 'border-accent bg-accent/10 text-primary' : 'border-default text-muted hover:text-secondary'}`}>
                  {c.symbol}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-default bg-card overflow-x-auto">
            <table className="w-full text-left min-w-[760px]">
              <thead>
                <tr className="border-b border-default">
                  {['Donor', 'Amount', 'Crypto', 'Via', 'Transaction hash', 'Status', 'Date'].map(h => (
                    <th key={h} className="px-4 py-3 text-[10px] font-bold uppercase tracking-widest text-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map(d => {
                  const c = currencyById(d.currency);
                  return (
                    <tr key={d.id} className="border-b border-default/60 last:border-0">
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2 text-sm font-semibold text-primary">
                          {d.anonymous && <EyeOff size={13} className="text-muted" />}
                          {d.donor}
                          {d.frequency === 'monthly' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 text-accent text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5"><Repeat size={9} /> monthly</span>
                          )}
                        </span>
                        <span className="block text-[10px] text-muted">{d.id}</span>
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-primary whitespace-nowrap">{naira(d.amountNgn)}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-secondary">
                          <span className="w-4 h-4 rounded-full grid place-items-center text-[8px] font-black text-white" style={{ background: c.color }}>{c.symbol[0]}</span>
                          {fmtCrypto(d.cryptoAmount, d.currency)}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center rounded-full border border-default px-2 py-0.5 text-[10px] font-bold"
                          style={{ color: PROVIDER_META[providerOf(d)].color }}>
                          {PROVIDER_META[providerOf(d)].name}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => copy(d.txHash)} title={d.txHash}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-secondary hover:text-primary">
                          {shortHash(d.txHash)}
                          {copied === d.txHash ? <Check size={12} className="text-accent" /> : <Copy size={12} />}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        {d.status === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25 text-[10px] font-bold px-2 py-0.5">
                            <ShieldCheck size={10} /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25 text-[10px] font-bold px-2 py-0.5">
                            {d.status === 'confirming' ? 'Confirming' : 'Awaiting payment'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-muted whitespace-nowrap">{d.date}</td>
                    </tr>
                  );
                })}
                {shown.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">No donations match your filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-6 rounded-2xl border border-default bg-card px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-display text-base font-bold text-primary flex items-center gap-2"><Bitcoin size={17} className="text-accent" /> Support us with crypto</p>
              <p className="text-sm text-muted">One-time or monthly, from any wallet — anonymously if you prefer.</p>
            </div>
            <Link href="/donate" className="rounded-xl bg-accent text-white font-bold text-sm px-5 py-2.5 hover:opacity-90 transition-opacity inline-flex items-center gap-2">
              Donate crypto <ExternalLink size={14} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
