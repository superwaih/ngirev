'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  MapPin, Search, Users, UserCheck, CheckCircle2, ShieldCheck,
  Heart, CreditCard, Wallet, X, ChevronRight, Sparkles, Lock, Info,
  ArrowRight, Loader2, Award, BadgeCheck, Calendar, TrendingUp, Gift,
  Receipt, HandCoins, Landmark, Quote, RefreshCw, History, FileText,
  Filter, ChevronLeft, Layers, LifeBuoy, ChevronDown, Network, ArrowLeft, Globe2,
  Bitcoin,
} from 'lucide-react';
import NG_GEOGRAPHY from '@/data/ng-geography.json';
import { emitCommunityChange, getCommunityContributions, onCommunityChange, BULK_SPONSOR_KEY, type BulkSponsorshipRecord } from '@/data/communityLedger';
import CryptoPayModal from '@/components/donations/CryptoPayModal';
import { NIGERIAN_STATES, DIASPORA_COUNTRIES } from '@/data/locations';

/* ─── Constants & helpers ────────────────────────────────────────────────── */
const ADOPT_FEE = 5000;
const MAX_REPORTERS_PER_PU = 5; // hard cap of eyewitness reporters per polling unit
const NGN_PER_USD = 1_530; // estimated ₦/$ rate for diaspora payments

