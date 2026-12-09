'use client';

/*
 * Crypto donations — demo NOWPayments-style pipeline.
 *
 * Everything is SIMULATED (like every payment rail on this platform): the
 * "invoice" address, tx hash, confirmations and email receipt are generated
 * locally. The module keeps its own localStorage collection (rich crypto
 * detail for the public Transparency page + admin analytics) and ALSO records
 * a standard community-ledger donation so existing totals/history pick it up.
 */

import { recordDonation, emitCommunityChange } from './communityLedger';

export const CRYPTO_DONATIONS_KEY = 'ng-crypto-donations';

/* ── supported currencies (demo rates: 1 unit → NGN) ─────────────────── */
export interface CryptoCurrency {
  id: string;
  name: string;
  symbol: string;
  network: string;
  color: string;
  /** demo conversion: NGN per 1 unit */
  rateNgn: number;
  decimals: number;
  addrPrefix: string;
  hashPrefix: string;
}

export const CRYPTO_CURRENCIES: CryptoCurrency[] = [
  { id: 'btc',  name: 'Bitcoin',   symbol: 'BTC',  network: 'Bitcoin',        color: '#F7931A', rateNgn: 178_500_000, decimals: 6, addrPrefix: 'bc1q', hashPrefix: '' },
  { id: 'eth',  name: 'Ethereum',  symbol: 'ETH',  network: 'Ethereum',       color: '#627EEA', rateNgn: 5_940_000,   decimals: 5, addrPrefix: '0x',   hashPrefix: '0x' },
  { id: 'usdt', name: 'Tether',    symbol: 'USDT', network: 'Tron (TRC-20)',  color: '#26A17B', rateNgn: 1_650,       decimals: 2, addrPrefix: 'T',    hashPrefix: '' },
  { id: 'usdc', name: 'USD Coin',  symbol: 'USDC', network: 'Ethereum',       color: '#2775CA', rateNgn: 1_650,       decimals: 2, addrPrefix: '0x',   hashPrefix: '0x' },
  { id: 'sol',  name: 'Solana',    symbol: 'SOL',  network: 'Solana',         color: '#9945FF', rateNgn: 295_000,     decimals: 4, addrPrefix: '',     hashPrefix: '' },
  { id: 'ltc',  name: 'Litecoin',  symbol: 'LTC',  network: 'Litecoin',       color: '#345D9D', rateNgn: 148_000,     decimals: 4, addrPrefix: 'ltc1', hashPrefix: '' },
];

export const currencyById = (id: string): CryptoCurrency =>
  CRYPTO_CURRENCIES.find(c => c.id === id) ?? CRYPTO_CURRENCIES[0];

export type CryptoDonationStatus = 'waiting' | 'confirming' | 'confirmed';
export type CryptoFrequency = 'one-time' | 'monthly';

/* ── checkout providers ────────────────────────────────────────────────── */
export type CryptoProvider = 'nowpayments' | 'moonpay';

export const PROVIDER_META: Record<CryptoProvider, { name: string; color: string; kind: string }> = {
  nowpayments: { name: 'NOWPayments', color: '#0A84FF', kind: 'Crypto wallet payment' },
  moonpay:     { name: 'MoonPay',     color: '#7D00FF', kind: 'Card → crypto on-ramp' },
};

/** Records written before the MoonPay integration have no provider field. */
export const providerOf = (r: { provider?: CryptoProvider }): CryptoProvider => r.provider ?? 'nowpayments';

export interface CryptoDonationRecord {
  id: string;
  donor: string;            // 'Anonymous' when anonymous
  email?: string;           // never shown publicly
  location?: string;        // state / country of residence — admin-only, never shown publicly
  anonymous: boolean;
  frequency: CryptoFrequency;
  amountNgn: number;
  cryptoAmount: number;
  currency: string;         // CryptoCurrency id
  payAddress: string;       // multisig treasury deposit address (demo)
  txHash: string;
  status: CryptoDonationStatus;
  confirmations: number;
  date: string;
  ts: number;
  /** Checkout provider — absent on pre-MoonPay records ⇒ 'nowpayments'. */
  provider?: CryptoProvider;
  /** What the payment funded, e.g. "Reporter adoption (3 reporters)". Absent ⇒ platform donation. */
  purpose?: string;
  /**
   * When false, the confirmed payment is NOT folded into the community
   * donations ledger — used by adoption/bulk-sponsorship checkouts whose
   * amounts are already counted through their own records. Absent ⇒ true.
   */
  foldToLedger?: boolean;
  /**
   * What to materialize when this payment confirms (adoption/bulk records).
   * Stored on the invoice so a refresh mid-confirmation can still fulfill it
   * during reconciliation — fulfillment is idempotent (deduped by this
   * record's id stamped into `matchField`).
   */
  fulfillment?: CryptoFulfillment;
}

export interface CryptoFulfillment {
  /** localStorage key of the list to prepend the records into. */
  storageKey: string;
  /** Records to insert once the payment confirms. */
  records: Array<Record<string, unknown>>;
  /** Field stamped with the crypto record id — also the dedupe key. */
  matchField: string;
}

