'use client';

/* ─────────────────────────────────────────────────────────────────────────────
   NGelectionpolls Store — "The Mandate Store"
   Concept: a civic merch storefront laid out like a transparency feed. Every
   product is a "post" from the official account; every purchase funds the
   election-monitoring platform. Front-end-only demo: cart persists to
   localStorage ('ng-store-cart'); checkout/payment is simulated (no backend).
   Hydration-safe: localStorage is read only after mount; all product data is
   static/deterministic (no Date/Math.random during render).
   ──────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useMemo } from 'react';
import {
  ShoppingCart, ShoppingBag, Shirt, Watch, BadgeCheck, Coffee, GlassWater,
  Sticker, Notebook, Plus, Minus, X, Search, Heart, Share2, Check, CheckCircle2,
  ShieldCheck, Truck, Zap, Waves, ArrowRight,
  ArrowLeft, Star, Sparkles, Lock, Trash2, Eye, Scale, BarChart3, Gift, HandCoins,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

/* ─── Types & data ──────────────────────────────────────────────────────────── */
type Category = 'Apparel' | 'Accessories' | 'Drinkware' | 'Stickers & Pins' | 'Stationery';

interface Product {
  id: string;
  name: string;
  short: string;
  category: Category;
  price: number;
  tagline: string;
  icon: typeof Shirt;
  from: string;
  to: string;
  badge?: string;
  backers: number;
  rating: number;
}

const PRODUCTS: Product[] = [
  { id: 'tee-accountability', name: '"Accountability" Heavyweight Tee', short: 'The Tee', category: 'Apparel', price: 12500, tagline: '320gsm organic cotton. Designed in Lagos.', icon: Shirt, from: '#15803d', to: '#052e16', badge: 'Bestseller', backers: 4218, rating: 4.9 },
  { id: 'hoodie-defend', name: '"Defend the Vote" Hoodie', short: 'The Hoodie', category: 'Apparel', price: 24000, tagline: 'Brushed fleece, embroidered crest.', icon: Shirt, from: '#0f766e', to: '#042f2e', badge: 'New', backers: 1890, rating: 4.8 },
  { id: 'cap-eyes', name: '"Eyes on 2027" Cap', short: 'The Cap', category: 'Apparel', price: 8500, tagline: 'Structured 6-panel, adjustable strap.', icon: Shirt, from: '#166534', to: '#14532d', backers: 2475, rating: 4.7 },
  { id: 'tote-watchdog', name: 'Watchdog Canvas Tote', short: 'The Tote', category: 'Accessories', price: 6500, tagline: 'Heavyweight canvas. Carry the cause.', icon: ShoppingBag, from: '#3f6212', to: '#1a2e05', backers: 3102, rating: 4.8 },
  { id: 'band-voter', name: 'Voter Wristbands (Pack of 5)', short: 'The Bands', category: 'Accessories', price: 3000, tagline: 'Silicone bands for your polling crew.', icon: Watch, from: '#0e7490', to: '#083344', backers: 5640, rating: 4.6 },
  { id: 'pin-transparency', name: 'Transparency Enamel Pin Set', short: 'The Pins', category: 'Stickers & Pins', price: 4500, tagline: 'Hard enamel, gold plating. 3-piece.', icon: BadgeCheck, from: '#a16207', to: '#451a03', badge: 'Limited', backers: 1344, rating: 4.9 },
  { id: 'mug-civic', name: '"Civic Duty" Ceramic Mug', short: 'The Mug', category: 'Drinkware', price: 5500, tagline: '350ml, dishwasher safe. Sip responsibly.', icon: Coffee, from: '#b45309', to: '#431407', backers: 2210, rating: 4.7 },
  { id: 'bottle-reporter', name: 'Field Reporter Water Bottle', short: 'The Bottle', category: 'Drinkware', price: 9000, tagline: 'Insulated steel. 12hr cold, 6hr hot.', icon: GlassWater, from: '#0369a1', to: '#082f49', backers: 1680, rating: 4.8 },
  { id: 'stickers-vote', name: '"Every Vote Counts" Sticker Pack', short: 'The Stickers', category: 'Stickers & Pins', price: 2500, tagline: 'Weatherproof vinyl. 10 designs.', icon: Sticker, from: '#15803d', to: '#14532d', backers: 6890, rating: 4.9 },
  { id: 'journal-ballot', name: 'Ballot Journal & Pen Set', short: 'The Journal', category: 'Stationery', price: 7500, tagline: 'A5 hardcover, dotted. Refillable pen.', icon: Notebook, from: '#4d7c0f', to: '#1a2e05', badge: 'New', backers: 980, rating: 4.7 },
];