/* Diaspora donation currencies — estimated ₦ rates for demo purposes. */
const DIASPORA_CURRENCIES = {
  USD: { symbol: '$', name: 'US Dollar', region: 'United States', flag: '🇺🇸', rate: NGN_PER_USD, presets: [10, 25, 50, 100, 250] },
  GBP: { symbol: '£', name: 'Pound Sterling', region: 'United Kingdom', flag: '🇬🇧', rate: 1_945, presets: [10, 20, 40, 80, 200] },
  EUR: { symbol: '€', name: 'Euro', region: 'Europe', flag: '🇪🇺', rate: 1_655, presets: [10, 25, 50, 100, 250] },
  CAD: { symbol: 'C$', name: 'Canadian Dollar', region: 'Canada', flag: '🇨🇦', rate: 1_120, presets: [15, 35, 70, 140, 350] },
} as const;
type DiasporaCurrency = keyof typeof DIASPORA_CURRENCIES;
const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
const nairaShort = (n: number) => {
  if (n >= 1_000_000_000) return '₦' + (n / 1_000_000_000).toFixed(2) + 'B';
  if (n >= 1_000_000) return '₦' + (n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2) + 'M';
  if (n >= 1_000) return '₦' + (n / 1_000).toFixed(0) + 'K';
  return '₦' + n;
};
const usd = (n: number) => '$' + (n / NGN_PER_USD).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* Format a naira amount in a diaspora currency at its estimated rate. */
const fx = (nairaAmount: number, c: DiasporaCurrency) => {
  const m = DIASPORA_CURRENCIES[c];
  return m.symbol + (nairaAmount / m.rate).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
const ADOPTED_KEY = 'ng-adopted-reporters';
const DONATED_KEY = 'ng-donated-total';
const DONATIONS_KEY = 'ng-donations';

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

/* ─── Mock data (would come from API in production) ──────────────────────── */
interface PollingUnit {
  id: string;
  name: string;
  state: string;
  lga: string;
  ward: string;
}

type Badge = 'Top Rated' | 'Verified' | 'Rising';

interface Reporter {
  id: string;
  name: string;
  color: string;
  puId: string;
  accreditation: string;
  years: number;
  rating: number;
  reports: number;
  languages: string;
  badge?: Badge;
  lockedByOther?: boolean; // already adopted by another subscriber
  active: boolean;          // present/active on election day
}

const C = ['#16a34a', '#2563eb', '#9333ea', '#d97706', '#dc2626', '#0891b2', '#db2777', '#4f46e5'];

/* Geographic spread across all 36 States + FCT → LGAs → Wards → Polling Units.
   Sourced from the official INEC delimitation dataset (`ng-geography.json`,
   derived from the national polling-unit CSV). Reporters are then generated
   deterministically from the polling-unit index so server and client render
   identical markup (no hydration mismatch). */
interface GeoWard { ward: string; pus: string[] }
interface GeoLga { lga: string; wards: GeoWard[] }
interface GeoState { state: string; lgas: GeoLga[] }
const GEO = NG_GEOGRAPHY as GeoState[];

const FIRST = ['Adaeze', 'Tunde', 'Fatima', 'Chinedu', 'Bisi', 'Emeka', 'Halima', 'Segun', 'Ngozi', 'Musa', 'Yetunde', 'Ahmed', 'Grace', 'Ibrahim', 'Chioma', 'Kunle', 'Aisha', 'Obinna', 'Folake', 'Sani', 'Zainab', 'Femi', 'Uche', 'Maryam'];
const LAST = ['Nwosu', 'Bakare', 'Sule', 'Okafor', 'Adewale', 'Eze', 'Yusuf', 'Ola', 'Ali', 'Cole', 'Bello', 'Udo', 'Danjuma', 'Okeke', 'Balogun', 'Mohammed', 'Johnson', 'Abubakar', 'Olamide', 'Nnamdi'];
const LANGS = ['English · Igbo', 'English · Yoruba', 'English · Hausa', 'English · Efik', 'English · Ijaw'];

const POLLING_UNITS: PollingUnit[] = [];
const REPORTERS: Reporter[] = [];
const REPORTERS_BY_PU = new Map<string, Reporter[]>();
(() => {
  let pu = 0;
  let rep = 1000;
  GEO.forEach(st =>
    st.lgas.forEach(l =>
      l.wards.forEach(w =>
        w.pus.forEach(puName => {
          pu += 1;
          const id = 'PU-' + String(pu).padStart(4, '0');
          POLLING_UNITS.push({ id, name: puName, state: st.state, lga: l.lga, ward: w.ward });
          const repCount = Math.min(MAX_REPORTERS_PER_PU, 2 + (pu % 2)); // 2–3 reporters per unit, never above the per-PU cap
          const reps: Reporter[] = [];
          for (let r = 0; r < repCount; r++) {
            rep += 1;
            const fn = FIRST[rep % FIRST.length];
            const ln = LAST[(rep * 3) % LAST.length];
            const rating = +(4.4 + ((rep * 7) % 6) / 10).toFixed(1);
            const reporter: Reporter = {
              id: 'R-' + rep, name: `${fn} ${ln}`, color: C[rep % C.length], puId: id,
              accreditation: 'INEC-ACR-' + (2000 + rep), years: 1 + (rep % 7), rating,
              reports: 24 + ((rep * 13) % 200), languages: LANGS[rep % LANGS.length],
              badge: 'Verified', lockedByOther: rep % 5 === 0,
              active: rep % 5 !== 3, // ~20% currently inactive on the field
            };
            REPORTERS.push(reporter);
            reps.push(reporter);
          }
          REPORTERS_BY_PU.set(id, reps);
        }),
      ),
    ),
  );
})();

/* All 36 states + FCT, alphabetical (already sorted in the source data). */
const STATE_OPTIONS = GEO.map(s => s.state);

/* A bulk-sponsorship target: the REAL remaining stipend requirement for an
   area, sourced live from /api/donations-coverage — the exact same dataset
   and coverage model that powers the public Donations page, so the figures
   here always match the "State-by-State" funding chart on the home page. */
interface BulkTarget {
  level: 'State' | 'LGA' | 'Ward' | 'Polling Unit';
  areaKey: string;   // hierarchical id, e.g. `st:12|lg:03|wd:07`
  name: string;
  location: string;
  reporters: number; // unfunded reporters still needed in the area
  amount: number;    // reporters × ₦5,000 stipend
}

/* Reporters required per polling unit — mirrors REPORTERS_PER_PU in
   /api/donations-coverage (the Donations page funding model). */
const REAL_REPORTERS_PER_PU = 5;

/* Cap the number of polling-unit cards rendered at once — the full dataset has
   thousands of units nationwide, so we paginate them in small pages. */
const PU_PAGE_SIZE = 12;

const BADGE_STYLE: Record<Badge, { cls: string; icon: React.ElementType }> = {
  'Top Rated': { cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20', icon: Award },
  'Verified':  { cls: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20', icon: BadgeCheck },
  'Rising':    { cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',     icon: TrendingUp },
};

const PAY_METHODS = [
  { id: 'paystack',     name: 'Paystack',                    desc: 'Card · Bank · USSD',      color: '#0BA4DB', icon: CreditCard },
  { id: 'flutterwave',  name: 'Flutterwave',                 desc: 'Card · Bank transfer',    color: '#F5A623', icon: Wallet },
  { id: 'stripe',       name: 'Stripe',                      desc: 'Global cards',            color: '#635BFF', icon: CreditCard },
  { id: 'btcpay',       name: 'BTCPay Server',               desc: 'Bitcoin · Lightning',     color: '#51B13E', icon: Bitcoin },
  { id: 'nowpayments',  name: 'NOWPayments',                 desc: 'Crypto · 300+ coins',     color: '#0A84FF', icon: Bitcoin },
  { id: 'moonpay',      name: 'MoonPay',                     desc: 'Card → crypto on-ramp',   color: '#7D00FF', icon: CreditCard },
];

/* ─── Adopted record persisted to localStorage ───────────────────────────── */
interface AdoptedRecord {
  id: string;
  name: string;
  color: string;
  puId: string;
  puName: string;
  ward: string;
  date: string;
  amount: number;
  ts?: number;
  /* Payment/receipt details — admin-only, never displayed publicly. */
  receiptRef?: string;  // groups the reporters paid together in one checkout
  method?: string;
  donorName?: string;
  donorEmail?: string;
  donorLocation?: string;
  diaspora?: boolean;
  anonymous?: boolean;
}

/* ─── Donation record persisted to localStorage ──────────────────────────── */
interface DonationRecord {
  id: string;
  amount: number;
  method: string;
  message?: string;
  allocation?: string;
  anonymous?: boolean;  // donor opted out of public display
  recurring?: boolean;  // monthly giving
  /* Receipt details — NEVER displayed publicly; admin-only (receipt delivery). */
  donorName?: string;
  donorEmail?: string;
  donorLocation?: string; // Nigerian state (local) or country of residence (diaspora)
  diaspora?: boolean;
  date: string;
  ts: number;
}

/* ─── Presentational bits ────────────────────────────────────────────────── */
function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <div
      className="rounded-full grid place-items-center text-white font-bold shrink-0"
      style={{ width: size, height: size, background: color, fontSize: size * 0.36 }}>
      {initials(name)}
    </div>
  );
}

function QualityBadge({ badge }: { badge: Badge }) {
  const b = BADGE_STYLE[badge];
  const Icon = b.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${b.cls}`}>
      <Icon size={10} /> {badge}
    </span>
  );
}

function AvatarStack({ reporters }: { reporters: Reporter[] }) {
  const shown = reporters.slice(0, 4);
  const extra = reporters.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((r, i) => (
        <div key={r.id} className="rounded-full ring-2 ring-card" style={{ marginLeft: i === 0 ? 0 : -10 }}>
          <Avatar name={r.name} color={r.color} size={30} />
        </div>
      ))}
      {extra > 0 && (
        <div className="rounded-full ring-2 ring-card bg-dim grid place-items-center text-[10px] font-bold text-secondary"
          style={{ width: 30, height: 30, marginLeft: -10 }}>
          +{extra}
        </div>
      )}
    </div>
  );
}

/* ─── Receipt details block (name / email / state-or-country dropdown) ────
   Shared by the Adoption Invoice and Bulk Sponsorship checkout modals.
   Admin-only data: used to send the payment receipt, never shown publicly. */
function ReceiptDetailsFields({ name, email, location, diaspora, error, disabled, onName, onEmail, onLocation }: {
  name: string; email: string; location: string; diaspora: boolean; error: string; disabled?: boolean;
  onName: (v: string) => void; onEmail: (v: string) => void; onLocation: (v: string) => void;
}) {
  return (
    <div className="mb-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Your details <span className="text-accent normal-case tracking-normal font-bold">(for your payment receipt)</span></p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2">
        <input value={name} onChange={e => onName(e.target.value)} disabled={disabled}
          placeholder="Full name" className="input-field" />
        <input value={email} onChange={e => onEmail(e.target.value)} disabled={disabled}
          type="email" placeholder="Email address" className="input-field" />
        <select value={location} onChange={e => onLocation(e.target.value)} disabled={disabled}
          className={`input-field sm:col-span-2 appearance-none cursor-pointer ${location ? '' : 'text-muted'}`}>
          <option value="" disabled>{diaspora ? 'Select country of residence' : 'Select state (in Nigeria)'}</option>
          {(diaspora ? DIASPORA_COUNTRIES : NIGERIAN_STATES).map(l => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
      </div>
      {error && <p className="text-sm font-semibold text-red-500 mb-2">{error}</p>}
      <p className="text-[11px] text-muted leading-snug">
        Used only to send your receipt of payment — never displayed publicly.
      </p>
    </div>
  );
}

/* ─── Payment method picker ──────────────────────────────────────────────── */
function PaymentPicker({ value, onChange }: { value: string | null; onChange: (id: string) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {PAY_METHODS.map(m => {
        const active = value === m.id;
        const Icon = m.icon;
        return (
          <button key={m.id} type="button" onClick={() => onChange(m.id)}
            className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${
              active ? 'border-accent bg-accent/5 ring-2 ring-accent/30' : 'border-default hover:bg-dim'
            }`}>
            <span className="w-9 h-9 rounded-lg grid place-items-center shrink-0" style={{ background: `${m.color}1a` }}>
              <Icon size={17} style={{ color: m.color }} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-primary leading-tight">{m.name}</span>
              <span className="block text-[10px] text-muted leading-tight mt-0.5">{m.desc}</span>
            </span>
            {active && <CheckCircle2 size={16} className="ml-auto text-accent shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}

/* ─── Diaspora currency picker (shared by checkout & bulk sponsorship) ───── */
function CurrencyGrid({ value, onChange, disabled }: {
  value: DiasporaCurrency; onChange: (c: DiasporaCurrency) => void; disabled?: boolean;
}) {
  const cur = DIASPORA_CURRENCIES[value];
  return (
    <div className="mb-4">
      <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Your currency</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
        {(Object.keys(DIASPORA_CURRENCIES) as DiasporaCurrency[]).map(c => {
          const m = DIASPORA_CURRENCIES[c];
          return (
            <button key={c} type="button" onClick={() => onChange(c)} disabled={disabled}
              className={`rounded-xl border px-3 py-2.5 text-left transition-all disabled:opacity-50 ${
                value === c ? 'border-accent bg-accent/5 ring-2 ring-accent/30' : 'border-default hover:border-accent/40'
              }`}>
              <span className="text-sm font-bold text-primary block">{m.flag} {c} ({m.symbol})</span>
              <span className="text-[10px] text-muted block mt-0.5 leading-tight">{m.name} · {m.region}</span>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-muted">Estimated rate: {cur.symbol}1 ≈ ₦{cur.rate.toLocaleString('en-NG')}.</p>
    </div>
  );
}

/* ─── Cascading filter dropdown ──────────────────────────────────────────── */
function FilterSelect({ label, value, onChange, placeholder, options, disabled }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder: string; options: string[]; disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="block text-[10px] font-bold uppercase tracking-widest text-muted mb-1.5">{label}</span>
      <div className="relative">
        <select value={value} onChange={e => onChange(e.target.value)} disabled={disabled}
          aria-label={`Filter by ${label}`}
          className="input-field appearance-none pr-9 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
          <option value="all">{placeholder}</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronRight size={15} className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-muted pointer-events-none" />
      </div>
    </label>
  );
}

/* ─── Main ───────────────────────────────────────────────────────────────── */
type Mode = 'find' | 'adopted' | 'donate' | 'history';

export default function SubscriberPollingUnits({ variant = 'subscriber' }: { variant?: 'subscriber' | 'public' }) {
  const isPublic = variant === 'public';
  /* The public "Donate to the platform" page opens on the Donate section. */
  const [mode, setMode] = useState<Mode>(isPublic ? 'donate' : 'find');
  const [seedAmount, setSeedAmount] = useState<number | undefined>(undefined);
  const [seedAllocation, setSeedAllocation] = useState<Allocation | undefined>(undefined);
  /* Deep link: ?tab=<mode> opens that tab directly (read from window.location
     to stay Suspense-free in the App Router). Public visitors only have the
     Find Reporters and Donate sections. */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    const allowed: Mode[] = isPublic ? ['find', 'donate'] : ['find', 'adopted', 'donate', 'history'];
    if (tab && (allowed as string[]).includes(tab)) setMode(tab as Mode);
    const amt = Number(params.get('amount'));
    if (amt > 0) setSeedAmount(amt);
    const alloc = params.get('allocation');
    if (alloc === 'stipend' || alloc === 'platform' || alloc === 'verification' || alloc === 'most') setSeedAllocation(alloc);
  }, [isPublic]);
  const [query, setQuery] = useState('');
  const [stateF, setStateF] = useState('all');
  const [lgaF, setLgaF] = useState('all');
  const [wardF, setWardF] = useState('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [openPU, setOpenPU] = useState<string | null>(null);
  const [cart, setCart] = useState<string[]>([]);
  const [checkout, setCheckout] = useState(false);
  const [diasporaPay, setDiasporaPay] = useState(false);
  /* Receipt details for the adoption checkout — admin-only. */
  const [adoptName, setAdoptName] = useState('');
  const [adoptEmail, setAdoptEmail] = useState('');
  const [adoptLocation, setAdoptLocation] = useState('');
  const [adoptError, setAdoptError] = useState('');
  const [adoptAnon, setAdoptAnon] = useState(false);
  /** Which crypto provider's checkout pop-up is open for the adoption invoice. */
  const [adoptCrypto, setAdoptCrypto] = useState<'nowpayments' | 'moonpay' | null>(null);
  /* Receipt details for the bulk sponsorship checkout — admin-only. */
  const [bulkName, setBulkName] = useState('');
  const [bulkEmail, setBulkEmail] = useState('');
  const [bulkLocation, setBulkLocation] = useState('');
  const [bulkError, setBulkError] = useState('');
  const [bulkAnon, setBulkAnon] = useState(false);
  /** Which crypto provider's checkout pop-up is open for the bulk sponsorship. */
  const [bulkCrypto, setBulkCrypto] = useState<'nowpayments' | 'moonpay' | null>(null);
  const [payCurrency, setPayCurrency] = useState<DiasporaCurrency>('USD');
  const [bulkTarget, setBulkTarget] = useState<BulkTarget | null>(null);
  const [bulkDiaspora, setBulkDiaspora] = useState(false);
  const [bulkCurrency, setBulkCurrency] = useState<DiasporaCurrency>('USD');
  const [bulkMethod, setBulkMethod] = useState<string | null>(null);
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const [bulkReceipt, setBulkReceipt] = useState<string | null>(null);
  const [bulkPaidCount, setBulkPaidCount] = useState(0);
  const [payMethod, setPayMethod] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [paidItems, setPaidItems] = useState<string[]>([]);

  const [adopted, setAdopted] = useState<AdoptedRecord[]>([]);
  const [bulkSponsorships, setBulkSponsorships] = useState<BulkSponsorshipRecord[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [legacyDonated, setLegacyDonated] = useState(0);

  /* Hydrate persisted state after mount (avoids SSR mismatch) */
  useEffect(() => {
    try {
      const a = localStorage.getItem(ADOPTED_KEY);
      if (a) setAdopted(JSON.parse(a));
      const b = localStorage.getItem(BULK_SPONSOR_KEY);
      if (b) setBulkSponsorships(JSON.parse(b));
      const dn = localStorage.getItem(DONATIONS_KEY);
      if (dn) setDonations(JSON.parse(dn));
      const d = localStorage.getItem(DONATED_KEY);
      if (d) setLegacyDonated(Number(d) || 0);
    } catch { /* ignore */ }
  }, []);

  const persistAdopted = useCallback((next: AdoptedRecord[]) => {
    setAdopted(next);
    try { localStorage.setItem(ADOPTED_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    emitCommunityChange();
  }, []);

  const persistBulk = useCallback((next: BulkSponsorshipRecord[]) => {
    setBulkSponsorships(next);
    try { localStorage.setItem(BULK_SPONSOR_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    emitCommunityChange();
  }, []);

  const persistDonations = useCallback((next: DonationRecord[]) => {
    setDonations(next);
    try { localStorage.setItem(DONATIONS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    emitCommunityChange();
  }, []);

  const donatedTotal = useMemo(
    () => legacyDonated + donations.reduce((s, d) => s + d.amount, 0),
    [legacyDonated, donations],
  );

  const [replaceFor, setReplaceFor] = useState<AdoptedRecord | null>(null);
  const [escalateTicket, setEscalateTicket] = useState<string | null>(null);
  const [escalateNote, setEscalateNote] = useState('');
  const [escalating, setEscalating] = useState(false);

  const escalateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Reset escalation state (and cancel any in-flight submit) whenever a
     different replace dialog is opened or the modal closes. */
  useEffect(() => {
    if (escalateTimer.current) { clearTimeout(escalateTimer.current); escalateTimer.current = null; }
    setEscalateTicket(null);
    setEscalateNote('');
    setEscalating(false);
    return () => {
      if (escalateTimer.current) { clearTimeout(escalateTimer.current); escalateTimer.current = null; }
    };
  }, [replaceFor?.id]);

  function escalateToAdmin() {
    if (!replaceFor || escalating || escalateTicket) return;
    setEscalating(true);
    escalateTimer.current = setTimeout(() => {
      escalateTimer.current = null;
      setEscalating(false);
      setEscalateTicket('ESC-' + Date.now().toString().slice(-6));
    }, 1200);
  }

  const adoptedIds = useMemo(() => new Set(adopted.map(a => a.id)), [adopted]);
  const isLocked = useCallback((r: Reporter) => r.lockedByOther || adoptedIds.has(r.id), [adoptedIds]);
  /* "Available eyewitness" = present on the field AND still open to adoption. */
  const isAvailable = useCallback((r: Reporter) => r.active && !isLocked(r), [isLocked]);

  const reporterById = useMemo(() => new Map(REPORTERS.map(r => [r.id, r])), []);
  const isReporterActive = useCallback((id: string) => reporterById.get(id)?.active ?? true, [reporterById]);
  const activeAdoptedCount = useMemo(() => adopted.filter(a => isReporterActive(a.id)).length, [adopted, isReporterActive]);

  /* My Adopted tab — filter by field status on election day */
  const [adoptedFilter, setAdoptedFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const filteredAdopted = useMemo(() => {
    if (adoptedFilter === 'all') return adopted;
    return adopted.filter(a => isReporterActive(a.id) === (adoptedFilter === 'active'));
  }, [adopted, adoptedFilter, isReporterActive]);

  /* Replacement candidates: active, unadopted, unlocked — ranked nearest first */
  const replacementCandidates = useCallback((rec: AdoptedRecord) => {
    const pu = POLLING_UNITS.find(p => p.id === rec.puId);
    const rank = (r: Reporter) => {
      const rpu = POLLING_UNITS.find(p => p.id === r.puId);
      if (!pu || !rpu) return 4;
      if (r.puId === rec.puId) return 0;
      if (rpu.ward === pu.ward) return 1;
      if (rpu.lga === pu.lga) return 2;
      if (rpu.state === pu.state) return 3;
      return 4;
    };
    return REPORTERS
      .filter(r => r.active && !r.lockedByOther && !adoptedIds.has(r.id) && r.id !== rec.id && rank(r) <= 3)
      .sort((a, b) => rank(a) - rank(b) || b.rating - a.rating);
  }, [adoptedIds]);

  const confirmReplace = useCallback((rec: AdoptedRecord, r: Reporter) => {
    const pu = POLLING_UNITS.find(p => p.id === r.puId);
    if (!pu) return;
    const next = adopted.map(a => a.id === rec.id
      /* Spread the old record first: keeps payment/receipt metadata
         (receiptRef, method, donor details) so the paid adoption stays
         visible in the admin receipt ledger after a free replacement. */
      ? { ...a, id: r.id, name: r.name, color: r.color, puId: r.puId, puName: pu.name, ward: pu.ward }
      : a);
    persistAdopted(next);
    setCart(prev => prev.filter(id => id !== r.id)); // never bill a free replacement
    setReplaceFor(null);
  }, [adopted, persistAdopted]);

  const adoptedTotal = useMemo(() => adopted.reduce((s, a) => s + a.amount, 0), [adopted]);
  const donationsTotal = useMemo(() => donations.reduce((s, d) => s + d.amount, 0), [donations]);
  const bulkTotal = useMemo(() => bulkSponsorships.reduce((s, b) => s + b.amount, 0), [bulkSponsorships]);
  /* Everything given on the platform: reporter adoptions + bulk sponsorships +
     platform donations — the same figure shown in the "Contributed" stat pill. */
  const totalContributed = useMemo(
    () => adoptedTotal + bulkTotal + donatedTotal,
    [adoptedTotal, bulkTotal, donatedTotal],
  );
  type Txn = {
    key: string; kind: 'adopt' | 'donate'; title: string; sub: string;
    date: string; amount: number; ref: string; color: string; message?: string; ts: number;
  };
  const transactions = useMemo<Txn[]>(() => {
    const a: Txn[] = adopted.map(r => ({
      key: 'a-' + r.id, kind: 'adopt',
      title: `Adopted ${r.name}`, sub: `${r.puName} · ${r.ward}`,
      date: r.date, amount: r.amount, ref: r.id, color: r.color, ts: r.ts ?? 0,
    }));
    const d: Txn[] = donations.map(dn => ({
      key: 'd-' + dn.id, kind: 'donate',
      title: 'Platform donation', sub: PAY_METHODS.find(m => m.id === dn.method)?.name || 'Donation',
      date: dn.date, amount: dn.amount, ref: dn.id, color: '#db2777', message: dn.message, ts: dn.ts,
    }));
    return [...a, ...d].sort((x, y) => y.ts - x.ts);
  }, [adopted, donations]);
  const availableCount = useMemo(() => REPORTERS.filter(r => isAvailable(r)).length, [isAvailable]);

  /* Cascading filter options derived from the selected level */
  const lgaOptions = useMemo(
    () => stateF === 'all' ? [] : [...new Set(POLLING_UNITS.filter(p => p.state === stateF).map(p => p.lga))],
    [stateF],
  );
  const wardOptions = useMemo(
    () => lgaF === 'all' ? [] : [...new Set(POLLING_UNITS.filter(p => p.state === stateF && p.lga === lgaF).map(p => p.ward))],
    [stateF, lgaF],
  );

  function onStateChange(v: string) { setStateF(v); setLgaF('all'); setWardF('all'); }
  function onLgaChange(v: string) { setLgaF(v); setWardF('all'); }
  function clearFilters() { setQuery(''); setStateF('all'); setLgaF('all'); setWardF('all'); setAvailableOnly(false); }
  const filtersActive = !!query || stateF !== 'all' || lgaF !== 'all' || wardF !== 'all' || availableOnly;

  const reportersFor = useCallback((puId: string) => REPORTERS_BY_PU.get(puId) ?? [], []);

  /* Filtered polling units */
  const filteredPUs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POLLING_UNITS.filter(pu => {
      const matchState = stateF === 'all' || pu.state === stateF;
      const matchLga = lgaF === 'all' || pu.lga === lgaF;
      const matchWard = wardF === 'all' || pu.ward === wardF;
      const matchQ = !q || pu.name.toLowerCase().includes(q) || pu.id.toLowerCase().includes(q) ||
        pu.ward.toLowerCase().includes(q) || pu.lga.toLowerCase().includes(q) || pu.state.toLowerCase().includes(q);
      const matchAvail = !availableOnly || (REPORTERS_BY_PU.get(pu.id) ?? []).some(isAvailable);
      return matchState && matchLga && matchWard && matchQ && matchAvail;
    });
  }, [query, stateF, lgaF, wardF, availableOnly, isAvailable]);

  const [puPage, setPuPage] = useState(0);
  useEffect(() => { setPuPage(0); }, [query, stateF, lgaF, wardF, availableOnly]);
  const puPageCount = Math.max(1, Math.ceil(filteredPUs.length / PU_PAGE_SIZE));
  const puPageSafe = Math.min(puPage, puPageCount - 1);
  const visiblePUs = useMemo(
    () => filteredPUs.slice(puPageSafe * PU_PAGE_SIZE, (puPageSafe + 1) * PU_PAGE_SIZE),
    [filteredPUs, puPageSafe],
  );
  const cartTotal = cart.length * ADOPT_FEE;

  function toggleCart(id: string) {
    setCart(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  function startCheckout() {
    if (cart.length === 0) return;
    setOpenPU(null);
    setPayMethod(null);
    setReceipt(null);
    setDiasporaPay(false);
    setPayCurrency('USD');
    /* Fresh receipt-detail fields for every checkout session. */
    setAdoptName(''); setAdoptEmail(''); setAdoptLocation(''); setAdoptError('');
    setAdoptAnon(false); setAdoptCrypto(null);
    setCheckout(true);
  }

  function payNow() {
    if (!payMethod || processing || cart.length === 0) return;
    /* Receipt details are required so the admin team can send the payment receipt. */
    if (!adoptName.trim() || !adoptEmail.trim() || !adoptLocation.trim()) {
      setAdoptError(`Please fill in your name, email and ${diasporaPay ? 'country of residence' : 'state'} so we can send your receipt.`);
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(adoptEmail.trim())) {
      setAdoptError('Please enter a valid email address for your receipt.');
      return;
    }
    setAdoptError('');
    const already = new Set(adopted.map(a => a.id));
    const items = [...new Set(cart)].filter(id => !already.has(id)); // dedupe & skip already-adopted
    if (items.length === 0) { setCart([]); setCheckout(false); return; }
    setPaidItems(items);
    /* NOWPayments / MoonPay → open the shared crypto checkout pop-up instead
       of the simulated inline processor; records persist on confirmation. */
    if (payMethod === 'nowpayments' || payMethod === 'moonpay') {
      setAdoptCrypto(payMethod);
      return;
    }
    setProcessing(true);
    setTimeout(() => {
      const receiptRef = 'NGP-' + Date.now().toString().slice(-8);
      persistAdopted([...buildAdoptionRecords(items, receiptRef, payMethod!), ...adopted]);
      setProcessing(false);
      setReceipt(receiptRef);
    }, 1700);
  }

  /** Build the per-reporter adoption records for one paid checkout batch. */
  function buildAdoptionRecords(items: string[], receiptRef: string, method: string): AdoptedRecord[] {
    const today = new Date().toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
    return items.map(id => {
      const r = REPORTERS.find(x => x.id === id)!;
      const pu = POLLING_UNITS.find(p => p.id === r.puId)!;
      return {
        id: r.id, name: r.name, color: r.color, puId: r.puId,
        puName: pu.name, ward: pu.ward, date: today, amount: ADOPT_FEE, ts: Date.now(),
        receiptRef, method,
        donorName: adoptName.trim(), donorEmail: adoptEmail.trim(), donorLocation: adoptLocation.trim(),
        diaspora: diasporaPay || undefined,
        anonymous: adoptAnon || undefined,
      };
    });
  }

  /* ── Bulk sponsorship checkout ── */
  const adoptedIdSet = useMemo(() => new Set(adopted.map(a => a.id)), [adopted]);
  const sponsoredAreaKeys = useMemo(() => new Set(bulkSponsorships.map(b => b.areaKey)), [bulkSponsorships]);

  function openBulk(t: BulkTarget) {
    setBulkTarget(t);
    setBulkMethod(null);
    setBulkReceipt(null);
    setBulkDiaspora(false);
    setBulkCurrency('USD');
    setBulkPaidCount(0);
    /* Fresh receipt-detail fields for every checkout session. */
    setBulkName(''); setBulkEmail(''); setBulkLocation(''); setBulkError('');
    setBulkAnon(false); setBulkCrypto(null);
  }

  function payBulk() {
    if (!bulkTarget || !bulkMethod || bulkProcessing) return;
    if (bulkTarget.reporters === 0) { setBulkTarget(null); return; }
    /* Receipt details are required so the admin team can send the payment receipt. */
    if (!bulkName.trim() || !bulkEmail.trim() || !bulkLocation.trim()) {
      setBulkError(`Please fill in your name, email and ${bulkDiaspora ? 'country of residence' : 'state'} so we can send your receipt.`);
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(bulkEmail.trim())) {
      setBulkError('Please enter a valid email address for your receipt.');
      return;
    }
    setBulkError('');
    /* NOWPayments / MoonPay → open the shared crypto checkout pop-up instead
       of the simulated inline processor; the record persists on confirmation. */
    if (bulkMethod === 'nowpayments' || bulkMethod === 'moonpay') {
      setBulkCrypto(bulkMethod);
      return;
    }
    setBulkProcessing(true);
    setTimeout(() => {
      persistBulk([buildBulkRecord(bulkTarget, bulkMethod!), ...bulkSponsorships]);
      setBulkPaidCount(bulkTarget.reporters);
      setBulkProcessing(false);
      setBulkReceipt('NGP-' + Date.now().toString().slice(-8));
    }, 1700);
  }

  /** Build the sponsorship record for one paid bulk checkout. */
  function buildBulkRecord(target: BulkTarget, method: string): BulkSponsorshipRecord {
    return {
      id: 'BS-' + Date.now().toString().slice(-8),
      areaKey: target.areaKey,
      level: target.level,
      name: target.name,
      location: target.location,
      reporters: target.reporters,
      amount: target.amount,
      method,
      donorName: bulkName.trim(),
      donorEmail: bulkEmail.trim(),
      donorLocation: bulkLocation.trim(),
      diaspora: bulkDiaspora || undefined,
      anonymous: bulkAnon || undefined,
      date: new Date().toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }),
      ts: Date.now(),
    };
  }

  function finishBulk() {
    setBulkTarget(null);
    setBulkReceipt(null);
    setBulkMethod(null);
    setBulkDiaspora(false);
    setBulkCurrency('USD');
    setBulkPaidCount(0);
    /* Clear receipt details so a later user of this browser never sees them. */
    setBulkName(''); setBulkEmail(''); setBulkLocation(''); setBulkError('');
    setBulkAnon(false); setBulkCrypto(null);
    setMode(isPublic ? 'find' : 'adopted');
  }

  function finishCheckout() {
    setCheckout(false);
    setCart([]);
    setReceipt(null);
    setPayMethod(null);
    setPaidItems([]);
    setDiasporaPay(false);
    setPayCurrency('USD');
    /* Clear receipt details so a later user of this browser never sees them. */
    setAdoptName(''); setAdoptEmail(''); setAdoptLocation(''); setAdoptError('');
    setAdoptAnon(false); setAdoptCrypto(null);
    setMode(isPublic ? 'find' : 'adopted');
  }

  const paidCount = paidItems.length;
  const paidTotal = paidCount * ADOPT_FEE;

  const openPUData = openPU ? POLLING_UNITS.find(p => p.id === openPU) : null;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1140px] mx-auto pb-32">

      {/* ── Hero header ── */}
      <div className="relative overflow-hidden rounded-2xl border border-default mb-6"
        style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 16%, var(--bg-card)), var(--bg-card))' }}>
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, var(--accent), transparent 70%)' }} />
        <div className="relative px-5 sm:px-7 py-6 sm:py-7">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-accent mb-2">
            <Sparkles size={13} /> Adopt a Reporter
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary leading-tight max-w-2xl">
            Back the eyewitnesses keeping elections honest
          </h1>
          <p className="text-sm text-secondary mt-2 max-w-2xl leading-relaxed">
            Choose a polling unit, see the accredited reporters on the ground, and adopt the ones you want to support.
            Each adoption funds a <strong className="text-primary">{naira(ADOPT_FEE)}</strong> field stipend — keeping
            independent observers active where it matters most.
          </p>

          {/* Impact stats — where support is needed most, nationwide */}
          <HeroImpactStats />
        </div>
      </div>

      {/* ── Segmented tabs ── */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-dim border border-dim mb-6 w-full sm:w-fit overflow-x-auto touch-scroll scrollbar-hide">
        {((isPublic
          ? [
              { id: 'find', label: 'Find Reporters', icon: Search },
              { id: 'donate', label: 'Donate', icon: Gift },
            ]
          : [
              { id: 'find', label: 'Find Reporters', icon: Search },
              { id: 'adopted', label: `My Adopted${adopted.length ? ` (${adopted.length})` : ''}`, icon: UserCheck },
              { id: 'donate', label: 'Donate', icon: Gift },
              { id: 'history', label: 'History', icon: History },
            ]) as { id: Mode; label: string; icon: React.ElementType }[]).map(t => (
          <button key={t.id} onClick={() => setMode(t.id)}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
              mode === t.id ? 'bg-card text-primary shadow-sm' : 'text-muted hover:text-secondary'
            }`}>
            <t.icon size={15} /> {t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════ FIND REPORTERS ══════════════════ */}
      {mode === 'find' && (
        <>
          {/* How it works */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            {[
              { n: 1, t: 'Pick a polling unit', d: 'Filter by state, LGA & ward nationwide.', icon: MapPin },
              { n: 2, t: 'Choose reporters', d: 'Review profiles and select who to back.', icon: UserCheck },
              { n: 3, t: 'Fund their stipend', d: `Pay ${naira(ADOPT_FEE)} per reporter, securely.`, icon: HandCoins },
            ].map(s => (
              <div key={s.n} className="card p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-accent/10 grid place-items-center shrink-0">
                  <s.icon size={17} style={{ color: 'var(--accent)' }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-primary flex items-center gap-1.5">
                    <span className="text-[10px] font-black text-accent">STEP {s.n}</span>
                  </p>
                  <p className="text-sm font-bold text-primary mt-0.5">{s.t}</p>
                  <p className="text-xs text-muted mt-0.5 leading-snug">{s.d}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Bulk sponsorship — fund a whole State / LGA / Ward / PU */}
          <BulkSponsorPanel sponsoredKeys={sponsoredAreaKeys} onSponsor={openBulk} />

          {/* Search + cascading State / LGA / Ward filters */}
          <div className="card p-4 sm:p-5 mb-5">
            <div className="relative mb-3">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search by polling unit, code, ward, LGA or state…" className="input-field pl-10" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FilterSelect label="State" value={stateF} onChange={onStateChange}
                placeholder="All States" options={STATE_OPTIONS} />
              <FilterSelect label="LGA" value={lgaF} onChange={onLgaChange}
                placeholder={stateF === 'all' ? 'Select a state first' : 'All LGAs'}
                options={lgaOptions} disabled={stateF === 'all'} />
              <FilterSelect label="Ward" value={wardF} onChange={setWardF}
                placeholder={lgaF === 'all' ? 'Select an LGA first' : 'All Wards'}
                options={wardOptions} disabled={lgaF === 'all'} />
            </div>
            {/* Available-eyewitnesses quick filter */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <button
                type="button"
                onClick={() => setAvailableOnly(v => !v)}
                aria-pressed={availableOnly}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg border transition-all ${
                  availableOnly
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'border-default text-secondary hover:bg-dim'
                }`}>
                <Filter size={13} />
                Available eyewitnesses only
                {availableOnly && <CheckCircle2 size={13} className="ml-0.5" />}
              </button>
              <span className="text-[11px] text-muted">
                <strong className="text-green-600 dark:text-green-400">{availableCount.toLocaleString('en-NG')}</strong> available across all 36 states + FCT
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 mt-3">
              <p className="text-xs text-muted">
                <strong className="text-primary">{filteredPUs.length.toLocaleString('en-NG')}</strong>
                {' '}matching polling unit{filteredPUs.length === 1 ? '' : 's'}
                {availableOnly ? ' with available eyewitnesses' : ''}
                {filtersActive ? '' : ` · ${POLLING_UNITS.length.toLocaleString('en-NG')} nationwide`}
                {puPageCount > 1 && <> · page <strong className="text-primary">{puPageSafe + 1}</strong> of <strong className="text-primary">{puPageCount.toLocaleString('en-NG')}</strong></>}
              </p>
              {filtersActive && (
                <button onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline shrink-0">
                  <X size={13} /> Clear filters
                </button>
              )}
            </div>
          </div>

          {/* PU grid */}
          {filteredPUs.length === 0 ? (
            <div className="card p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-dim grid place-items-center mx-auto mb-4"><Info size={24} className="text-muted" /></div>
              <p className="text-sm font-bold text-primary mb-1">No polling units found</p>
              <p className="text-xs text-muted">Try a different search, or widen your State / LGA / Ward filters.</p>
            </div>
          ) : (
            <>
            <Pager page={puPageSafe} pageCount={puPageCount} total={filteredPUs.length}
              pageSize={PU_PAGE_SIZE} onPage={setPuPage} className="mb-3" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {visiblePUs.map(pu => {
                const reps = reportersFor(pu.id);
                const avail = reps.filter(isAvailable).length;
                return (
                  <div key={pu.id} className="card card-hover p-3.5 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-muted">{pu.id}</span>
                        <p className="text-[13px] font-bold text-primary leading-snug mt-0.5 line-clamp-2">{pu.name}</p>
                      </div>
                      <span className="w-7 h-7 rounded-lg bg-accent/10 grid place-items-center shrink-0">
                        <MapPin size={13} style={{ color: 'var(--accent)' }} />
                      </span>
                    </div>
                    <p className="text-[10.5px] text-muted leading-snug truncate">{pu.ward}</p>
                    <p className="text-[10.5px] text-muted leading-snug truncate mb-2.5">{pu.lga} · {pu.state}</p>

                    <div className="flex items-center gap-2 rounded-lg bg-dim border border-dim px-2.5 py-2 mb-2.5">
                      <AvatarStack reporters={reps} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-primary leading-none">{reps.length} reporters</p>
                        <p className="text-[10px] text-muted mt-1 leading-none truncate">
                          {avail > 0 ? <span className="text-green-600 dark:text-green-400 font-semibold">{avail} available</span> : 'none available'}
                        </p>
                      </div>
                    </div>

                    <button onClick={() => setOpenPU(pu.id)}
                      className="btn-primary w-full justify-center flex items-center gap-1 mt-auto text-xs px-3 py-2">
                      View Reporters <ChevronRight size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
            <Pager page={puPageSafe} pageCount={puPageCount} total={filteredPUs.length}
              pageSize={PU_PAGE_SIZE} onPage={setPuPage} className="mt-3" scrollToTopOnChange />
            </>
          )}
        </>
      )}

      {/* ══════════════════ MY ADOPTED ══════════════════ */}
      {!isPublic && mode === 'adopted' && (
        <>
          {adopted.length === 0 && bulkSponsorships.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-accent/10 grid place-items-center mx-auto mb-5"><UserCheck size={30} style={{ color: 'var(--accent)' }} /></div>
              <h2 className="font-display text-xl font-bold text-primary mb-2">No adopted reporters yet</h2>
              <p className="text-sm text-muted mb-6 max-w-sm mx-auto">When you adopt eyewitness reporters, they’ll appear here with their polling unit and your contribution.</p>
              <button onClick={() => setMode('find')} className="btn-primary inline-flex items-center gap-1.5"><Search size={15} /> Find Reporters</button>
            </div>
          ) : (
            <>
              {/* Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {[
                  { label: 'Reporters Adopted', value: adopted.length, icon: UserCheck, color: 'var(--accent)' },
                  { label: 'Total Contributed', value: nairaShort(adopted.reduce((s, a) => s + a.amount, 0) + bulkSponsorships.reduce((s, b) => s + b.amount, 0)), icon: Heart, color: '#db2777' },
                  { label: 'Active On Field', value: `${activeAdoptedCount}/${adopted.length}`, icon: ShieldCheck, color: '#2563eb' },
                ].map(s => (
                  <div key={s.label} className="card p-4">
                    <div className="w-9 h-9 rounded-xl grid place-items-center mb-2.5" style={{ background: `color-mix(in srgb, ${s.color} 14%, transparent)` }}>
                      <s.icon size={16} style={{ color: s.color }} />
                    </div>
                    <p className="font-display text-xl font-bold text-primary leading-none">{s.value}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{s.label}</p>
                  </div>
                ))}
              </div>

              {/* Bulk area sponsorships */}
              {bulkSponsorships.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-[11px] font-black uppercase tracking-widest text-muted mb-3 flex items-center gap-1.5">
                    <Layers size={13} style={{ color: 'var(--accent)' }} /> Bulk Sponsorships
                  </h3>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {bulkSponsorships.map(b => (
                      <div key={b.id} className="card p-4 flex items-center gap-3.5">
                        <span className="w-12 h-12 rounded-xl bg-accent/10 grid place-items-center shrink-0"><Layers size={20} style={{ color: 'var(--accent)' }} /></span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-primary truncate">{b.name}</p>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">{b.level}</span>
                          </div>
                          <p className="text-[11px] text-muted mt-1 flex items-center gap-1 truncate"><MapPin size={10} className="shrink-0" /> {b.location}</p>
                          <p className="text-[11px] text-muted mt-1 flex items-center gap-2 flex-wrap">
                            <span className="flex items-center gap-1"><Users size={10} /> {b.reporters.toLocaleString('en-NG')} reporter{b.reporters === 1 ? '' : 's'}</span>
                            <span className="flex items-center gap-1"><Calendar size={10} /> {b.date}</span>
                            <span className="flex items-center gap-1 font-semibold text-primary"><Receipt size={10} /> {naira(b.amount)}</span>
                          </p>
                          <p className="text-[10px] text-muted mt-1">Ref: <span className="font-semibold">{b.id}</span></p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Field-status filter */}
              {adopted.length > 0 && (
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <span className="text-[11px] font-black uppercase tracking-widest text-muted mr-1 flex items-center gap-1.5"><Filter size={12} /> Field status</span>
                  {([
                    { id: 'all', label: `All (${adopted.length})` },
                    { id: 'active', label: `Active (${activeAdoptedCount})` },
                    { id: 'inactive', label: `Inactive (${adopted.length - activeAdoptedCount})` },
                  ] as const).map(f => (
                    <button key={f.id} onClick={() => setAdoptedFilter(f.id)} aria-pressed={adoptedFilter === f.id}
                      className={`text-xs font-bold rounded-lg px-3 py-1.5 border transition-colors ${
                        adoptedFilter === f.id
                          ? 'bg-accent/10 text-accent border-accent/40'
                          : 'border-default text-muted hover:text-primary hover:bg-dim'
                      }`}>
                      {f.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {filteredAdopted.map(a => {
                  const active = isReporterActive(a.id);
                  return (
                    <div key={a.id} className={`card p-4 flex items-center gap-3.5 ${active ? '' : 'border-amber-500/40'}`}>
                      <Avatar name={a.name} color={a.color} size={48} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-primary truncate">{a.name}</p>
                          {active ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20">
                              <CheckCircle2 size={10} /> Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              <Info size={10} /> Inactive on field
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted mt-1 flex items-center gap-1 truncate"><MapPin size={10} /> {a.puName} · {a.ward}</p>
                        <p className="text-[11px] text-muted mt-1 flex items-center gap-2">
                          <span className="flex items-center gap-1"><Calendar size={10} /> {a.date}</span>
                          <span className="flex items-center gap-1 font-semibold text-primary"><Receipt size={10} /> {naira(a.amount)}</span>
                        </p>
                        {!active && (
                          <button onClick={() => setReplaceFor(a)}
                            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-accent border border-accent/40 hover:bg-accent/10 rounded-lg px-3 py-1.5 transition-colors">
                            <RefreshCw size={13} /> Replace free
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {adopted.length > 0 && filteredAdopted.length === 0 && (
                <p className="text-sm text-muted text-center py-8">
                  No {adoptedFilter === 'active' ? 'active' : 'inactive'} reporters right now.
                </p>
              )}
            </>
          )}
        </>
      )}

      {/* ══════════════════ DONATE ══════════════════ */}
      {mode === 'donate' && (
        <DonateSection
          variant={variant}
          initialAmount={seedAmount}
          initialAllocation={seedAllocation}
          onGoFind={() => { setMode('find'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          onDonated={(d) => {
            const today = new Date().toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' });
            const rec: DonationRecord = {
              id: 'DN-' + Date.now().toString().slice(-8),
              amount: d.amount, method: d.method, message: d.message || undefined,
              allocation: d.allocation,
              anonymous: d.anonymous || undefined,
              recurring: d.recurring || undefined,
              donorName: d.donorName || undefined,
              donorEmail: d.donorEmail || undefined,
              donorLocation: d.donorLocation || undefined,
              diaspora: d.diaspora || undefined,
              date: today, ts: Date.now(),
            };
            persistDonations([rec, ...donations]);
          }}
        />
      )}

      {/* ══════════════════ HISTORY ══════════════════ */}
      {!isPublic && mode === 'history' && (
        <>
          {transactions.length === 0 && legacyDonated === 0 ? (
            <div className="card p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-accent/10 grid place-items-center mx-auto mb-5"><History size={30} style={{ color: 'var(--accent)' }} /></div>
              <h2 className="font-display text-xl font-bold text-primary mb-2">No contributions yet</h2>
              <p className="text-sm text-muted mb-6 max-w-sm mx-auto">Once you adopt a reporter or donate to the platform, every payment will show up here as a record of your support.</p>
              <div className="flex items-center justify-center gap-2.5">
                <button onClick={() => setMode('find')} className="btn-primary inline-flex items-center gap-1.5"><Search size={15} /> Find Reporters</button>
                <button onClick={() => setMode('donate')} className="btn-secondary inline-flex items-center gap-1.5"><Gift size={15} /> Donate</button>
              </div>
            </div>
          ) : (
            <>
              {/* Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {[
                  { label: 'Total Contributed', value: naira(totalContributed), icon: Heart, color: '#db2777' },
                  { label: 'Adoption Payments', value: `${adopted.length} · ${naira(adoptedTotal)}`, icon: UserCheck, color: 'var(--accent)' },
                  { label: 'Donations', value: `${donations.length} · ${naira(donationsTotal)}`, icon: Gift, color: '#2563eb' },
                  { label: 'Transactions', value: transactions.length, icon: Receipt, color: '#7c3aed' },
                ].map(s => (
                  <div key={s.label} className="card p-4">
                    <div className="w-9 h-9 rounded-xl grid place-items-center mb-2.5" style={{ background: `color-mix(in srgb, ${s.color} 14%, transparent)` }}>
                      <s.icon size={16} style={{ color: s.color }} />
                    </div>
                    <p className="font-display text-lg font-bold text-primary leading-none truncate">{s.value}</p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1.5">{s.label}</p>
                  </div>
                ))}
              </div>

              {legacyDonated > 0 && (
                <div className="card p-4 mb-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-pink-500/10 grid place-items-center shrink-0"><Landmark size={18} className="text-pink-500" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-primary">Earlier donations</p>
                    <p className="text-[11px] text-muted">Contributions made before itemised receipts were available.</p>
                  </div>
                  <p className="text-sm font-bold text-primary shrink-0">{naira(legacyDonated)}</p>
                </div>
              )}

              {/* Transaction list */}
              {transactions.length > 0 && (
              <div className="card overflow-hidden">
                <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-dim">
                  <div className="flex items-center gap-2">
                    <FileText size={16} style={{ color: 'var(--accent)' }} />
                    <p className="text-sm font-bold text-primary">Contribution history</p>
                  </div>
                  <p className="text-[11px] text-muted">{transactions.length} record{transactions.length === 1 ? '' : 's'}</p>
                </div>
                <ul className="divide-y divide-[var(--border-dim)]">
                  {transactions.map(t => {
                    const isAdopt = t.kind === 'adopt';
                    return (
                      <li key={t.key} className="flex items-center gap-3.5 px-4 sm:px-5 py-3.5 hover:bg-dim transition-colors">
                        {isAdopt ? (
                          <Avatar name={t.title.replace('Adopted ', '')} color={t.color} size={42} />
                        ) : (
                          <div className="w-[42px] h-[42px] rounded-full grid place-items-center shrink-0" style={{ background: `color-mix(in srgb, ${t.color} 16%, transparent)` }}>
                            <Heart size={18} style={{ color: t.color }} className="fill-current" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-primary truncate">{t.title}</p>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isAdopt ? 'bg-accent/10 text-accent border-accent/20' : 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20'
                            }`}>{isAdopt ? 'Adoption' : 'Donation'}</span>
                          </div>
                          <p className="text-[11px] text-muted mt-1 flex items-center gap-1 truncate">
                            {isAdopt ? <MapPin size={10} /> : <CreditCard size={10} />} {t.sub}
                          </p>
                          {t.message && <p className="text-[11px] text-secondary mt-1 italic truncate">“{t.message}”</p>}
                          <p className="text-[11px] text-muted mt-1 flex items-center gap-2 flex-wrap">
                            <span className="flex items-center gap-1"><Calendar size={10} /> {t.date}</span>
                            <span className="flex items-center gap-1"><Receipt size={10} /> {t.ref}</span>
                          </p>
                        </div>
                        <p className="text-sm font-bold text-primary shrink-0">{naira(t.amount)}</p>
                      </li>
                    );
                  })}
                </ul>
              </div>
              )}
              <p className="flex items-start gap-1.5 text-[11px] text-muted mt-3 leading-snug">
                <ShieldCheck size={13} className="shrink-0 mt-px text-accent" />
                This is a demonstration record kept on your device — no real charges were made.
              </p>
            </>
          )}
        </>
      )}

      {/* ══════════════════ STICKY CART BAR ══════════════════ */}
      {cart.length > 0 && !checkout && (
        <div className="fixed bottom-0 inset-x-0 z-40 px-4 pb-4 sm:px-6 lg:pl-72 pointer-events-none">
          <div className="max-w-[1140px] mx-auto pointer-events-auto">
            <div className="card border-accent/40 shadow-lg flex items-center gap-3 px-4 py-3"
              style={{ boxShadow: '0 10px 40px rgba(0,0,0,0.25)' }}>
              <div className="w-10 h-10 rounded-xl bg-accent/10 grid place-items-center shrink-0">
                <UserCheck size={18} style={{ color: 'var(--accent)' }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-primary leading-none">{cart.length} reporter{cart.length > 1 ? 's' : ''} selected</p>
                <p className="text-[11px] text-muted mt-1 leading-none">Invoice total <span className="font-bold text-accent">{naira(cartTotal)}</span></p>
              </div>
              <button onClick={() => setCart([])} className="text-xs text-muted hover:text-secondary px-2 py-1 shrink-0">Clear</button>
              <button onClick={startCheckout} className="btn-primary flex items-center gap-1.5 shrink-0">
                <Receipt size={15} /> Review &amp; Pay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════ REPORTER SELECT MODAL ══════════════════ */}
      {openPUData && (
        <Overlay onClose={() => setOpenPU(null)}>
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-dim">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-muted">{openPUData.id} · {openPUData.ward}</p>
              <h3 className="font-display text-lg font-bold text-primary truncate">{openPUData.name}</h3>
              <p className="text-[11px] text-muted truncate">{openPUData.lga} · {openPUData.state}</p>
            </div>
            <button onClick={() => setOpenPU(null)} className="w-9 h-9 rounded-lg grid place-items-center hover:bg-dim text-muted shrink-0"><X size={18} /></button>
          </div>

          <div className="px-5 py-4 overflow-y-auto flex-1 flex flex-col gap-3">
            <p className="text-xs text-muted">Select the reporters you’d like to adopt. Each adoption is a {naira(ADOPT_FEE)} stipend.</p>
            {reportersFor(openPUData.id).map(r => {
              const locked = isLocked(r);
              const selected = cart.includes(r.id);
              const byOther = r.lockedByOther && !adoptedIds.has(r.id);
              return (
                <button key={r.id} disabled={locked} onClick={() => toggleCart(r.id)}
                  className={`w-full text-left rounded-xl border px-3.5 py-3 flex items-center gap-3 transition-all ${
                    locked ? 'border-dim bg-dim opacity-60 cursor-not-allowed'
                    : selected ? 'border-accent bg-accent/5 ring-2 ring-accent/30'
                    : 'border-default hover:bg-dim'
                  }`}>
                  <Avatar name={r.name} color={r.color} size={46} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-primary truncate">{r.name}</p>
                      {r.badge && <QualityBadge badge={r.badge} />}
                    </div>
                    <p className="text-[11px] text-muted mt-1">{r.accreditation}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {byOther ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-dim text-muted border border-dim"><Lock size={10} /> Adopted</span>
                    ) : adoptedIds.has(r.id) ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20"><CheckCircle2 size={10} /> Yours</span>
                    ) : (
                      <>
                        <span className="block text-sm font-bold text-primary">{naira(ADOPT_FEE)}</span>
                        <span className={`mt-1 inline-flex items-center justify-center w-6 h-6 rounded-md border ${selected ? 'bg-accent border-accent text-white' : 'border-default text-transparent'}`}>
                          <CheckCircle2 size={14} />
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="px-5 py-4 border-t border-dim flex items-center gap-3">
            <div className="flex-1">
              <p className="text-[11px] text-muted leading-none">Selected total</p>
              <p className="text-lg font-bold text-primary leading-tight mt-1">{naira(cartTotal)}</p>
            </div>
            <button onClick={() => setOpenPU(null)} className="btn-secondary">Done</button>
            <button onClick={startCheckout} disabled={cart.length === 0}
              className="btn-primary flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed">
              Checkout <ArrowRight size={15} />
            </button>
          </div>
        </Overlay>
      )}

      {/* ══════════════════ REPLACE REPORTER MODAL ══════════════════ */}
      {replaceFor && (() => {
        const candidates = replacementCandidates(replaceFor);
        return (
          <Overlay onClose={() => !escalating && setReplaceFor(null)}>
            {escalateTicket ? (
              /* Escalation confirmed */
              <div className="px-6 py-10 text-center overflow-y-auto">
                <div className="w-16 h-16 rounded-full bg-green-500/10 grid place-items-center mx-auto mb-5"><LifeBuoy size={32} className="text-green-500" /></div>
                <h3 className="font-display text-xl font-bold text-primary mb-2">Escalated to Admin Support</h3>
                <p className="text-sm text-muted max-w-sm mx-auto mb-1">
                  Your request to replace <strong className="text-primary">{replaceFor.name}</strong> at{' '}
                  <strong className="text-primary">{replaceFor.puName}</strong> has been sent to the admin team.
                  An admin will assign an active replacement and notify you — usually within 24 hours.
                </p>
                <p className="text-xs text-muted mb-6">Ticket reference: <span className="font-bold">{escalateTicket}</span></p>
                <button onClick={() => setReplaceFor(null)} className="btn-primary inline-flex items-center gap-1.5"><CheckCircle2 size={15} /> Done</button>
              </div>
            ) : (
            <>
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-dim">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-muted">Replace · no extra cost</p>
                <h3 className="font-display text-lg font-bold text-primary truncate">Swap out {replaceFor.name}</h3>
                <p className="text-[11px] text-muted truncate">{replaceFor.puName} · {replaceFor.ward}</p>
              </div>
              <button onClick={() => !escalating && setReplaceFor(null)} disabled={escalating}
                className="w-9 h-9 rounded-lg grid place-items-center hover:bg-dim text-muted shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"><X size={18} /></button>
            </div>

            <div className="px-5 py-4 overflow-y-auto flex-1 flex flex-col gap-3">
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-3 flex items-start gap-2.5">
                <Info size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-amber-700 dark:text-amber-300 leading-snug">
                  This reporter is not active on the field. Choose an available accredited reporter nearby to take over — your
                  <strong> {naira(replaceFor.amount)}</strong> stipend carries over with <strong>no extra charge</strong>.
                </p>
              </div>

              {candidates.length === 0 ? (
                <div className="text-center pt-8 pb-2">
                  <div className="w-12 h-12 rounded-full bg-dim grid place-items-center mx-auto mb-3"><Info size={22} className="text-muted" /></div>
                  <p className="text-sm font-bold text-primary mb-1">No available reporters nearby</p>
                  <p className="text-xs text-muted max-w-sm mx-auto">All accredited reporters in this area are currently adopted. Escalate to our admin team and they&apos;ll assign a replacement for you.</p>

                  <div className="text-left max-w-sm mx-auto mt-5">
                    <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2">Add a note for the admin team <span className="font-medium normal-case tracking-normal">(optional)</span></p>
                    <textarea value={escalateNote} onChange={e => setEscalateNote(e.target.value)} rows={2} disabled={escalating}
                      placeholder="e.g. Please prioritise — this is my home polling unit…" className="input-field resize-none mb-3" />
                    <button onClick={escalateToAdmin} disabled={escalating}
                      className="btn-primary w-full justify-center flex items-center gap-2 disabled:opacity-50">
                      {escalating ? <><Loader2 size={16} className="animate-spin" /> Escalating…</> : <><LifeBuoy size={15} /> Escalate to Admin Support</>}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {candidates.map(r => {
                    const rpu = POLLING_UNITS.find(p => p.id === r.puId)!;
                    const samePU = r.puId === replaceFor.puId;
                    return (
                      <div key={r.id} className="rounded-xl border border-default px-3.5 py-3 flex items-center gap-3 hover:bg-dim transition-colors">
                        <Avatar name={r.name} color={r.color} size={46} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-primary truncate">{r.name}</p>
                            {r.badge && <QualityBadge badge={r.badge} />}
                            {samePU && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">Same unit</span>}
                          </div>
                          <p className="text-[11px] text-muted mt-1 flex items-center gap-1 truncate"><MapPin size={10} /> {rpu.name} · {rpu.ward}</p>
                        </div>
                        <button onClick={() => confirmReplace(replaceFor, r)}
                          className="btn-primary text-xs px-3 py-2 flex items-center gap-1.5 shrink-0">
                          <RefreshCw size={13} /> Assign
                        </button>
                      </div>
                    );
                  })}

                  {/* Escalation fallback when none of the candidates fit */}
                  <div className="rounded-xl border border-dashed border-default px-3.5 py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3 mt-1">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <LifeBuoy size={16} className="text-accent shrink-0 mt-0.5" />
                      <p className="text-[11px] text-muted leading-snug">
                        None of these a good fit? Escalate to our admin team and they&apos;ll find and assign a replacement for you.
                      </p>
                    </div>
                    <button onClick={escalateToAdmin} disabled={escalating}
                      className="btn-secondary text-xs px-3 py-2 inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50">
                      {escalating ? <><Loader2 size={13} className="animate-spin" /> Escalating…</> : <><LifeBuoy size={13} /> Escalate to admin</>}
                    </button>
                  </div>
                </>
              )}
            </div>
            </>
            )}
          </Overlay>
        );
      })()}

      {/* ══════════════════ CHECKOUT MODAL ══════════════════ */}
      {checkout && (
        <Overlay onClose={() => !processing && setCheckout(false)}>
          {receipt ? (
            /* Success */
            <div className="px-6 py-10 text-center overflow-y-auto">
              <div className="w-16 h-16 rounded-full bg-green-500/10 grid place-items-center mx-auto mb-5"><CheckCircle2 size={34} className="text-green-500" /></div>
              <h3 className="font-display text-xl font-bold text-primary mb-2">Payment Successful</h3>
              <p className="text-sm text-muted max-w-sm mx-auto mb-1">You’ve adopted <strong className="text-primary">{paidCount} reporter{paidCount > 1 ? 's' : ''}</strong> for <strong className="text-primary">{diasporaPay ? fx(paidTotal, payCurrency) : naira(paidTotal)}</strong>{diasporaPay && <span> (≈ {naira(paidTotal)})</span>}.</p>
              <p className="text-xs text-muted mb-6">Reference: <span className="font-bold">{receipt}</span> · paid via {PAY_METHODS.find(m => m.id === payMethod)?.name}</p>
              <button onClick={finishCheckout} className="btn-primary inline-flex items-center gap-1.5"><UserCheck size={15} /> {isPublic ? 'Done — Keep Exploring' : 'View My Adopted Reporters'}</button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-dim">
                <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2"><Receipt size={18} style={{ color: 'var(--accent)' }} /> Adoption Invoice</h3>
                <button onClick={() => !processing && setCheckout(false)} className="w-9 h-9 rounded-lg grid place-items-center hover:bg-dim text-muted"><X size={18} /></button>
              </div>

              <div className="px-5 py-4 overflow-y-auto flex-1">
                {/* Line items */}
                <div className="rounded-xl border border-dim overflow-hidden mb-4">
                  {cart.map(id => {
                    const r = REPORTERS.find(x => x.id === id)!;
                    const pu = POLLING_UNITS.find(p => p.id === r.puId)!;
                    return (
                      <div key={id} className="flex items-center gap-3 px-3.5 py-3 border-b border-dim last:border-0">
                        <Avatar name={r.name} color={r.color} size={38} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-primary truncate">{r.name}</p>
                          <p className="text-[11px] text-muted truncate">{pu.id} · {pu.name}</p>
                        </div>
                        <span className="text-sm font-bold text-primary shrink-0">{diasporaPay ? fx(ADOPT_FEE, payCurrency) : naira(ADOPT_FEE)}</span>
                        <button onClick={() => toggleCart(id)} disabled={processing}
                          className="text-muted hover:text-red-500 shrink-0 disabled:opacity-30 disabled:cursor-not-allowed"><X size={15} /></button>
                      </div>
                    );
                  })}
                  {cart.length === 0 && <p className="text-sm text-muted text-center py-6">No reporters selected.</p>}
                </div>

                {/* Receipt details — admin-only, never displayed publicly */}
                <ReceiptDetailsFields
                  name={adoptName} email={adoptEmail} location={adoptLocation}
                  diaspora={diasporaPay} error={adoptError} disabled={processing}
                  onName={v => { setAdoptName(v); setAdoptError(''); }}
                  onEmail={v => { setAdoptEmail(v); setAdoptError(''); }}
                  onLocation={v => { setAdoptLocation(v); setAdoptError(''); }}
                />

                {/* Diaspora option */}
                <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mb-4 cursor-pointer hover:bg-dim/50 transition-colors">
                  <input type="checkbox" checked={diasporaPay} disabled={processing} onChange={e => { setDiasporaPay(e.target.checked); setAdoptLocation(''); setAdoptError(''); }}
                    className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
                  <span>
                    <span className="text-sm font-bold text-primary block">I&apos;m adopting from the diaspora</span>
                    <span className="text-[11px] text-muted leading-snug block mt-0.5">Tick this to complete your payment in your own currency — US Dollars, Pounds Sterling, Euros or Canadian Dollars.</span>
                  </span>
                </label>

                {diasporaPay && <CurrencyGrid value={payCurrency} onChange={setPayCurrency} disabled={processing} />}

                {/* Totals */}
                <div className="rounded-xl bg-dim border border-dim px-4 py-3 mb-5 text-sm">
                  <div className="flex justify-between text-muted"><span>{cart.length} × {diasporaPay ? fx(ADOPT_FEE, payCurrency) : naira(ADOPT_FEE)} stipend</span><span>{diasporaPay ? fx(cartTotal, payCurrency) : naira(cartTotal)}</span></div>
                  <div className="flex justify-between text-muted mt-1.5"><span>Processing fee</span><span className="text-green-600 dark:text-green-400 font-semibold">Free</span></div>
                  <div className="border-t border-default my-2.5" />
                  <div className="flex justify-between items-center"><span className="font-bold text-primary">Total due</span><span className="font-display text-xl font-bold text-accent">{diasporaPay ? fx(cartTotal, payCurrency) : naira(cartTotal)}</span></div>
                  {diasporaPay && <p className="text-[11px] text-muted mt-1.5 text-right">≈ {naira(cartTotal)} at the estimated rate</p>}
                </div>

                {/* Payment methods */}
                <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Choose payment method</p>
                <PaymentPicker value={payMethod} onChange={setPayMethod} />

                {/* Anonymity option — gates public display only, receipt details stay admin-only */}
                <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mt-4 cursor-pointer hover:bg-dim/50 transition-colors">
                  <input type="checkbox" checked={adoptAnon} disabled={processing} onChange={e => setAdoptAnon(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
                  <span>
                    <span className="text-sm font-semibold text-primary block">Don&apos;t display my name or profile publicly as a donor on the platform</span>
                    <span className="text-[11px] text-muted leading-snug block mt-0.5">Your gift will be recorded as “Anonymous” anywhere donors are shown.</span>
                  </span>
                </label>

                <p className="flex items-start gap-1.5 text-[11px] text-muted mt-3 leading-snug">
                  <ShieldCheck size={13} className="shrink-0 mt-px text-accent" />
                  Payments are processed securely by your selected gateway. This is a demonstration — no real charge is made.
                </p>
              </div>

              <div className="px-5 py-4 border-t border-dim flex items-center gap-3">
                <button onClick={() => setCheckout(false)} disabled={processing} className="btn-secondary disabled:opacity-50">Back</button>
                <button onClick={payNow} disabled={!payMethod || cart.length === 0 || processing}
                  className="btn-primary flex-1 justify-center flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                  {processing ? <><Loader2 size={16} className="animate-spin" /> Processing…</> : <><Lock size={15} /> Pay {diasporaPay ? fx(cartTotal, payCurrency) : naira(cartTotal)}</>}
                </button>
              </div>
            </>
          )}
        </Overlay>
      )}

      {/* NOWPayments / MoonPay crypto checkout for the adoption invoice */}
      {adoptCrypto && (
        <CryptoPayModal
          amountNgn={paidItems.length * ADOPT_FEE}
          anonymous={adoptAnon}
          provider={adoptCrypto}
          initialName={adoptName.trim()}
          initialEmail={adoptEmail.trim()}
          location={adoptLocation.trim() ? `${adoptLocation.trim()}${diasporaPay ? ' (diaspora)' : ', Nigeria'}` : undefined}
          purpose={`Reporter adoption (${paidItems.length} reporter${paidItems.length > 1 ? 's' : ''})`}
          foldToLedger={false}
          /* Stored on the invoice: confirmation (even via post-refresh
             reconciliation) idempotently writes the adoption records,
             stamping receiptRef with the crypto payment id. */
          fulfillment={{
            storageKey: ADOPTED_KEY,
            matchField: 'receiptRef',
            records: buildAdoptionRecords(paidItems, '', adoptCrypto) as unknown as Array<Record<string, unknown>>,
          }}
          onClose={() => setAdoptCrypto(null)}
          onConfirmed={rec => {
            /* Records were materialized by the crypto ledger — sync page state. */
            try { setAdopted(JSON.parse(localStorage.getItem(ADOPTED_KEY) || '[]')); } catch { /* ignore */ }
            emitCommunityChange();
            setReceipt(rec.id);
          }}
        />
      )}

      {/* ══════════════════ BULK SPONSORSHIP CHECKOUT ══════════════════ */}
      {bulkTarget && (() => {
        const bulkCount = bulkTarget.reporters;
        const bulkTotal = bulkTarget.amount;
        const bulkPaidTotal = bulkTarget.amount;
        return (
          <Overlay onClose={() => !bulkProcessing && setBulkTarget(null)}>
            {bulkReceipt ? (
              /* Success */
              <div className="px-6 py-10 text-center overflow-y-auto">
                <div className="w-16 h-16 rounded-full bg-green-500/10 grid place-items-center mx-auto mb-5"><CheckCircle2 size={34} className="text-green-500" /></div>
                <h3 className="font-display text-xl font-bold text-primary mb-2">Bulk Sponsorship Successful</h3>
                <p className="text-sm text-muted max-w-sm mx-auto mb-1">
                  You&apos;ve sponsored all <strong className="text-primary">{bulkPaidCount} eyewitness reporter{bulkPaidCount > 1 ? 's' : ''}</strong> in{' '}
                  <strong className="text-primary">{bulkTarget.name}</strong> for{' '}
                  <strong className="text-primary">{bulkDiaspora ? fx(bulkPaidTotal, bulkCurrency) : naira(bulkPaidTotal)}</strong>{bulkDiaspora && <span> (≈ {naira(bulkPaidTotal)})</span>}.
                </p>
                <p className="text-xs text-muted mb-6">Reference: <span className="font-bold">{bulkReceipt}</span> · paid via {PAY_METHODS.find(m => m.id === bulkMethod)?.name}</p>
                <button onClick={finishBulk} className="btn-primary inline-flex items-center gap-1.5"><UserCheck size={15} /> {isPublic ? 'Done — Keep Exploring' : 'View My Adopted Reporters'}</button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-dim">
                  <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2"><Layers size={18} style={{ color: 'var(--accent)' }} /> Bulk Sponsorship</h3>
                  <button onClick={() => !bulkProcessing && setBulkTarget(null)} className="w-9 h-9 rounded-lg grid place-items-center hover:bg-dim text-muted"><X size={18} /></button>
                </div>

                <div className="px-5 py-4 overflow-y-auto flex-1">
                  {/* Area summary */}
                  <div className="rounded-xl border border-dim overflow-hidden mb-4">
                    <div className="flex items-center gap-3 px-3.5 py-3.5">
                      <span className="w-11 h-11 rounded-xl bg-accent/10 grid place-items-center shrink-0"><Landmark size={20} style={{ color: 'var(--accent)' }} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-black uppercase tracking-widest text-accent">{bulkTarget.level}</p>
                        <p className="text-sm font-bold text-primary truncate">{bulkTarget.name}</p>
                        <p className="text-[11px] text-muted truncate flex items-center gap-1"><MapPin size={11} className="shrink-0" /> {bulkTarget.location}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-primary">{bulkCount.toLocaleString('en-NG')} reporter{bulkCount === 1 ? '' : 's'}</p>
                        <p className="text-[11px] text-muted">{bulkDiaspora ? fx(ADOPT_FEE, bulkCurrency) : naira(ADOPT_FEE)} each</p>
                      </div>
                    </div>
                  </div>

                  {/* Receipt details — admin-only, never displayed publicly */}
                  <ReceiptDetailsFields
                    name={bulkName} email={bulkEmail} location={bulkLocation}
                    diaspora={bulkDiaspora} error={bulkError} disabled={bulkProcessing}
                    onName={v => { setBulkName(v); setBulkError(''); }}
                    onEmail={v => { setBulkEmail(v); setBulkError(''); }}
                    onLocation={v => { setBulkLocation(v); setBulkError(''); }}
                  />

                  {/* Diaspora option */}
                  <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mb-4 cursor-pointer hover:bg-dim/50 transition-colors">
                    <input type="checkbox" checked={bulkDiaspora} disabled={bulkProcessing} onChange={e => { setBulkDiaspora(e.target.checked); setBulkLocation(''); setBulkError(''); }}
                      className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
                    <span>
                      <span className="text-sm font-bold text-primary block">I&apos;m sponsoring from the diaspora</span>
                      <span className="text-[11px] text-muted leading-snug block mt-0.5">Tick this to complete your payment in your own currency — US Dollars, Pounds Sterling, Euros or Canadian Dollars.</span>
                    </span>
                  </label>

                  {bulkDiaspora && <CurrencyGrid value={bulkCurrency} onChange={setBulkCurrency} disabled={bulkProcessing} />}

                  {/* Totals */}
                  <div className="rounded-xl bg-dim border border-dim px-4 py-3 mb-5 text-sm">
                    <div className="flex justify-between text-muted"><span>{bulkCount.toLocaleString('en-NG')} × {bulkDiaspora ? fx(ADOPT_FEE, bulkCurrency) : naira(ADOPT_FEE)} stipend</span><span>{bulkDiaspora ? fx(bulkTotal, bulkCurrency) : naira(bulkTotal)}</span></div>
                    <div className="flex justify-between text-muted mt-1.5"><span>Processing fee</span><span className="text-green-600 dark:text-green-400 font-semibold">Free</span></div>
                    <div className="border-t border-default my-2.5" />
                    <div className="flex justify-between items-center"><span className="font-bold text-primary">Total due</span><span className="font-display text-xl font-bold text-accent">{bulkDiaspora ? fx(bulkTotal, bulkCurrency) : naira(bulkTotal)}</span></div>
                    {bulkDiaspora && <p className="text-[11px] text-muted mt-1.5 text-right">≈ {naira(bulkTotal)} at the estimated rate</p>}
                  </div>

                  {/* Payment methods */}
                  <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Choose payment method</p>
                  <PaymentPicker value={bulkMethod} onChange={setBulkMethod} />

                  {/* Anonymity option — gates public display only, receipt details stay admin-only */}
                  <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mt-4 cursor-pointer hover:bg-dim/50 transition-colors">
                    <input type="checkbox" checked={bulkAnon} disabled={bulkProcessing} onChange={e => setBulkAnon(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
                    <span>
                      <span className="text-sm font-semibold text-primary block">Don&apos;t display my name or profile publicly as a donor on the platform</span>
                      <span className="text-[11px] text-muted leading-snug block mt-0.5">Your gift will be recorded as “Anonymous” anywhere donors are shown.</span>
                    </span>
                  </label>

                  <p className="flex items-start gap-1.5 text-[11px] text-muted mt-3 leading-snug">
                    <ShieldCheck size={13} className="shrink-0 mt-px text-accent" />
                    Payments are processed securely by your selected gateway. This is a demonstration — no real charge is made.
                  </p>
                </div>

                <div className="px-5 py-4 border-t border-dim flex items-center gap-3">
                  <button onClick={() => setBulkTarget(null)} disabled={bulkProcessing} className="btn-secondary disabled:opacity-50">Back</button>
                  <button onClick={payBulk} disabled={!bulkMethod || bulkCount === 0 || bulkProcessing}
                    className="btn-primary flex-1 justify-center flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                    {bulkProcessing ? <><Loader2 size={16} className="animate-spin" /> Processing…</> : <><Lock size={15} /> Pay {bulkDiaspora ? fx(bulkTotal, bulkCurrency) : naira(bulkTotal)}</>}
                  </button>
                </div>
              </>
            )}
          </Overlay>
        );
      })()}

      {/* NOWPayments / MoonPay crypto checkout for the bulk sponsorship */}
      {bulkCrypto && bulkTarget && (
        <CryptoPayModal
          amountNgn={bulkTarget.amount}
          anonymous={bulkAnon}
          provider={bulkCrypto}
          initialName={bulkName.trim()}
          initialEmail={bulkEmail.trim()}
          location={bulkLocation.trim() ? `${bulkLocation.trim()}${bulkDiaspora ? ' (diaspora)' : ', Nigeria'}` : undefined}
          purpose={`Bulk sponsorship — ${bulkTarget.name} (${bulkTarget.reporters.toLocaleString('en-NG')} reporters)`}
          foldToLedger={false}
          /* Stored on the invoice: confirmation (even via post-refresh
             reconciliation) idempotently writes the sponsorship record,
             stamping its id with the crypto payment id. */
          fulfillment={{
            storageKey: BULK_SPONSOR_KEY,
            matchField: 'id',
            records: [buildBulkRecord(bulkTarget, bulkCrypto)] as unknown as Array<Record<string, unknown>>,
          }}
          onClose={() => setBulkCrypto(null)}
          onConfirmed={rec => {
            /* Record was materialized by the crypto ledger — sync page state. */
            try { setBulkSponsorships(JSON.parse(localStorage.getItem(BULK_SPONSOR_KEY) || '[]')); } catch { /* ignore */ }
            emitCommunityChange();
            setBulkPaidCount(bulkTarget.reporters);
            setBulkReceipt(rec.id);
          }}
        />
      )}
    </div>
  );
}

/* ─── Modal overlay shell (bottom sheet on mobile, centered on desktop) ───── */
function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div role="dialog" aria-modal="true"
        className="relative w-full sm:max-w-lg bg-card border border-default rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[88vh] sm:max-h-[85vh] animate-[slideUp_.2s_ease-out]">
        {children}
      </div>
    </div>
  );
}

/* ─── Bulk sponsorship panel — LIVE funding requirement per area ──────────
   Figures are fetched from /api/donations-coverage, the exact same endpoint
   and coverage model behind the public Donations page's "State-by-State"
   chart, so the funding requirement shown here per state / LGA / ward / PU
   always matches the reality on the home Donations page. */
const FUND_COLOR = '#16a34a';

interface CovChild {
  id: string; name: string; kind: 'state' | 'lga' | 'ward';
  pus: number; wards?: number; lgas?: number;
  reportersNeeded: number; reportersRegistered: number; coverage: number;
}
interface CovUnit {
  code: string; delimiter: string; name: string; registered: number;
  reporters: number; status: string;
}
interface CovPayload {
  level: 'national' | 'state' | 'lga' | 'ward';
  scope: { id: string; name: string };
  children?: CovChild[];
  units?: CovUnit[];
}

interface BulkRow {
  key: string;      // hierarchical area key, doubles as sponsorship id
  id: string;
  name: string;
  sub: string;
  level: BulkTarget['level'];
  total: number;    // reporters needed in the area (5 per polling unit)
  funded: number;   // reporters already funded / registered
  amount: number;   // remaining × ₦5,000
  sponsored: boolean;
}

type Crumb = { id: string; name: string };

/* ─── Compact pager (used by the PU grid and the bulk-sponsorship rows) ──── */
function Pager({ page, pageCount, total, pageSize, onPage, className = '', scrollToTopOnChange = false }: {
  page: number; pageCount: number; total: number; pageSize: number;
  onPage: (p: number) => void; className?: string; scrollToTopOnChange?: boolean;
}) {
  if (pageCount <= 1) return null;
  const from = page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  const go = (p: number) => {
    onPage(Math.max(0, Math.min(pageCount - 1, p)));
    if (scrollToTopOnChange && typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <p className="text-[11px] text-muted">
        <strong className="text-primary">{from.toLocaleString('en-NG')}–{to.toLocaleString('en-NG')}</strong> of{' '}
        <strong className="text-primary">{total.toLocaleString('en-NG')}</strong>
      </p>
      <div className="flex items-center gap-1.5">
        <button onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous page"
          className="w-8 h-8 rounded-lg border border-default grid place-items-center text-secondary hover:text-primary hover:bg-dim disabled:opacity-40 disabled:pointer-events-none">
          <ChevronLeft size={15} />
        </button>
        <span className="text-[11px] font-bold text-secondary px-1 tabular-nums">
          {page + 1} / {pageCount.toLocaleString('en-NG')}
        </span>
        <button onClick={() => go(page + 1)} disabled={page >= pageCount - 1} aria-label="Next page"
          className="w-8 h-8 rounded-lg border border-default grid place-items-center text-secondary hover:text-primary hover:bg-dim disabled:opacity-40 disabled:pointer-events-none">
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

/* Build a fund-status row from a coverage child, honouring sponsorships. */
function childToRow(c: CovChild, baseKey: string, sponsoredKeys: Set<string>): BulkRow {
  const prefix = c.kind === 'state' ? 'st:' : c.kind === 'lga' ? 'lg:' : 'wd:';
  const key = (baseKey ? baseKey + '|' : '') + prefix + c.id;
  const sponsored = sponsoredKeys.has(key);
  const funded = sponsored ? c.reportersNeeded : Math.min(c.reportersNeeded, c.reportersRegistered);
  const gap = c.reportersNeeded - funded;
  const sub = c.kind === 'state'
    ? `${c.lgas ?? 0} LGAs · ${c.pus.toLocaleString('en-NG')} PUs`
    : c.kind === 'lga'
      ? `${c.wards ?? 0} wards · ${c.pus.toLocaleString('en-NG')} PUs`
      : `${c.pus.toLocaleString('en-NG')} polling units`;
  const level: BulkTarget['level'] = c.kind === 'state' ? 'State' : c.kind === 'lga' ? 'LGA' : 'Ward';
  return { key, id: c.id, name: c.name, sub, level, total: c.reportersNeeded, funded, amount: gap * ADOPT_FEE, sponsored };
}

/* Sponsor CTA / status badge for a fund row. */
function SponsorAction({ row, location, onSponsor, compact = false }: {
  row: BulkRow; location: string; onSponsor: (t: BulkTarget) => void; compact?: boolean;
}) {
  const remaining = row.total - row.funded;
  if (row.sponsored) return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent bg-accent/10 border border-accent/20 rounded-lg px-2.5 py-1.5 shrink-0">
      <BadgeCheck size={12} /> Sponsored by you
    </span>
  );
  if (remaining === 0) return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-green-600 dark:text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-2.5 py-1.5 shrink-0">
      <CheckCircle2 size={12} /> Fully funded
    </span>
  );
  return (
    <button
      onClick={() => onSponsor({ level: row.level, areaKey: row.key, name: row.name, location, reporters: remaining, amount: row.amount })}
      className={`btn-primary inline-flex items-center gap-1 shrink-0 ${compact ? 'text-[11px] px-2.5 py-1.5' : 'text-xs px-3 py-1.5'}`}>
      <HandCoins size={13} /> Sponsor all
    </button>
  );
}

/* One LGA / ward row inside the drilldown modal. */
function FundRow({ row, location, onSponsor, onDrill }: {
  row: BulkRow; location: string; onSponsor: (t: BulkTarget) => void; onDrill?: () => void;
}) {
  const fundedPct = row.total > 0 ? (row.funded / row.total) * 100 : 0;
  const remaining = row.total - row.funded;
  return (
    <div className="px-4 py-3 border-b border-dim last:border-b-0 hover:bg-glow/50 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <button onClick={onDrill} disabled={!onDrill}
          className={`flex-1 min-w-0 text-left group ${onDrill ? 'cursor-pointer' : 'cursor-default'}`}
          aria-label={onDrill ? `Drill into ${row.name}` : row.name}>
          <div className="flex items-baseline gap-1.5 mb-1">
            <span className={`text-[12px] font-bold text-primary truncate ${onDrill ? 'group-hover:text-accent transition-colors' : ''}`}>{row.name}</span>
            <span className="text-[10px] text-muted shrink-0">{row.sub}</span>
            {onDrill && <ChevronRight size={12} className="ml-auto text-muted group-hover:text-accent shrink-0 transition-colors" />}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-2.5 rounded-full overflow-hidden bg-dim">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, fundedPct)}%`, background: FUND_COLOR }} />
            </div>
            <span className="w-9 text-right text-[10px] font-data font-bold" style={{ color: FUND_COLOR }}>{fundedPct.toFixed(0)}%</span>
          </div>
          <p className="text-[10px] text-muted mt-0.5">
            <span className="font-bold" style={{ color: FUND_COLOR }}>{row.funded.toLocaleString('en-NG')}</span> of {row.total.toLocaleString('en-NG')} reporters funded
          </p>
        </button>
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 sm:w-60">
          <div className="text-right min-w-0">
            <p className="text-[13px] font-bold text-primary truncate">{remaining === 0 ? '—' : nairaShort(row.amount)}</p>
            <p className="text-[10px] text-muted">{remaining === 0 ? 'nothing needed' : `${remaining.toLocaleString('en-NG')} unfunded`}</p>
          </div>
          <SponsorAction row={row} location={location} onSponsor={onSponsor} compact />
        </div>
      </div>
    </div>
  );
}

function BulkSponsorPanel({ sponsoredKeys, onSponsor }: { sponsoredKeys: Set<string>; onSponsor: (t: BulkTarget) => void }) {
  const [open, setOpen] = useState(true);
  const [states, setStates] = useState<CovChild[] | null>(null);
  const [stateId, setStateId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CovPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  /* Drilldown modal: LGA list → wards of one LGA */
  const [modalOpen, setModalOpen] = useState(false);
  const [modalLga, setModalLga] = useState<Crumb | null>(null);
  const [wardData, setWardData] = useState<CovPayload | null>(null);
  const [wardLoading, setWardLoading] = useState(false);

  /* National snapshot → state dropdown options (alphabetical). */
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true); setError(false);
    fetch('/api/donations-coverage', { cache: 'no-store', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error('bad status'); return r.json(); })
      .then((p: CovPayload) => {
        const list = [...(p.children ?? [])].sort((a, b) => a.name.localeCompare(b.name));
        setStates(list);
        setStateId(prev => prev ?? list[0]?.id ?? null);
      })
      .catch(err => { if ((err as Error).name !== 'AbortError') { setError(true); setLoading(false); } });
    return () => ctrl.abort();
  }, [reloadKey]);

  /* Per-state detail (its LGAs) whenever the dropdown changes. */
  useEffect(() => {
    if (!stateId) return;
    const ctrl = new AbortController();
    setLoading(true); setError(false);
    fetch(`/api/donations-coverage?state=${encodeURIComponent(stateId)}`, { cache: 'no-store', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error('bad status'); return r.json(); })
      .then((p: CovPayload) => { setDetail(p); setLoading(false); })
      .catch(err => { if ((err as Error).name !== 'AbortError') { setError(true); setLoading(false); } });
    return () => ctrl.abort();
  }, [stateId, reloadKey]);

  /* Ward list when an LGA is opened inside the modal. */
  useEffect(() => {
    if (!stateId || !modalLga) { setWardData(null); return; }
    const ctrl = new AbortController();
    setWardData(null);
    setWardLoading(true);
    fetch(`/api/donations-coverage?state=${encodeURIComponent(stateId)}&lga=${encodeURIComponent(modalLga.id)}`, { cache: 'no-store', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error('bad status'); return r.json(); })
      .then((p: CovPayload) => { setWardData(p); setWardLoading(false); })
      .catch(err => { if ((err as Error).name !== 'AbortError') setWardLoading(false); });
    return () => ctrl.abort();
  }, [stateId, modalLga]);

  const selState = useMemo(() => states?.find(s => s.id === stateId) ?? null, [states, stateId]);
  const stateRow = useMemo(() => selState ? childToRow(selState, '', sponsoredKeys) : null, [selState, sponsoredKeys]);
  const stateBaseKey = stateId ? 'st:' + stateId : '';

  const lgaRows = useMemo<BulkRow[]>(() => {
    if (!detail?.children) return [];
    return [...detail.children].sort((a, b) => a.name.localeCompare(b.name)).map(c => childToRow(c, stateBaseKey, sponsoredKeys));
  }, [detail, stateBaseKey, sponsoredKeys]);

  const wardRows = useMemo<BulkRow[]>(() => {
    if (!wardData?.children || !modalLga) return [];
    return [...wardData.children].sort((a, b) => a.name.localeCompare(b.name)).map(c => childToRow(c, stateBaseKey + '|lg:' + modalLga.id, sponsoredKeys));
  }, [wardData, modalLga, stateBaseKey, sponsoredKeys]);

  const topGapLgas = useMemo(() => [...lgaRows].sort((a, b) => (b.total - b.funded) - (a.total - a.funded)).slice(0, 4), [lgaRows]);

  const stateFunded = stateRow?.funded ?? 0;
  const stateTotal = stateRow?.total ?? 0;
  const stateGap = stateTotal - stateFunded;
  const statePct = stateTotal > 0 ? (stateFunded / stateTotal) * 100 : 0;

  function closeModal() { setModalOpen(false); setModalLga(null); }

  return (
    <div className="card p-4 sm:p-5 mb-5">
      {/* Header — title + state dropdown (mirrors the Ekiti LGA Turnout Drilldown) */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-accent/10 grid place-items-center shrink-0"><Layers size={18} style={{ color: 'var(--accent)' }} /></span>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-primary leading-tight">Bulk Sponsorship</h2>
            <p className="text-xs text-muted mt-0.5 leading-snug">
              Pick a state, see its live funding stats and sponsor every unfunded reporter — {naira(ADOPT_FEE)} per reporter,
              {' '}{REAL_REPORTERS_PER_PU} per polling unit. Figures match the Donations page.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <select value={stateId ?? ''} onChange={e => { setStateId(e.target.value); closeModal(); }}
              disabled={!states} aria-label="Select a state to sponsor"
              className="input-field text-xs py-2 pr-8 pl-3 appearance-none cursor-pointer font-semibold">
              {!states && <option value="">Loading states…</option>}
              {states?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          </div>
          <button onClick={() => setOpen(o => !o)} aria-expanded={open}
            className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline">
            {open ? 'Hide' : 'Show'} <ChevronRight size={13} className={`transition-transform ${open ? 'rotate-90' : ''}`} />
          </button>
        </div>
      </div>

      {open && (
        <>
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="rounded-xl border border-dim p-4 animate-pulse">
                  <div className="h-3 w-1/3 rounded bg-dim mb-3" />
                  <div className="h-2.5 w-full rounded-full bg-dim mb-2" />
                  <div className="h-2.5 w-2/3 rounded-full bg-dim" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && (
            <div className="text-center py-8">
              <p className="text-sm font-bold text-primary mb-1">Couldn&apos;t load live funding data</p>
              <p className="text-xs text-muted mb-4">The live figures from the Donations page are temporarily unavailable.</p>
              <button onClick={() => setReloadKey(k => k + 1)} className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-1.5">
                <RefreshCw size={13} /> Try again
              </button>
            </div>
          )}

          {!loading && !error && stateRow && selState && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                {/* identity + stats */}
                <div className="rounded-xl border border-dim p-4 bg-glow">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">State</p>
                  <p className="font-display text-lg font-black text-primary mb-3">{selState.name}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'LGAs', value: (selState.lgas ?? 0).toLocaleString('en-NG') },
                      { label: 'Polling Units', value: selState.pus.toLocaleString('en-NG') },
                      { label: 'Reporters Needed', value: stateTotal.toLocaleString('en-NG') },
                      { label: 'Reporters Funded', value: stateFunded.toLocaleString('en-NG') },
                    ].map(s => (
                      <div key={s.label}>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{s.label}</p>
                        <p className="text-sm font-black text-primary font-data mt-0.5">{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* funding ratio + sponsor CTA */}
                <div className="rounded-xl border border-dim p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Reporter Funding</p>
                  <div className="h-3 rounded-full overflow-hidden bg-dim flex">
                    <div className="h-full transition-all duration-500" style={{ width: `${Math.min(100, statePct)}%`, background: FUND_COLOR }} />
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {[
                      { label: 'Funded', value: stateFunded, color: FUND_COLOR },
                      { label: 'Still unfunded', value: stateGap, color: '#64748b' },
                    ].map(g => (
                      <div key={g.label} className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: `${g.color}1a` }}>
                          <Users size={16} style={{ color: g.color }} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-display text-lg font-black font-data leading-none" style={{ color: g.color }}>
                              {stateTotal > 0 ? ((g.value / stateTotal) * 100).toFixed(1) : '0.0'}%
                            </span>
                            <span className="text-[11px] font-semibold text-secondary">{g.label}</span>
                          </div>
                          <p className="text-[10px] text-muted font-data mt-0.5">{g.value.toLocaleString('en-NG')} reporters</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-dim flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-primary truncate">{stateGap === 0 ? '—' : nairaShort(stateRow.amount)}</p>
                      <p className="text-[10px] text-muted">{stateGap === 0 ? 'nothing needed' : 'to fund the whole state'}</p>
                    </div>
                    <SponsorAction row={stateRow} location="Nigeria" onSponsor={onSponsor} />
                  </div>
                </div>

                {/* most underfunded LGAs */}
                <div className="rounded-xl border border-dim p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Most Underfunded LGAs</p>
                  <div className="space-y-3">
                    {topGapLgas.map(l => {
                      const pct = l.total > 0 ? (l.funded / l.total) * 100 : 0;
                      return (
                        <div key={l.key} className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full grid place-items-center shrink-0" style={{ background: '#0ea5e91a' }}>
                            <MapPin size={16} style={{ color: '#0ea5e9' }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[11px] font-semibold text-secondary truncate">{l.name}</span>
                              <span className="font-display text-sm font-black font-data shrink-0" style={{ color: '#0ea5e9' }}>{pct.toFixed(0)}%</span>
                            </div>
                            <div className="h-2 rounded-full overflow-hidden bg-dim">
                              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, pct)}%`, background: '#0ea5e9' }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {topGapLgas.length === 0 && <p className="text-xs text-muted">No LGA data available.</p>}
                  </div>
                </div>
              </div>

              {/* LGA/ward drilldown trigger */}
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-dim bg-glow p-4">
                <div className="flex items-start gap-2.5">
                  <Network size={16} className="text-accent shrink-0 mt-0.5" />
                  <p className="text-xs text-muted leading-relaxed">
                    Go deeper into <span className="font-bold text-primary">{selState.name}</span> — see the live funding gap for each of its{' '}
                    <span className="font-bold text-primary">{selState.lgas ?? 0}</span> LGAs, drill down to individual wards, and sponsor exactly the area you care about.
                  </p>
                </div>
                <button type="button" onClick={() => { setModalOpen(true); setModalLga(null); }}
                  className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                  <Network size={14} /> Sponsor an LGA or Ward
                </button>
              </div>
              <p className="flex items-center gap-1.5 text-[10px] text-muted mt-2.5">
                <Info size={11} className="shrink-0" /> Funding figures are live from the Donations page coverage model — the green bar shows reporters already funded in each area.
              </p>
            </>
          )}
        </>
      )}

      {/* LGA → ward drilldown modal */}
      {modalOpen && selState && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true"
          aria-label={`Sponsor areas in ${selState.name}`}
          onKeyDown={e => { if (e.key === 'Escape') closeModal(); }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl overflow-hidden border border-dim bg-card shadow-2xl">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-dim shrink-0">
              {modalLga && (
                <button onClick={() => setModalLga(null)} aria-label="Back to LGAs"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary border border-dim shrink-0">
                  <ArrowLeft size={15} />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-primary truncate">
                  {modalLga ? `${modalLga.name} — sponsor a ward` : `${selState.name} — sponsor an LGA`}
                </p>
                <p className="text-[11px] text-muted truncate">
                  {modalLga
                    ? `${wardRows.length || '…'} wards · ${modalLga.name} LGA, ${selState.name}`
                    : `${lgaRows.length} LGAs · live funding figures`}
                </p>
              </div>
              <button onClick={closeModal} aria-label="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary border border-transparent hover:border-dim shrink-0">
                <X size={16} />
              </button>
            </div>
            <div className="overflow-y-auto touch-scroll">
              {!modalLga ? (
                lgaRows.map(r => (
                  <FundRow key={r.key} row={r} location={selState.name}
                    onSponsor={t => { closeModal(); onSponsor(t); }}
                    onDrill={() => setModalLga({ id: r.id, name: r.name })} />
                ))
              ) : wardLoading ? (
                <div className="py-10 text-center">
                  <Loader2 size={18} className="animate-spin mx-auto text-muted mb-2" />
                  <p className="text-xs text-muted">Loading wards…</p>
                </div>
              ) : (
                <>
                  {wardRows.map(r => (
                    <FundRow key={r.key} row={r} location={`${modalLga.name} · ${selState.name}`}
                      onSponsor={t => { closeModal(); onSponsor(t); }} />
                  ))}
                  {wardRows.length === 0 && <p className="text-sm text-muted text-center py-8">No wards found.</p>}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Donate section ─────────────────────────────────────────────────────── */
type Allocation = 'stipend' | 'platform' | 'verification' | 'most';

const ALLOC_OPTIONS: { id: Allocation; label: string; color: string }[] = [
  { id: 'stipend', label: 'Reporter Stipends', color: '#16a34a' },
  { id: 'platform', label: 'Platform & Tech', color: '#3b82f6' },
  { id: 'verification', label: 'Verification', color: '#8b5cf6' },
  { id: 'most', label: 'Where needed most', color: '#64748b' },
];

/* ── Hero impact stats ──────────────────────────────────────────────────────
   National figures from /api/donations-coverage highlighting where support is
   needed most: the state with the weakest reporter coverage, the state with
   the biggest stipend-funding gap, national coverage and time to election. */
function HeroImpactStats() {
  const [data, setData] = useState<{
    scope: { reportersNeeded: number; reportersRegistered: number; coverage: number };
    daysToElection: number;
    constants: { STIPEND_PER_REPORTER: number };
    children: { id: string; name: string; coverage: number; reportersNeeded: number; reportersRegistered: number }[];
  } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/donations-coverage', { cache: 'no-store', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error('failed'); return r.json(); })
      .then(d => setData(d))
      .catch(() => { if (!ctrl.signal.aborted) setFailed(true); });
    return () => ctrl.abort();
  }, []);

  if (failed) return null;

  let stats: { label: string; value: string; sub: string; icon: React.ElementType; color: string }[] = [];
  if (data && data.children.length > 0) {
    const stipend = data.constants.STIPEND_PER_REPORTER;
    // children arrive sorted by coverage ascending → weakest coverage first
    const weakest = data.children[0];
    // biggest absolute stipend-funding gap (unfunded reporters × stipend)
    const gapOf = (c: { reportersNeeded: number; reportersRegistered: number }) => (c.reportersNeeded - c.reportersRegistered) * stipend;
    const biggestGap = data.children.reduce((a, b) => gapOf(b) > gapOf(a) ? b : a);
    const natGap = data.scope.reportersNeeded - data.scope.reportersRegistered;
    stats = [
      {
        label: 'Reporters needed most', value: weakest.name,
        sub: `${weakest.coverage.toFixed(0)}% covered · ${(weakest.reportersNeeded - weakest.reportersRegistered).toLocaleString('en-NG')} reporters short`,
        icon: Users, color: '#f43f5e',
      },
      {
        label: 'Funding needed most', value: biggestGap.name,
        sub: `${nairaShort(gapOf(biggestGap))} in stipends still unfunded`,
        icon: HandCoins, color: '#f59e0b',
      },
      {
        label: 'National coverage', value: `${data.scope.coverage.toFixed(1)}%`,
        sub: `${natGap.toLocaleString('en-NG')} of ${data.scope.reportersNeeded.toLocaleString('en-NG')} reporters still needed`,
        icon: ShieldCheck, color: 'var(--accent)',
      },
      {
        label: 'Days to election', value: String(data.daysToElection),
        sub: 'to place every eyewitness on the ground',
        icon: Calendar, color: '#3b82f6',
      },
    ];
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mt-5">
      {stats.length > 0 ? stats.map(s => (
        <div key={s.label} className="rounded-xl bg-card/70 backdrop-blur border border-default px-3 py-2.5">
          <s.icon size={15} style={{ color: s.color }} />
          <p className="font-display text-lg sm:text-xl font-bold text-primary leading-none mt-1.5 truncate">{s.value}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-1">{s.label}</p>
          <p className="text-[10px] text-muted mt-0.5 leading-snug">{s.sub}</p>
        </div>
      )) : Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-xl bg-card/70 backdrop-blur border border-default px-3 py-2.5 animate-pulse">
          <div className="h-3.5 w-3.5 rounded bg-dim" />
          <div className="h-5 w-24 rounded bg-dim mt-2" />
          <div className="h-2.5 w-28 rounded bg-dim mt-2" />
        </div>
      ))}
    </div>
  );
}

/* ── Campaign progress sidebar ──────────────────────────────────────────────
   Live totals from /api/donations-coverage (same source as the public
   Donations page), layered with this browser's own recorded contributions so
   the figures stay consistent with /donations. */
type CampaignTotals = {
  totalRaised: number; donorCount: number;
  localRaised: number; diasporaRaised: number;
  stipendRaised: number; stipendTarget: number;
  platformRaised: number; platformTarget: number;
  verificationRaised: number; verificationTarget: number;
};

function CampaignProgressSidebar() {
  const [totals, setTotals] = useState<CampaignTotals | null>(null);
  const [failed, setFailed] = useState(false);
  const [community, setCommunity] = useState({ donatedTotal: 0, contributions: 0 });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/donations-coverage', { cache: 'no-store', signal: ctrl.signal })
      .then(r => { if (!r.ok) throw new Error('failed'); return r.json(); })
      .then(d => setTotals(d.totals as CampaignTotals))
      .catch(() => { if (!ctrl.signal.aborted) setFailed(true); });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    const sync = () => {
      const c = getCommunityContributions();
      setCommunity({ donatedTotal: c.donatedTotal, contributions: c.contributions });
    };
    sync();
    return onCommunityChange(sync);
  }, []);

  // Same overlay rule as the public /donations page: this browser's recorded
  // contributions count toward the grand total, the local (in-Nigeria) split
  // and the donor count — budget buckets stay as the API reports them.
  const t = totals && {
    ...totals,
    totalRaised: totals.totalRaised + community.donatedTotal,
    localRaised: totals.localRaised + community.donatedTotal,
    donorCount: totals.donorCount + community.contributions,
  };

  const pctOf = (a: number, b: number) => b > 0 ? Math.min(100, (a / b) * 100) : 0;

  const budgets = t ? [
    { label: 'Field Stipend Budget', raised: t.stipendRaised, target: t.stipendTarget, color: 'var(--accent)', icon: HandCoins },
    { label: 'Platform Development', raised: t.platformRaised, target: t.platformTarget, color: '#3b82f6', icon: Layers },
    { label: 'Data Verification', raised: t.verificationRaised, target: t.verificationTarget, color: '#8b5cf6', icon: ShieldCheck },
  ] : [];

  const localPct = t ? pctOf(t.localRaised, t.localRaised + t.diasporaRaised) : 0;

  return (
    <>
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-1"><TrendingUp size={16} style={{ color: 'var(--accent)' }} /><p className="text-sm font-bold text-primary">Campaign progress</p></div>
        {t ? (
          <>
            <p className="text-[11px] text-muted mb-1.5">Raised so far across all donors, by budget.</p>
            <p className="font-display text-2xl font-bold text-primary mb-3">{naira(t.totalRaised)} <span className="text-xs font-semibold text-muted">from {t.donorCount.toLocaleString('en-NG')} donors</span></p>
            {budgets.map(b => {
              const p = pctOf(b.raised, b.target);
              const Icon = b.icon;
              return (
                <div key={b.label} className="mb-3.5 last:mb-0">
                  <div className="flex justify-between gap-2 text-[11px] mb-1">
                    <span className="text-secondary font-medium flex items-center gap-1.5"><Icon size={12} style={{ color: b.color }} /> {b.label}</span>
                    <span className="font-bold text-primary shrink-0">{p >= 10 ? Math.round(p) : p.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-dim overflow-hidden"><div className="h-full rounded-full" style={{ width: `${b.raised > 0 ? Math.max(p, 1) : 0}%`, background: b.color }} /></div>
                  <p className="text-[10px] text-muted mt-1">{nairaShort(b.raised)} raised of {nairaShort(b.target)} target</p>
                </div>
              );
            })}
          </>
        ) : failed ? (
          <p className="text-xs text-muted py-4">Unable to load live campaign figures right now.</p>
        ) : (
          <div className="py-6 flex justify-center text-muted"><Loader2 size={18} className="animate-spin" /></div>
        )}
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 mb-1"><Globe2 size={16} style={{ color: 'var(--accent)' }} /><p className="text-sm font-bold text-primary">Local vs Diaspora giving</p></div>
        {t ? (
          <>
            <p className="text-[11px] text-muted mb-3">Contributions from within Nigeria vs Nigerians in the diaspora.</p>
            <div className="h-2.5 rounded-full bg-dim overflow-hidden flex mb-3">
              <div className="h-full" style={{ width: `${localPct}%`, background: 'var(--accent)' }} />
              <div className="h-full flex-1" style={{ background: '#8b5cf6' }} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-dim p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted flex items-center gap-1"><MapPin size={10} style={{ color: 'var(--accent)' }} /> Local (Nigeria)</p>
                <p className="font-data text-sm font-black text-primary mt-1">{nairaShort(t.localRaised)}</p>
                <p className="text-[10px] text-muted">{localPct.toFixed(0)}% of total</p>
              </div>
              <div className="rounded-xl bg-dim p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted flex items-center gap-1"><Globe2 size={10} style={{ color: '#8b5cf6' }} /> Diaspora</p>
                <p className="font-data text-sm font-black text-primary mt-1">{nairaShort(t.diasporaRaised)} <span className="text-[10px] font-bold text-muted">≈ {usd(t.diasporaRaised)}</span></p>
                <p className="text-[10px] text-muted">{(100 - localPct).toFixed(0)}% of total</p>
              </div>
            </div>
          </>
        ) : failed ? (
          <p className="text-xs text-muted py-4">Figures unavailable.</p>
        ) : (
          <div className="py-6 flex justify-center text-muted"><Loader2 size={18} className="animate-spin" /></div>
        )}
      </div>
    </>
  );
}

function DonateSection({ variant = 'subscriber', onDonated, onGoFind, initialAmount, initialAllocation }: {
  variant?: 'subscriber' | 'public';
  onDonated: (d: { amount: number; method: string; message: string; allocation: Allocation; anonymous: boolean; recurring: boolean; donorName: string; donorEmail: string; donorLocation: string; diaspora: boolean }) => void;
  onGoFind: () => void;
  initialAmount?: number;
  initialAllocation?: Allocation;
}) {
  const isPublic = variant === 'public';
  const PRESETS_NGN = [1000, 5000, 10000, 25000, 50000];
  const [diaspora, setDiaspora] = useState(false);
  const [currency, setCurrency] = useState<DiasporaCurrency>('USD');
  const [amount, setAmount] = useState<number>(5000);
  const [custom, setCustom] = useState(initialAmount && initialAmount > 0 ? String(initialAmount) : '');
  const [message, setMessage] = useState('');
  const [allocation, setAllocation] = useState<Allocation>(initialAllocation ?? 'stipend');
  const [method, setMethod] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState<{ amount: number; currency: DiasporaCurrency | null; recurring: boolean } | null>(null);
  const [stipendPrompt, setStipendPrompt] = useState(false);
  const [monthly, setMonthly] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [cryptoOpen, setCryptoOpen] = useState<'nowpayments' | 'moonpay' | null>(null);
  /* Receipt details — admin-only, never displayed publicly (even for
     anonymous gifts, so the team can still send the payment receipt). */
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [donorLocation, setDonorLocation] = useState('');
  const [detailsError, setDetailsError] = useState('');

  /* Deep-linked amount/allocation can arrive after mount (read from the URL). */
  useEffect(() => {
    if (initialAmount && initialAmount > 0) setCustom(String(initialAmount));
  }, [initialAmount]);
  useEffect(() => {
    if (initialAllocation) setAllocation(initialAllocation);
  }, [initialAllocation]);

  const cur = DIASPORA_CURRENCIES[currency];
  const PRESETS = diaspora ? cur.presets : PRESETS_NGN;
  const effective = custom ? Math.max(0, parseInt(custom.replace(/\D/g, '') || '0', 10)) : amount;
  const fmtAmt = (n: number) => (diaspora ? cur.symbol + n.toLocaleString('en-US') : naira(n));

  function toggleDiaspora(on: boolean) {
    setDiaspora(on);
    setAmount(on ? DIASPORA_CURRENCIES[currency].presets[1] : 5000);
    setCustom('');
    /* The state list and country list are different — a previous selection
       from the other list is no longer valid, so clear it. */
    setDonorLocation('');
    setDetailsError('');
  }

  function switchCurrency(c: DiasporaCurrency) {
    setCurrency(c);
    setAmount(DIASPORA_CURRENCIES[c].presets[1]);
    setCustom('');
  }

  function donate() {
    if (!method || effective <= 0 || processing) return;
    /* Receipt details are required so the admin team can send the payment receipt. */
    if (!donorName.trim() || !donorEmail.trim() || !donorLocation.trim()) {
      setDetailsError(`Please fill in your name, email and ${diaspora ? 'country of residence' : 'state'} so we can send your receipt.`);
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(donorEmail.trim())) {
      setDetailsError('Please enter a valid email address for your receipt.');
      return;
    }
    /* Reporter stipends are funded through adoption — direct the subscriber to
       Find Reporters instead of completing a generic donation. */
    if (allocation === 'stipend') {
      setStipendPrompt(true);
      return;
    }
    /* NOWPayments / MoonPay → crypto checkout pop-up. Amount/frequency/anonymity
       come from this form; the modal only asks for the cryptocurrency. Confirmed
       crypto gifts are recorded in the crypto ledger (which already folds
       into the community/transparency ledgers), so we do NOT call onDonated. */
    if (method === 'nowpayments' || method === 'moonpay') {
      setCryptoOpen(method);
      return;
    }
    setProcessing(true);
    setTimeout(() => {
      // The community ledger tracks naira, so diaspora gifts are converted at the selected currency's estimated rate.
      onDonated({
        amount: diaspora ? effective * cur.rate : effective, method: method!, message: message.trim(),
        allocation, anonymous, recurring: monthly,
        donorName: donorName.trim(), donorEmail: donorEmail.trim(), donorLocation: donorLocation.trim(), diaspora,
      });
      setProcessing(false);
      setDone({ amount: effective, currency: diaspora ? currency : null, recurring: monthly });
    }, 1500);
  }

  if (done !== null) {
    return (
      <div className="card p-12 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-full bg-pink-500/10 grid place-items-center mx-auto mb-5"><Heart size={32} className="text-pink-500 fill-pink-500" /></div>
        <h2 className="font-display text-xl font-bold text-primary mb-2">Thank you for your support!</h2>
        <p className="text-sm text-muted max-w-sm mx-auto mb-6">Your {done.recurring ? 'monthly donation' : 'donation'} of <strong className="text-primary">{done.currency ? DIASPORA_CURRENCIES[done.currency].symbol + done.amount.toLocaleString('en-US') : naira(done.amount)}</strong>{done.currency && <span className="text-muted"> (≈ {naira(done.amount * DIASPORA_CURRENCIES[done.currency].rate)})</span>}{done.recurring && <span> every month</span>} helps NGelectionpolls keep election monitoring free, independent and transparent for everyone.</p>
        <button onClick={() => { setDone(null); setCustom(''); setMethod(null); }} className="btn-secondary inline-flex items-center gap-1.5"><Gift size={15} /> Make Another Donation</button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
      {/* Form */}
      <div className="lg:col-span-3 card p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-1"><Gift size={18} style={{ color: 'var(--accent)' }} /><h2 className="font-display text-lg font-bold text-primary">Donate to the platform</h2></div>
        <p className="text-sm text-muted mb-5">Support the wider mission beyond a single reporter — your gift funds technology, verification and nationwide coverage.</p>

        {isPublic && (
          <>
            {/* Give once / Monthly */}
            <div className="grid grid-cols-2 gap-0 p-1 rounded-full bg-dim border border-dim mb-2">
              <button onClick={() => setMonthly(false)} disabled={processing}
                className={`text-sm font-bold py-2 rounded-full transition-all ${!monthly ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-secondary'}`}>
                Give once
              </button>
              <button onClick={() => setMonthly(true)} disabled={processing}
                className={`text-sm font-bold py-2 rounded-full transition-all flex items-center justify-center gap-1.5 ${monthly ? 'bg-accent text-white shadow-sm' : 'text-muted hover:text-secondary'}`}>
                Monthly <Heart size={13} className={monthly ? 'fill-current' : 'text-pink-500 fill-pink-500'} />
              </button>
            </div>
            <p className="text-xs text-muted text-center mb-5">
              {monthly
                ? 'You’re giving monthly — steady support that keeps reporters in the field all year. Cancel anytime.'
                : <>Boost <span className="text-accent font-semibold">your impact</span> by giving monthly ↗</>}
            </p>
          </>
        )}

        {/* Receipt details — used by the admin team to send the payment receipt.
            Never displayed publicly, even for anonymous donations. */}
        <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Your details <span className="text-accent normal-case tracking-normal font-bold">(for your payment receipt)</span></p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2">
          <input value={donorName} onChange={e => { setDonorName(e.target.value); setDetailsError(''); }} disabled={processing}
            placeholder="Full name" className="input-field" />
          <input value={donorEmail} onChange={e => { setDonorEmail(e.target.value); setDetailsError(''); }} disabled={processing}
            type="email" placeholder="Email address" className="input-field" />
          <select value={donorLocation} onChange={e => { setDonorLocation(e.target.value); setDetailsError(''); }} disabled={processing}
            className={`input-field sm:col-span-2 appearance-none cursor-pointer ${donorLocation ? '' : 'text-muted'}`}>
            <option value="" disabled>{diaspora ? 'Select country of residence' : 'Select state (in Nigeria)'}</option>
            {(diaspora ? DIASPORA_COUNTRIES : NIGERIAN_STATES).map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        {detailsError && <p className="text-sm font-semibold text-red-500 mb-2">{detailsError}</p>}
        <p className="text-[11px] text-muted leading-snug mb-5">
          These details are used only to send your receipt of payment. They are never displayed publicly —
          if you donate anonymously, only the NGelectionpolls admin team can see them.
        </p>

        <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mb-5 cursor-pointer hover:bg-dim/50 transition-colors">
          <input type="checkbox" checked={diaspora} disabled={processing} onChange={e => toggleDiaspora(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
          <span>
            <span className="text-sm font-bold text-primary block">I&apos;m donating from the diaspora</span>
            <span className="text-[11px] text-muted leading-snug block mt-0.5">Tick this to complete your donation in your own currency — US Dollars, Pounds Sterling, Euros or Canadian Dollars.</span>
          </span>
        </label>

        {diaspora && (
          <>
            <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Your currency</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
              {(Object.keys(DIASPORA_CURRENCIES) as DiasporaCurrency[]).map(c => {
                const m = DIASPORA_CURRENCIES[c];
                return (
                  <button key={c} onClick={() => switchCurrency(c)} disabled={processing}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-all disabled:opacity-50 ${
                      currency === c ? 'border-accent bg-accent/5 ring-2 ring-accent/30' : 'border-default hover:border-accent/40'
                    }`}>
                    <span className="text-sm font-bold text-primary block">{m.flag} {c} ({m.symbol})</span>
                    <span className="text-[10px] text-muted block mt-0.5 leading-tight">{m.name} · {m.region}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-muted mb-5">Estimated rate: {cur.symbol}1 ≈ ₦{cur.rate.toLocaleString('en-NG')}.</p>
          </>
        )}

        <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Choose an amount {diaspora && <span className="text-accent normal-case tracking-normal font-bold">(in {cur.symbol} {currency})</span>}</p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
          {PRESETS.map(p => (
            <button key={p} onClick={() => { setAmount(p); setCustom(''); }}
              className={`text-sm font-bold py-2.5 rounded-xl border transition-all ${
                !custom && amount === p ? 'border-accent bg-accent/5 ring-2 ring-accent/30 text-primary' : 'border-default text-secondary hover:bg-dim'
              }`}>
              {diaspora ? cur.symbol + p.toLocaleString('en-US') : '₦' + p.toLocaleString('en-NG')}
            </button>
          ))}
        </div>
        <div className="relative mb-5">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted font-bold">{diaspora ? cur.symbol : '₦'}</span>
          <input value={custom} onChange={e => setCustom(e.target.value.replace(/\D/g, ''))} inputMode="numeric"
            placeholder="Enter a custom amount" className="input-field pl-8" />
        </div>

        <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Allocate to</p>
        <div className="grid grid-cols-2 gap-2 mb-5">
          {ALLOC_OPTIONS.map(a => (
            <button key={a.id} onClick={() => { setAllocation(a.id); if (a.id === 'stipend') setStipendPrompt(true); }} disabled={processing}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all disabled:opacity-50 ${
                allocation === a.id ? 'border-accent bg-accent/5 ring-2 ring-accent/30' : 'border-default hover:border-accent/40'
              }`}>
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: a.color }} />
              <span className="text-xs font-semibold text-secondary">{a.label}</span>
            </button>
          ))}
        </div>

        <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2">Leave a message <span className="font-medium normal-case tracking-normal">(optional)</span></p>
        <textarea value={message} onChange={e => setMessage(e.target.value)} rows={2}
          placeholder="A word of encouragement for the team…" className="input-field resize-none mb-5" />

        <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-2.5">Payment method</p>
        <PaymentPicker value={method} onChange={setMethod} />

        {isPublic && (
          <label className="flex items-start gap-2.5 rounded-xl border border-default p-3 mt-5 cursor-pointer hover:bg-dim/50 transition-colors">
            <input type="checkbox" checked={anonymous} disabled={processing} onChange={e => setAnonymous(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[var(--accent)] cursor-pointer" />
            <span>
              <span className="text-sm font-semibold text-primary block">Don&apos;t display my name or profile publicly as a donor on the platform</span>
              <span className="text-[11px] text-muted leading-snug block mt-0.5">Your gift will be recorded as “Anonymous” anywhere donors are shown.</span>
            </span>
          </label>
        )}

        <button onClick={donate} disabled={!method || effective <= 0 || processing}
          className="btn-primary w-full justify-center flex items-center gap-2 mt-5 disabled:opacity-40 disabled:cursor-not-allowed">
          {processing ? <><Loader2 size={16} className="animate-spin" /> Processing…</> : <><Heart size={15} /> Donate {effective > 0 ? fmtAmt(effective) : ''}{monthly ? ' monthly' : ''}</>}
        </button>
        <p className="flex items-start gap-1.5 text-[11px] text-muted mt-3 leading-snug">
          <ShieldCheck size={13} className="shrink-0 mt-px text-accent" />
          Secure checkout via your selected gateway. This is a demonstration — no real charge is made.
        </p>
      </div>

      {/* Campaign progress sidebar */}
      <div className="lg:col-span-2 flex flex-col gap-4">
        <CampaignProgressSidebar />

        <div className="card p-5" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 12%, var(--bg-card)), var(--bg-card))' }}>
          <Quote size={18} className="text-accent mb-2" />
          <p className="text-sm text-secondary italic leading-relaxed">“Independent eyewitnesses are the backbone of a credible election. Every contribution keeps them in the field.”</p>
          <p className="text-xs font-bold text-primary mt-3">— NGelectionpolls Integrity Team</p>
        </div>
      </div>

      {/* NOWPayments / MoonPay crypto checkout pop-up */}
      {cryptoOpen && (
        <CryptoPayModal
          amountNgn={diaspora ? effective * cur.rate : effective}
          monthly={monthly}
          anonymous={anonymous}
          provider={cryptoOpen}
          initialName={donorName.trim()}
          initialEmail={donorEmail.trim()}
          location={donorLocation.trim() ? `${donorLocation.trim()}${diaspora ? ' (diaspora)' : ', Nigeria'}` : undefined}
          onClose={() => { setCryptoOpen(null); setMethod(null); setCustom(''); }}
        />
      )}

      {/* Reporter Stipends → adopt directly prompt */}
      {stipendPrompt && (
        <Overlay onClose={() => setStipendPrompt(false)}>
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
            <p className="text-xs text-muted max-w-sm mx-auto mb-7">Each adoption funds a {naira(ADOPT_FEE)} field stipend for a specific reporter on election day.</p>
            <button onClick={() => { setStipendPrompt(false); onGoFind(); }} className="btn-primary inline-flex items-center gap-1.5">
              Click to Continue <ArrowRight size={15} />
            </button>
          </div>
        </Overlay>
      )}
    </div>
  );
}