/** Idempotently write a confirmed payment's fulfillment records. */
function fulfill(rec: CryptoDonationRecord): void {
  const f = rec.fulfillment;
  if (!f || typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(f.storageKey);
    const list = raw ? (JSON.parse(raw) as Array<Record<string, unknown>>) : [];
    if (list.some(r => r?.[f.matchField] === rec.id)) return; // already fulfilled
    const stamped = f.records.map(r => ({ ...r, [f.matchField]: rec.id }));
    window.localStorage.setItem(f.storageKey, JSON.stringify([...stamped, ...list]));
  } catch { /* ignore */ }
}

/* ── deterministic helpers (no Math.random for SSR-rendered values) ───── */
const HEX = '0123456789abcdef';
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

function detChars(seed: number, alphabet: string, len: number): string {
  let x = seed >>> 0, out = '';
  for (let i = 0; i < len; i++) {
    x = (x * 1664525 + 1013904223) >>> 0;
    out += alphabet[x % alphabet.length];
  }
  return out;
}

export function genTxHash(currencyId: string, seed: number): string {
  const c = currencyById(currencyId);
  const body = detChars(seed, HEX, 64);
  return c.hashPrefix + body;
}

export function genPayAddress(currencyId: string, seed: number): string {
  const c = currencyById(currencyId);
  if (c.id === 'eth' || c.id === 'usdc') return '0x' + detChars(seed, HEX, 40);
  if (c.id === 'sol') return detChars(seed, B58, 44);
  if (c.id === 'usdt') return 'T' + detChars(seed, B58, 33);
  return c.addrPrefix + detChars(seed, B58.toLowerCase().replace(/[^a-z0-9]/g, ''), 38 - c.addrPrefix.length);
}

export function toCrypto(amountNgn: number, currencyId: string): number {
  const c = currencyById(currencyId);
  const v = amountNgn / c.rateNgn;
  return Number(v.toFixed(c.decimals));
}

export function fmtCrypto(amount: number, currencyId: string): string {
  const c = currencyById(currencyId);
  return `${amount.toLocaleString('en-NG', { maximumFractionDigits: c.decimals })} ${c.symbol}`;
}

export const shortHash = (h: string) => (h.length > 18 ? `${h.slice(0, 10)}…${h.slice(-6)}` : h);

/* ── seed: verified donations shown on the public Transparency page ───── */
const SEED_META: [string, string, number, string, CryptoFrequency, boolean][] = [
  // donor, currency, amountNgn, date, frequency, anonymous
  ['Adaeze N. (UK)',        'btc',  2_500_000, '02 Aug 2026', 'one-time', false],
  ['Anonymous',             'usdt',   825_000, '01 Aug 2026', 'monthly',  true ],
  ['Diaspora4Democracy',    'eth',  1_780_000, '30 Jul 2026', 'one-time', false],
  ['Tunde A. (Canada)',     'usdt',   330_000, '29 Jul 2026', 'monthly',  false],
  ['Anonymous',             'btc',  5_355_000, '27 Jul 2026', 'one-time', true ],
  ['Ngozi E. (USA)',        'usdc',   495_000, '25 Jul 2026', 'one-time', false],
  ['Lagos Tech Collective', 'sol',    590_000, '23 Jul 2026', 'one-time', false],
  ['Anonymous',             'eth',    891_000, '21 Jul 2026', 'monthly',  true ],
  ['Chinedu O. (Germany)',  'usdt',   165_000, '19 Jul 2026', 'one-time', false],
  ['Fatima B. (UAE)',       'ltc',    296_000, '17 Jul 2026', 'one-time', false],
  ['Anonymous',             'usdc',   247_500, '15 Jul 2026', 'one-time', true ],
  ['NaijaVotes DAO',        'eth',  2_970_000, '12 Jul 2026', 'one-time', false],
  ['Emeka U. (Ireland)',    'btc',    892_500, '10 Jul 2026', 'monthly',  false],
  ['Anonymous',             'usdt',    82_500, '08 Jul 2026', 'one-time', true ],
];

/* A few seed gifts came through the MoonPay card on-ramp (deterministic pick). */
const SEED_MOONPAY_INDEXES = new Set([1, 5, 9, 12]);

export const SEED_CRYPTO_DONATIONS: CryptoDonationRecord[] = SEED_META.map((m, i) => {
  const [donor, currency, amountNgn, date, frequency, anonymous] = m;
  const seed = 0x5eed + i * 7919;
  return {
    id: `CD-2026${String(1400 + i * 37)}`,
    donor, anonymous, frequency, amountNgn, currency, date,
    provider: SEED_MOONPAY_INDEXES.has(i) ? 'moonpay' as const : 'nowpayments' as const,
    cryptoAmount: toCrypto(amountNgn, currency),
    payAddress: genPayAddress(currency, seed),
    txHash: genTxHash(currency, seed * 3 + 11),
    status: 'confirmed',
    confirmations: 6,
    ts: Date.parse(date) - i * 1000,
  };
});