const CATEGORIES: ('All' | Category)[] = ['All', 'Apparel', 'Accessories', 'Drinkware', 'Stickers & Pins', 'Stationery'];

const PAYMENT_METHODS = [
  { id: 'paystack', label: 'Paystack', desc: 'Card, bank & mobile money', icon: Zap },
  { id: 'flutterwave', label: 'Flutterwave', desc: 'Cards, transfers & USSD', icon: Waves },
  { id: 'smart-wallet', label: 'Smart Ballot Wallet', desc: 'Pay from your wallet balance', icon: HandCoins },
];

const IMPACT = [
  { icon: Eye, title: 'Eyewitness Network', desc: 'Equip & compensate field reporters at polling units nationwide.' },
  { icon: BarChart3, title: 'Public Result Dashboards', desc: 'Keep live collation data free and open for every Nigerian.' },
  { icon: ShieldCheck, title: 'AI Fact-Checking', desc: 'Power the engine that verifies submissions against official sheets.' },
  { icon: Scale, title: 'Electoral Legal Defense', desc: 'Back the legal teams that challenge irregularities in court.' },
];

const CART_KEY = 'ng-store-cart';
const DELIVERY_FEE = 1500;
const FREE_DELIVERY_OVER = 25000;
const DONATION_PRESETS = [500, 1000, 2000, 5000];

/* ─── Helpers ───────────────────────────────────────────────────────────────── */
function naira(n: number) {
  return '₦' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
const productById = (id: string) => PRODUCTS.find(p => p.id === id);

interface CartLine { id: string; qty: number; }

/* ─── Product visual (gradient "product shot") ──────────────────────────────── */
function ProductVisual({ p }: { p: Product }) {
  const Icon = p.icon;
  return (
    <div className="relative aspect-[4/3] overflow-hidden"
         style={{ backgroundImage: `linear-gradient(140deg, ${p.from} 0%, ${p.to} 100%)` }}>
      <div className="absolute inset-0 bg-grid-dark opacity-60" />
      <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full"
           style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.16), transparent 70%)' }} />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 sm:gap-3 px-3 sm:px-4 text-center">
        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center backdrop-blur-sm"
             style={{ background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)' }}>
          <Icon size={22} className="text-white sm:hidden" />
          <Icon size={26} className="text-white hidden sm:block" />
        </div>
        <span className="font-display font-extrabold text-white text-xl sm:text-[28px] leading-none tracking-tight drop-shadow">
          {p.short}
        </span>
      </div>
      <span className="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3 text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.18em] text-white/55">
        NGelectionpolls · Official
      </span>
      {p.badge && (
        <span className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white"
              style={{ background: 'rgba(0,0,0,0.32)', border: '1px solid rgba(255,255,255,0.25)' }}>
          {p.badge}
        </span>
      )}
    </div>
  );
}

