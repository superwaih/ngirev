'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles, Bell, CheckCircle2, ArrowRight, Apple, Smartphone,
  ShieldCheck, MessageCircle, Heart, Eye, MapPin,
  Sun, Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

// Launch target — Nigeria election-monitor public launch
const LAUNCH_TS = new Date('2026-08-01T09:00:00+01:00').getTime();

const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

type TimeLeft = { days: number; hours: number; minutes: number; seconds: number };

function diff(target: number): TimeLeft {
  const ms = Math.max(0, target - Date.now());
  const s = Math.floor(ms / 1000);
  return {
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

const Logo = () => (
  <Link href="/" className="flex items-center gap-3 group" aria-label="NGelectionpolls home">
    <div className="relative w-9 h-9 shrink-0">
      <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
        <rect width="32" height="32" rx="8" fill="var(--accent)" />
        <path d="M16 6 L26 11 L26 18 C26 22.4 21.5 26.2 16 28 C10.5 26.2 6 22.4 6 18 L6 11 Z" fill="white" fillOpacity="0.18" />
        <path d="M11 16.5 L14.5 20 L21 13" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
    <div className="flex flex-col leading-none gap-[2px]">
      <span className="font-display font-bold text-[15px] tracking-tight text-primary">
        NGelection<span className="text-accent">polls</span>
      </span>
      <span className="font-sans text-[9px] font-medium uppercase tracking-[0.15em] text-muted">
        Election Monitor
      </span>
    </div>
  </Link>
);

// floating social-style toast cards layered over the phone
const TOASTS = [
  {
    pos: 'top-6 -left-4 sm:-left-10',
    delay: 0.5,
    float: 'cs-float',
    icon: CheckCircle2,
    iconBg: 'bg-emerald-500',
    title: 'Report verified',
    body: 'Your PU accreditation was confirmed.',
  },
  {
    pos: 'top-1/3 right-0 sm:-right-4',
    delay: 0.9,
    float: 'cs-float-big',
    icon: MessageCircle,
    iconBg: 'bg-amber-500',
    title: 'Coordinator',
    body: 'Adaeze sent you a message.',
  },
  {
    pos: 'bottom-28 -left-3 sm:-left-10',
    delay: 1.3,
    float: 'cs-float-big',
    icon: MapPin,
    iconBg: 'bg-sky-500',
    title: '1,204 units live',
    body: 'Live coverage across 36 states.',
  },
] as const;

function CountCell({ value, label, mounted }: { value: number; label: string; mounted: boolean }) {
  return (
    <div className="card card-hover rounded-2xl px-2 py-3.5 sm:px-3 sm:py-5 text-center relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#16a34a] to-[#22c55e]" />
      <div className="font-data text-3xl sm:text-5xl font-black tabular-nums text-primary leading-none">
        {mounted ? pad2(value) : '00'}
      </div>
      <div className="mt-2 text-[10px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        {label}
      </div>
    </div>
  );
}

export default function ComingSoonPage() {
  const { toggleTheme, isDark } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMounted(true);
    setTime(diff(LAUNCH_TS));
    const id = setInterval(() => setTime(diff(LAUNCH_TS)), 1000);
    return () => clearInterval(id);
  }, []);

  const onSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!ok) { setError('Please enter a valid email address.'); return; }
    setError('');
    setSubmitted(true);
  }, [email]);

  return (
    <div className="relative min-h-screen bg-page overflow-hidden">
      {/* ── decorative background ── */}
      <div className="pointer-events-none absolute inset-0 cs-grid opacity-70" />
      <div className="pointer-events-none absolute -top-40 -right-32 w-[34rem] h-[34rem] rounded-full bg-glow blur-3xl cs-orb" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 w-[30rem] h-[30rem] rounded-full bg-glow blur-3xl cs-orb" style={{ animationDelay: '4s' }} />

      {/* ── header ── */}
      <header className="relative z-10 section-wrapper flex items-center justify-between h-[72px]">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-10 h-10 rounded-xl bg-card border border-dim flex items-center justify-center text-secondary hover:text-accent hover:border-accent/40 transition-colors"
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <div className="hidden sm:flex items-center gap-2 rounded-2xl bg-card border border-dim px-3.5 py-2 shadow-sm">
            <Apple size={18} className="text-primary" />
            <Smartphone size={18} className="text-primary" />
            <div className="leading-tight">
              <div className="text-[10px] font-bold text-primary">Coming soon</div>
              <div className="text-[10px] text-muted -mt-0.5">to iOS &amp; Android</div>
            </div>
          </div>
        </div>
      </header>

      {/* ── main ── */}
      <main className="relative z-10 section-wrapper grid lg:grid-cols-2 gap-10 lg:gap-8 items-center py-8 lg:py-12">
        {/* ── left column ── */}
        <div className="max-w-xl mx-auto lg:mx-0 text-center lg:text-left">
          <span className="cs-anim badge-green" style={{ animationDelay: '.05s' }}>
            <Sparkles size={13} /> Coming soon
          </span>

          <h1 className="cs-anim font-display font-black tracking-tight text-primary mt-5 text-4xl sm:text-6xl leading-[1.04]" style={{ animationDelay: '.12s' }}>
            Get notified
            <span className="block mt-1 bg-gradient-to-r from-[#16a34a] to-[#22c55e] bg-clip-text text-transparent">
              when we launch.
            </span>
          </h1>

          <p className="cs-anim text-secondary text-base sm:text-lg mt-5 leading-relaxed" style={{ animationDelay: '.2s' }}>
            Redefining how Nigeria watches its elections — real-time results, citizen
            eyewitness reports, and transparent polling-unit data, all in one place.
          </p>

          {/* countdown */}
          <div className="cs-anim mt-8" style={{ animationDelay: '.28s' }}>
            <div className="flex items-center gap-2 justify-center lg:justify-start text-[11px] font-semibold uppercase tracking-[0.18em] text-muted mb-3">
              <span className="relative flex h-2 w-2">
                <span className="cs-blink absolute inline-flex h-full w-full rounded-full bg-accent" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent" />
              </span>
              Launching in
            </div>
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-md mx-auto lg:mx-0">
              <CountCell value={time.days} label="Days" mounted={mounted} />
              <CountCell value={time.hours} label="Hours" mounted={mounted} />
              <CountCell value={time.minutes} label="Minutes" mounted={mounted} />
              <CountCell value={time.seconds} label="Seconds" mounted={mounted} />
            </div>
          </div>

          {/* notify form */}
          <div className="cs-anim mt-8" style={{ animationDelay: '.36s' }}>
            {submitted ? (
              <div className="card rounded-2xl p-5 flex items-center gap-3 text-left max-w-md mx-auto lg:mx-0 border-accent/40">
                <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} className="text-white" />
                </div>
                <div>
                  <div className="font-bold text-primary">You&apos;re on the list! 🎉</div>
                  <div className="text-sm text-muted">We&apos;ll email you the moment we go live.</div>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="max-w-md mx-auto lg:mx-0">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Bell size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                      type="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                      placeholder="Enter your email address"
                      className="input-field !pl-10"
                      aria-label="Email address"
                    />
                  </div>
                  <button type="submit" className="btn-primary justify-center shrink-0 group">
                    Notify Me
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
                {error
                  ? <p className="text-xs text-red-600 mt-2 text-left">{error}</p>
                  : <p className="text-xs text-muted mt-2.5 text-left">No spam, ever. Just one email when we launch.</p>}
              </form>
            )}
          </div>

          {/* social proof */}
          <div className="cs-anim mt-7 flex items-center gap-3 justify-center lg:justify-start" style={{ animationDelay: '.44s' }}>
            <div className="flex -space-x-2.5">
              {[
                { i: 'AO', c: '#16a34a' },
                { i: 'CU', c: '#0ea5e9' },
                { i: 'BF', c: '#f59e0b' },
                { i: 'NE', c: '#8b5cf6' },
              ].map((a) => (
                <div key={a.i} className="w-9 h-9 rounded-full border-2 border-white dark:border-[var(--bg-card)] flex items-center justify-center text-[10px] font-bold text-white shadow-sm" style={{ background: a.c }}>
                  {a.i}
                </div>
              ))}
            </div>
            <div className="text-sm text-secondary">
              <span className="font-bold text-primary">12,400+</span> Nigerians already waiting
            </div>
          </div>
        </div>

        {/* ── right column: phone + floating cards ── */}
        <div className="relative flex justify-center lg:justify-end">
          <div className="relative w-[260px] sm:w-[320px] lg:w-[360px]">
            {/* glow behind phone */}
            <div className="absolute inset-0 -m-10 rounded-[3rem] bg-glow blur-3xl" />
            {/* pulse rings */}
            <div className="cs-ring absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full" />

            <div className="relative cs-float">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/app-mockup.png"
                alt="NGelectionpolls mobile app preview"
                className="cs-phone relative w-full h-auto select-none"
                draggable={false}
              />
            </div>

            {/* floating toasts */}
            {TOASTS.map((t) => {
              const Icon = t.icon;
              return (
                <div
                  key={t.title}
                  className={`cs-toast absolute ${t.pos} z-20 w-[185px] sm:w-[215px]`}
                  style={{ animationDelay: `${t.delay}s` }}
                >
                  <div className={`${t.float} card rounded-2xl p-3 flex items-start gap-2.5 shadow-lg`}>
                    <div className={`w-8 h-8 rounded-lg ${t.iconBg} flex items-center justify-center shrink-0`}>
                      <Icon size={16} className="text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-primary leading-tight">{t.title}</div>
                      <div className="text-[11px] text-muted leading-snug">{t.body}</div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* engagement chip */}
            <div className="cs-toast absolute -bottom-3 right-2 sm:right-6 z-20" style={{ animationDelay: '1.6s' }}>
              <div className="cs-float card rounded-full px-3.5 py-2 flex items-center gap-3 shadow-lg">
                <span className="flex items-center gap-1 text-[12px] font-bold text-primary">
                  <Heart size={13} className="fill-rose-500 text-rose-500" /> 2.2k
                </span>
                <span className="flex items-center gap-1 text-[12px] font-bold text-primary">
                  <Eye size={13} className="text-accent" /> 117k
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── trust strip ── */}
      <section className="relative z-10 section-wrapper pb-10">
        <div className="cs-anim flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs sm:text-sm text-muted" style={{ animationDelay: '.5s' }}>
          <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-accent" /> Non-partisan &amp; independent</span>
          <span className="flex items-center gap-2"><Eye size={15} className="text-accent" /> 176,000+ polling units</span>
          <span className="flex items-center gap-2"><CheckCircle2 size={15} className="text-accent" /> Verified citizen reports</span>
        </div>
      </section>

      {/* ── footer ── */}
      <footer className="relative z-10 border-t border-dim">
        <div className="section-wrapper py-6 flex items-center justify-center">
          <p className="text-xs text-muted">© 2026 NGelectionpolls. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