/* ── local records ─────────────────────────────────────────────────────── */
function readLocal(): CryptoDonationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CRYPTO_DONATIONS_KEY);
    return raw ? (JSON.parse(raw) as CryptoDonationRecord[]) : [];
  } catch { return []; }
}

function writeLocal(list: CryptoDonationRecord[]): void {
  try { window.localStorage.setItem(CRYPTO_DONATIONS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

export function getLocalCryptoDonations(): CryptoDonationRecord[] {
  return readLocal();
}

/** Seed + local records, newest first. Client-only helper (returns seeds only during SSR). */
export function getAllCryptoDonations(): CryptoDonationRecord[] {
  return [...readLocal(), ...SEED_CRYPTO_DONATIONS].sort((a, b) => b.ts - a.ts);
}

/** Record a new (pending) crypto donation and notify community listeners. */
export function recordCryptoDonation(info: {
  donor?: string; email?: string; location?: string; anonymous: boolean; frequency: CryptoFrequency;
  amountNgn: number; currency: string; payAddress: string; provider?: CryptoProvider;
  purpose?: string; foldToLedger?: boolean; fulfillment?: CryptoFulfillment;
}): CryptoDonationRecord {
  const now = Date.now();
  const rec: CryptoDonationRecord = {
    id: 'CD-' + String(now).slice(-8),
    donor: info.anonymous ? 'Anonymous' : (info.donor?.trim() || 'Supporter'),
    email: info.email?.trim() || undefined,
    location: info.location?.trim() || undefined,
    anonymous: info.anonymous,
    frequency: info.frequency,
    amountNgn: Math.round(info.amountNgn),
    cryptoAmount: toCrypto(info.amountNgn, info.currency),
    currency: info.currency,
    payAddress: info.payAddress,
    txHash: genTxHash(info.currency, now % 2147483647),
    status: 'waiting',
    confirmations: 0,
    date: new Date(now).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }),
    ts: now,
    provider: info.provider ?? 'nowpayments',
    purpose: info.purpose,
    foldToLedger: info.foldToLedger,
    fulfillment: info.fulfillment,
  };
  writeLocal([rec, ...readLocal()]);
  emitCommunityChange();
  return rec;
}

/**
 * Advance a donation's confirmation status (simulated webhook progression).
 * Idempotent: a record already `confirmed` is never re-folded into the
 * community ledger, so replayed timers / double-clicks can't double-count.
 */
export function updateCryptoDonationStatus(id: string, status: CryptoDonationStatus, confirmations: number): void {
  const list = readLocal();
  const i = list.findIndex(r => r.id === id);
  if (i === -1) return;
  const prev = list[i].status;
  if (prev === 'confirmed') return; // terminal — nothing to do
  list[i] = { ...list[i], status, confirmations };
  writeLocal(list);
  // On the single non-confirmed → confirmed transition, fold into the standard
  // community ledger so totals, dashboard history and /donations pick it up.
  if (status === 'confirmed' && list[i].foldToLedger === false) {
    /* Adoption / bulk-sponsorship crypto payments: materialize their own
       records (idempotent) instead of folding — folding would double-count. */
    fulfill(list[i]);
    emitCommunityChange();
  } else if (status === 'confirmed') {
    fulfill(list[i]);
    const c = currencyById(list[i].currency);
    recordDonation({
      amount: list[i].amountNgn,
      method: providerOf(list[i]) === 'moonpay' ? `crypto (${c.symbol} via MoonPay)` : `crypto (${c.symbol})`,
      allocation: 'most',
      message: list[i].frequency === 'monthly' ? 'Monthly crypto donation' : undefined,
    });
  } else {
    emitCommunityChange();
  }
}

/**
 * Recovery: if the user refreshed/navigated away mid-confirmation, records can
 * be left stuck in `confirming` (their timers died with the page). The
 * simulated network would have confirmed them, so finalize on next visit.
 */
export function reconcilePendingCryptoDonations(): void {
  if (typeof window === 'undefined') return;
  // Abandoned invoices: a `waiting` record can only belong to a live checkout
  // session — after a refresh/navigation the invoice can't be resumed, so any
  // surviving `waiting` record was abandoned. Drop it so the public
  // transparency ledger never lists unpaid invoices as donations.
  const list = readLocal();
  const kept = list.filter(r => r.status !== 'waiting');
  if (kept.length !== list.length) {
    writeLocal(kept);
    emitCommunityChange();
  }
  kept
    .filter(r => r.status === 'confirming')
    .forEach(r => updateCryptoDonationStatus(r.id, 'confirmed', 3));
}

/**
 * Cancel an unpaid invoice (user closed the checkout before sending payment).
 * Only removes records that never reached `confirming`/`confirmed`.
 */
export function cancelCryptoDonation(id: string): void {
  const list = readLocal();
  const rec = list.find(r => r.id === id);
  if (!rec || rec.status !== 'waiting') return;
  writeLocal(list.filter(r => r.id !== id));
  emitCommunityChange();
}