/* ─── Brand avatar (used in social-style post header) ───────────────────────── */
function BrandAvatar({ size = 34 }: { size?: number }) {
  return (
    <div className="rounded-xl flex items-center justify-center shrink-0"
         style={{ width: size, height: size, background: 'var(--accent)' }}>
      <svg viewBox="0 0 32 32" fill="none" width={size * 0.6} height={size * 0.6}>
        <path d="M16 5 L27 10 L27 18 C27 23 21.8 27.2 16 29 C10.2 27.2 5 23 5 18 L5 10 Z" fill="white" fillOpacity="0.22" />
        <path d="M10.5 16.3 L14.5 20.3 L21.5 12.8" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/* ─── Product card (social "post" + commerce) ──────────────────────────────── */
function ProductCard({ p, qty, onAdd, onInc, onDec }: {
  p: Product; qty: number; onAdd: () => void; onInc: () => void; onDec: () => void;
}) {
  return (
    <article className="card card-hover overflow-hidden flex flex-col">
      {/* post header */}
      <div className="flex items-center gap-2 px-2.5 py-2 sm:px-3.5 sm:py-3">
        <BrandAvatar size={26} />
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1 text-[11px] sm:text-sm font-bold text-primary">
            <span className="truncate">NGelectionpolls Store</span>
            <BadgeCheck size={13} className="text-accent shrink-0" />
          </div>
          <span className="hidden sm:block text-[11px] text-muted">Official · funds the watch</span>
        </div>
      </div>

      <ProductVisual p={p} />

      <div className="p-2.5 sm:p-4 flex flex-col gap-2 sm:gap-3 flex-1">
        <div>
          <h3 className="font-display font-bold text-[13px] sm:text-[15px] text-primary leading-snug line-clamp-2">{p.name}</h3>
          <p className="hidden sm:block text-xs text-muted mt-1 leading-relaxed">{p.tagline}</p>
        </div>

        {/* engagement row */}
        <div className="flex items-center gap-2 sm:gap-4 text-[10px] sm:text-xs text-muted">
          <span className="inline-flex items-center gap-1 sm:gap-1.5">
            <Heart size={12} className="text-accent" fill="currentColor" />
            <span className="font-semibold text-secondary">{naira(p.backers).slice(1)}</span>
            <span className="hidden sm:inline">backed</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Star size={12} className="text-amber-500" fill="currentColor" />
            <span className="font-semibold text-secondary">{p.rating.toFixed(1)}</span>
          </span>
          <Share2 size={12} className="ml-auto hover:text-accent transition-colors cursor-pointer" />
        </div>

        <div className="mt-auto pt-0.5 sm:pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-1.5">
          <div className="leading-none min-w-0">
            <span className="font-display font-extrabold text-base sm:text-xl text-primary truncate block">{naira(p.price)}</span>
          </div>
          {qty === 0 ? (
            <button onClick={onAdd} className="btn-primary w-full sm:w-auto justify-center py-2 px-3 sm:py-2.5 sm:px-4 text-xs rounded-lg sm:rounded-xl shrink-0">
              <Plus size={15} /> Add
            </button>
          ) : (
            <div className="flex items-center justify-between sm:justify-start gap-1 rounded-lg sm:rounded-xl p-1 shrink-0" style={{ background: 'var(--border-dim)' }}>
              <button onClick={onDec} aria-label="Decrease" className="w-8 h-8 rounded-md sm:rounded-lg bg-surface flex items-center justify-center text-primary hover:text-accent transition-colors">
                <Minus size={14} />
              </button>
              <span className="w-7 text-center font-bold text-sm text-primary font-data">{qty}</span>
              <button onClick={onInc} aria-label="Increase" className="w-8 h-8 rounded-md sm:rounded-lg flex items-center justify-center text-white transition-colors" style={{ background: 'var(--accent)' }}>
                <Plus size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/* ─── Main page ─────────────────────────────────────────────────────────────── */
export default function StorePage() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [activeCat, setActiveCat] = useState<'All' | Category>('All');
  const [query, setQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [donationStr, setDonationStr] = useState('');

  // checkout flow
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [step, setStep] = useState<0 | 1 | 2>(0); // 0 details · 1 payment · 2 done
  const [placing, setPlacing] = useState(false);
  const [order, setOrder] = useState<{ id: string; total: number } | null>(null);
  const [payment, setPayment] = useState('paystack');
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', city: '', state: '' });

  // hydrate cart from localStorage (browser only)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        setCart(parsed.filter((l: unknown): l is CartLine =>
          !!l && typeof l === 'object' && typeof (l as CartLine).id === 'string' &&
          typeof (l as CartLine).qty === 'number' && !!productById((l as CartLine).id)));
      }
    } catch { /* ignore corrupted storage */ }
    setHydrated(true);
  }, []);

  // persist cart (skip until hydrated so we never overwrite stored cart with [])
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* quota */ }
  }, [cart, hydrated]);

  // lock body scroll when an overlay is open
  useEffect(() => {
    const open = drawerOpen || checkoutOpen;
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen, checkoutOpen]);

  const qtyOf = (id: string) => cart.find(l => l.id === id)?.qty ?? 0;
  const addToCart = (id: string) => setCart(c => c.some(l => l.id === id) ? c.map(l => l.id === id ? { ...l, qty: l.qty + 1 } : l) : [...c, { id, qty: 1 }]);
  const decFromCart = (id: string) => setCart(c => c.flatMap(l => l.id === id ? (l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []) : [l]));
  const removeLine = (id: string) => setCart(c => c.filter(l => l.id !== id));
  const clearCart = () => setCart([]);

  const itemCount = cart.reduce((n, l) => n + l.qty, 0);
  const subtotal = cart.reduce((s, l) => s + (productById(l.id)?.price ?? 0) * l.qty, 0);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
  const donation = Math.max(0, Math.floor(Number(donationStr)) || 0);
  const total = subtotal + delivery + donation;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(p =>
      (activeCat === 'All' || p.category === activeCat) &&
      (q === '' || p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)));
  }, [activeCat, query]);

  const openCheckout = () => { setDrawerOpen(false); setStep(0); setOrder(null); setCheckoutOpen(true); };
  const detailsValid = form.name && form.email && form.phone && form.address && form.city && form.state;

  const placeOrder = () => {
    setPlacing(true);
    const captured = total;
    window.setTimeout(() => {
      setOrder({ id: 'NG-' + Date.now().toString().slice(-6), total: captured });
      setPlacing(false);
      setStep(2);
      clearCart();
      setDonationStr('');
    }, 1300);
  };

  const closeCheckout = () => {
    if (placing) return; // don't allow dismissal mid-payment
    setCheckoutOpen(false);
    if (order) { setForm({ name: '', email: '', phone: '', address: '', city: '', state: '' }); setPayment('paystack'); }
  };

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden grain"
               style={{ backgroundImage: 'linear-gradient(160deg, #052e16 0%, #0a2912 55%, #071a0c 100%)' }}>
        <div className="absolute inset-0 bg-grid-dark opacity-70" />
        <div className="absolute -top-24 -right-24 w-[28rem] h-[28rem] rounded-full"
             style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.22), transparent 70%)' }} />
        <div className="section-wrapper relative z-10 py-10 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 sm:gap-10 items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-semibold mb-4 sm:mb-6"
                    style={{ background: 'rgba(34,197,94,0.14)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.25)' }}>
                <Sparkles size={13} /> The Official Mandate Store
              </span>
              <h1 className="font-display font-extrabold text-white text-3xl sm:text-5xl lg:text-[3.4rem] leading-[1.05] tracking-tight">
                Wear the watch.<br />
                <span className="gradient-text">Fund the truth.</span>
              </h1>
              <p className="mt-4 sm:mt-5 text-sm sm:text-lg max-w-xl leading-relaxed" style={{ color: 'rgba(187,247,208,0.78)' }}>
                Every tee, tote and pin is a vote for a transparent ballot. <span className="text-white font-semibold">100% of profit</span> powers our eyewitness network, public dashboards and fact-checking engine — building a more robust, accountable electoral process in Nigeria.
              </p>
              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row flex-wrap gap-3">
                <a href="#shop" className="btn-primary px-6 py-3.5 rounded-xl text-sm justify-center w-full sm:w-auto">
                  Shop the collection <ArrowRight size={16} />
                </a>
                <button onClick={() => setDrawerOpen(true)} className="cta-ghost-link px-6 py-3.5 justify-center w-full sm:w-auto">
                  <ShoppingCart size={16} /> View basket {itemCount > 0 && `(${itemCount})`}
                </button>
              </div>
            </div>

            {/* floating product chips */}
            <div className="hidden lg:grid grid-cols-2 gap-4">
              {PRODUCTS.slice(0, 4).map((p, i) => {
                const Icon = p.icon;
                return (
                  <div key={p.id} className={`rounded-2xl p-4 backdrop-blur-md ${i % 2 ? 'translate-y-6' : ''}`}
                       style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-3"
                         style={{ backgroundImage: `linear-gradient(140deg, ${p.from}, ${p.to})` }}>
                      <Icon size={20} className="text-white" />
                    </div>
                    <p className="text-sm font-bold text-white leading-tight">{p.short}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'rgba(187,247,208,0.7)' }}>{naira(p.price)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Storefront ── */}
      <main id="shop" className="section-wrapper py-12 sm:py-16 flex-1">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="badge-green mb-3">The Collection</span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-primary">Built for the road to 2027</h2>
            <p className="text-sm text-muted mt-1.5">Premium materials. Honest pricing. Every order is a stand for democracy.</p>
          </div>
        </div>

        {/* sticky filter + search + cart bar */}
        <div className="sticky top-[64px] z-30 -mx-2 px-2 py-3 mb-6 bg-page/90 backdrop-blur-md">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-1 px-1 lg:flex-1">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setActiveCat(c)}
                  className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border ${
                    activeCat === c ? 'text-white border-transparent' : 'text-secondary border-default hover:border-accent bg-surface'
                  }`}
                  style={activeCat === c ? { background: 'var(--accent)' } : undefined}>
                  {c}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1 lg:w-64">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search merch…"
                       className="input-field pl-10 py-2.5" />
              </div>
              <button onClick={() => setDrawerOpen(true)}
                className="relative btn-primary py-2.5 px-4 rounded-xl shrink-0">
                <ShoppingCart size={17} />
                <span className="hidden sm:inline">Basket</span>
                {itemCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-white text-accent text-[11px] font-bold flex items-center justify-center border-2"
                        style={{ borderColor: 'var(--accent)' }}>
                    {itemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-14 h-14 rounded-2xl bg-dim flex items-center justify-center mx-auto mb-4">
              <Search size={22} className="text-muted" />
            </div>
            <p className="text-primary font-semibold">No products match your search</p>
            <p className="text-sm text-muted mt-1">Try a different category or keyword.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            {filtered.map(p => (
              <ProductCard key={p.id} p={p} qty={qtyOf(p.id)}
                onAdd={() => addToCart(p.id)} onInc={() => addToCart(p.id)} onDec={() => decFromCart(p.id)} />
            ))}
          </div>
        )}

        {/* ── Where your money goes ── */}
        <section className="mt-16 sm:mt-20">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <span className="badge-green mb-3">Your impact</span>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-primary">Where every naira goes</h2>
            <p className="text-sm text-muted mt-2 leading-relaxed">
              This isn't just merch. Profits from the Mandate Store are reinvested, in full, into the tools and people that keep Nigeria's elections honest.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {IMPACT.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card p-5 card-hover">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4" style={{ background: 'var(--accent-glow)' }}>
                  <Icon size={20} className="text-accent" />
                </div>
                <h3 className="font-display font-bold text-base text-primary">{title}</h3>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* trust band */}
        <div className="mt-12 grid sm:grid-cols-3 gap-4">
          {[
            [Lock, 'Secure checkout', 'Bank-grade encryption on every order.'],
            [Truck, 'Nationwide delivery', '48hr in Lagos & Abuja · 3–5 days elsewhere.'],
            [ShieldCheck, '100% to the mission', 'Profit funds transparency, not pockets.'],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Lock;
            return (
              <div key={t as string} className="flex items-start gap-3 p-4 rounded-xl" style={{ background: 'var(--border-dim)' }}>
                <I size={20} className="text-accent shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-primary">{t as string}</p>
                  <p className="text-xs text-muted mt-0.5">{d as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Footer />

      {/* ── Cart drawer ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-md h-full bg-surface flex flex-col animate-slide-in-right shadow-ink">
            <div className="flex items-center justify-between px-5 py-4 border-b border-default">
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} className="text-accent" />
                <h3 className="font-display font-bold text-lg text-primary">Your Basket</h3>
                {itemCount > 0 && <span className="text-xs text-muted">({itemCount})</span>}
              </div>
              <button onClick={() => setDrawerOpen(false)} className="nav-icon-btn"><X size={18} /></button>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
                <div className="w-16 h-16 rounded-2xl bg-dim flex items-center justify-center mb-4">
                  <ShoppingBag size={26} className="text-muted" />
                </div>
                <p className="font-semibold text-primary">Your basket is empty</p>
                <p className="text-sm text-muted mt-1 mb-5">Add some merch and fund the watch.</p>
                <button onClick={() => setDrawerOpen(false)} className="btn-primary">Start shopping</button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                  {cart.map(line => {
                    const p = productById(line.id);
                    if (!p) return null;
                    const Icon = p.icon;
                    return (
                      <div key={line.id} className="flex gap-3">
                        <div className="w-16 h-16 rounded-xl shrink-0 flex items-center justify-center"
                             style={{ backgroundImage: `linear-gradient(140deg, ${p.from}, ${p.to})` }}>
                          <Icon size={22} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary leading-tight truncate">{p.name}</p>
                          <p className="text-xs text-muted mt-0.5">{naira(p.price)}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex items-center gap-1 rounded-lg p-0.5" style={{ background: 'var(--border-dim)' }}>
                              <button onClick={() => decFromCart(line.id)} className="w-7 h-7 rounded-md bg-surface flex items-center justify-center text-primary"><Minus size={13} /></button>
                              <span className="w-6 text-center text-sm font-bold font-data text-primary">{line.qty}</span>
                              <button onClick={() => addToCart(line.id)} className="w-7 h-7 rounded-md flex items-center justify-center text-white" style={{ background: 'var(--accent)' }}><Plus size={13} /></button>
                            </div>
                            <button onClick={() => removeLine(line.id)} className="ml-auto text-muted hover:text-red-500 transition-colors"><Trash2 size={15} /></button>
                          </div>
                        </div>
                        <div className="text-sm font-bold text-primary font-data shrink-0">{naira(p.price * line.qty)}</div>
                      </div>
                    );
                  })}

                  {/* fund-a-reporter upsell — custom amount */}
                  <div className={`w-full p-3 rounded-xl border transition-all ${donation > 0 ? 'border-accent' : 'border-default'}`}
                       style={donation > 0 ? { background: 'var(--accent-glow)' } : undefined}>
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${donation > 0 ? 'text-white' : 'text-accent'}`}
                           style={{ background: donation > 0 ? 'var(--accent)' : 'var(--accent-glow)' }}>
                        <Gift size={17} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-primary">Fund an extra eyewitness</p>
                        <p className="text-xs text-muted">Add any amount to help deploy more reporters.</p>
                      </div>
                    </div>

                    {/* quick-select presets */}
                    <div className="flex flex-wrap gap-2 mt-3">
                      {DONATION_PRESETS.map(amt => (
                        <button key={amt} type="button" onClick={() => setDonationStr(String(amt))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                            donation === amt ? 'text-white border-transparent' : 'text-secondary border-default hover:border-accent bg-surface'
                          }`}
                          style={donation === amt ? { background: 'var(--accent)' } : undefined}>
                          {naira(amt)}
                        </button>
                      ))}
                    </div>

                    {/* custom amount input */}
                    <div className="relative mt-2">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted text-sm font-data">₦</span>
                      <input
                        inputMode="numeric"
                        value={donationStr}
                        onChange={e => setDonationStr(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter custom amount"
                        className="input-field pl-8 py-2.5 text-sm"
                        aria-label="Custom donation amount" />
                      {donation > 0 && (
                        <button type="button" onClick={() => setDonationStr('')}
                          aria-label="Clear donation"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-red-500 transition-colors">
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border-t border-default px-5 py-4 space-y-3">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-secondary"><span>Subtotal</span><span className="font-data">{naira(subtotal)}</span></div>
                    <div className="flex justify-between text-secondary"><span>Delivery</span><span className="font-data">{delivery === 0 ? 'Free' : naira(delivery)}</span></div>
                    {donation > 0 && <div className="flex justify-between text-accent"><span>Eyewitness fund</span><span className="font-data">{naira(donation)}</span></div>}
                    <div className="flex justify-between font-display font-bold text-base text-primary pt-1.5 border-t border-dim mt-1.5"><span>Total</span><span className="font-data">{naira(total)}</span></div>
                  </div>
                  <button onClick={openCheckout} className="btn-primary w-full justify-center py-3">
                    Checkout <ArrowRight size={16} />
                  </button>
                  <p className="text-[11px] text-center text-muted flex items-center justify-center gap-1">
                    <ShieldCheck size={12} className="text-accent" /> Profit funds Nigeria's election transparency
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Checkout modal ── */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={closeCheckout} />
          <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto card p-0">
            {/* header / stepper */}
            <div className="sticky top-0 bg-card border-b border-default px-6 py-4 flex items-center justify-between z-10 rounded-t-2xl">
              <div className="flex items-center gap-3">
                {(['Details', 'Payment', 'Done'] as const).map((label, i) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      step >= i ? 'text-white' : 'text-muted bg-dim'}`}
                      style={step >= i ? { background: 'var(--accent)' } : undefined}>
                      {step > i ? <Check size={14} /> : i + 1}
                    </div>
                    <span className={`text-sm font-semibold hidden sm:inline ${step >= i ? 'text-primary' : 'text-muted'}`}>{label}</span>
                    {i < 2 && <span className="w-6 h-px bg-dim hidden sm:inline-block" />}
                  </div>
                ))}
              </div>
              <button onClick={closeCheckout} className="nav-icon-btn"><X size={18} /></button>
            </div>

            <div className="p-6">
              {/* STEP 0 — details */}
              {step === 0 && (
                <div className="space-y-4">
                  <h3 className="font-display font-bold text-xl text-primary">Delivery details</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="reg-label">Full name</label>
                      <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ngozi Adeyemi" />
                    </div>
                    <div>
                      <label className="reg-label">Email</label>
                      <input type="email" className="input-field" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" />
                    </div>
                    <div>
                      <label className="reg-label">Phone</label>
                      <input className="input-field" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0803 000 0000" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="reg-label">Delivery address</label>
                      <input className="input-field" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="12 Awolowo Road" />
                    </div>
                    <div>
                      <label className="reg-label">City</label>
                      <input className="input-field" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="Ikeja" />
                    </div>
                    <div>
                      <label className="reg-label">State</label>
                      <input className="input-field" value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} placeholder="Lagos" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm text-muted">Total: <span className="font-bold text-primary font-data">{naira(total)}</span></span>
                    <button disabled={!detailsValid} onClick={() => setStep(1)}
                      className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed">
                      Continue to payment <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 1 — payment */}
              {step === 1 && (
                <div className="space-y-4">
                  <h3 className="font-display font-bold text-xl text-primary">Choose a payment method</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map(({ id, label, desc, icon: Icon }) => (
                      <button key={id} onClick={() => setPayment(id)}
                        className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all ${payment === id ? 'border-accent' : 'border-default hover:border-accent/50'}`}
                        style={payment === id ? { background: 'var(--accent-glow)' } : undefined}>
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                             style={{ background: payment === id ? 'var(--accent)' : 'var(--border-dim)' }}>
                          <Icon size={18} className={payment === id ? 'text-white' : 'text-secondary'} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary">{label}</p>
                          <p className="text-xs text-muted truncate">{desc}</p>
                        </div>
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${payment === id ? 'border-transparent' : 'border-default'}`}
                             style={payment === id ? { background: 'var(--accent)' } : undefined}>
                          {payment === id && <Check size={12} className="text-white" />}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* order summary */}
                  <div className="rounded-xl p-4 space-y-1.5 text-sm" style={{ background: 'var(--border-dim)' }}>
                    <div className="flex justify-between text-secondary"><span>Subtotal</span><span className="font-data">{naira(subtotal)}</span></div>
                    <div className="flex justify-between text-secondary"><span>Delivery</span><span className="font-data">{delivery === 0 ? 'Free' : naira(delivery)}</span></div>
                    {donation > 0 && <div className="flex justify-between text-accent"><span>Eyewitness fund</span><span className="font-data">{naira(donation)}</span></div>}
                    <div className="flex justify-between font-display font-bold text-base text-primary pt-1.5 border-t border-default mt-1.5"><span>Total</span><span className="font-data">{naira(total)}</span></div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button onClick={() => setStep(0)} className="btn-ghost"><ArrowLeft size={16} /> Back</button>
                    <button onClick={placeOrder} disabled={placing} className="btn-primary disabled:opacity-60">
                      {placing ? 'Processing…' : <>Pay {naira(total)} <Lock size={15} /></>}
                    </button>
                  </div>
                  <p className="text-[11px] text-center text-muted flex items-center justify-center gap-1">
                    <Lock size={11} className="text-accent" /> This is a secure simulated checkout — no real charge is made.
                  </p>
                </div>
              )}

              {/* STEP 2 — success */}
              {step === 2 && order && (
                <div className="text-center py-6">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: 'var(--accent)' }}>
                    <CheckCircle2 size={32} className="text-white" />
                  </div>
                  <h3 className="font-display font-bold text-2xl text-primary">Thank you for funding the watch!</h3>
                  <p className="text-sm text-muted mt-2 max-w-md mx-auto leading-relaxed">
                    Your order is confirmed. Every naira goes toward a more transparent, accountable electoral process in Nigeria — thank you for standing with us.
                  </p>
                  <div className="card mt-6 p-4 max-w-xs mx-auto text-left" style={{ background: 'var(--border-dim)' }}>
                    <div className="flex justify-between text-sm mb-1.5"><span className="text-muted">Order number</span><span className="font-bold text-primary font-data">{order.id}</span></div>
                    <div className="flex justify-between text-sm mb-1.5"><span className="text-muted">Amount paid</span><span className="font-bold text-primary font-data">{naira(order.total)}</span></div>
                    <div className="flex justify-between text-sm"><span className="text-muted">Confirmation</span><span className="font-semibold text-accent">Emailed to you</span></div>
                  </div>
                  <button onClick={closeCheckout} className="btn-primary mt-6">Continue shopping</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
