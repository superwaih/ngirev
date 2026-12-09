'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck, Crown, UserCog, Lock, Mail, KeyRound, Eye, EyeOff,
  ArrowLeft, ArrowRight, Fingerprint, ScanLine, CircleDot, Sun, Moon, type LucideIcon,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

type AdminTier = 'super' | 'admin';

interface TierConfig {
  id: AdminTier;
  label: string;
  icon: LucideIcon;
  tagline: string;
  chip: string;        // chip text/border classes
  dot: string;         // status dot color
}

const TIERS: TierConfig[] = [
  {
    id: 'super',
    label: 'Super Admin',
    icon: Crown,
    tagline: 'Full platform control — users, elections, finance & system settings.',
    chip: 'text-amber-600 dark:text-amber-300 border-amber-500/30 bg-amber-400/10',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    id: 'admin',
    label: 'Administrator',
    icon: UserCog,
    tagline: 'Scoped access to operations assigned to your role & region.',
    chip: 'text-emerald-600 dark:text-emerald-300 border-emerald-500/30 bg-emerald-400/10',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
];

/* Theme-aware "control center" field. */
function Field({
  id, label, type = 'text', value, onChange, placeholder, icon: Icon, autoComplete, mono, trailing,
}: {
  id: string; label: string; type?: string; value: string; onChange: (v: string) => void;
  placeholder?: string; icon: LucideIcon; autoComplete?: string; mono?: boolean; trailing?: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id}
        className="block text-[11px] font-semibold uppercase tracking-widest mb-2 text-emerald-800/70 dark:text-emerald-200/50">
        {label}
      </label>
      <div className="relative">
        <Icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-700/40 dark:text-emerald-200/40" />
        <input
          id={id} type={type} value={value} onChange={e => onChange(e.target.value)}
          placeholder={placeholder} autoComplete={autoComplete}
          className={`w-full rounded-xl border pl-10 ${trailing ? 'pr-11' : 'pr-4'} py-3 text-sm transition-all duration-150 outline-none
            border-black/10 bg-black/[0.02] text-emerald-950 placeholder:text-emerald-900/30
            focus:border-emerald-500/50 focus:bg-emerald-500/[0.04] focus:ring-2 focus:ring-emerald-500/15
            dark:border-white/10 dark:bg-white/[0.04] dark:text-emerald-50 dark:placeholder:text-emerald-200/25
            dark:focus:border-emerald-400/50 dark:focus:bg-white/[0.06] dark:focus:ring-emerald-400/15
            ${mono ? 'font-data tracking-[0.3em]' : ''}`}
        />
        {trailing}
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [tier, setTier] = useState<AdminTier>('super');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const active = TIERS.find(t => t.id === tier)!;
  const ActiveIcon = active.icon;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const role = tier === 'admin' ? 'administrator' : 'super-admin';
      const res = await fetch('/api/trusted-results/session', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, email, password, accessKey }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Administrator sign-in failed');
      router.push(tier === 'admin' ? '/administrator' : '/super-admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const bg = isDark
    ? 'radial-gradient(120% 120% at 50% -10%, #0c3320 0%, #08210f 45%, #050a07 100%)'
    : 'radial-gradient(120% 120% at 50% -10%, #d1fae5 0%, #f0fdf4 45%, #f5f3ef 100%)';

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 py-10"
      style={{ background: bg }}>

      {/* ambient layers */}
      <div className={`absolute inset-0 pointer-events-none ${isDark ? 'bg-grid-dark opacity-[0.18]' : 'bg-grid opacity-60'}`} />
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full blur-[120px] pointer-events-none"
        style={{ background: isDark ? 'rgba(16,185,129,0.18)' : 'rgba(16,185,129,0.14)' }} />
      <div className="absolute bottom-[-15%] right-[-5%] w-80 h-80 rounded-full blur-[120px] pointer-events-none"
        style={{ background: 'rgba(245,158,11,0.10)' }} />

      {/* back to site */}
      <Link href="/"
        className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-xs font-medium transition-colors
          text-emerald-800/60 hover:text-emerald-900 dark:text-emerald-200/55 dark:hover:text-emerald-100">
        <ArrowLeft size={14} /> Back to site
      </Link>

      {/* top-right controls */}
      <div className="absolute top-6 right-6 flex items-center gap-2.5">
        <button type="button" onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors
            border-black/10 bg-black/[0.03] text-emerald-800/70 hover:text-emerald-900 hover:bg-black/[0.06]
            dark:border-white/10 dark:bg-white/[0.04] dark:text-emerald-200/70 dark:hover:text-emerald-100 dark:hover:bg-white/[0.08]">
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <div className="hidden sm:inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium
          border-black/10 bg-black/[0.03] text-emerald-800/65 dark:border-white/10 dark:bg-white/[0.04] dark:text-emerald-200/60">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 dark:bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          </span>
          Secure gateway online
        </div>
      </div>

      <style>{`@keyframes adminFadeIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>

      <div className="relative w-full max-w-md" style={{ animation: 'adminFadeIn 0.35s ease both' }}>
        {/* brand mark */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="relative mb-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center border border-emerald-400/30"
              style={{ background: 'linear-gradient(145deg, rgba(16,185,129,0.22), rgba(16,185,129,0.06))', boxShadow: '0 0 40px rgba(16,185,129,0.22)' }}>
              <ShieldCheck size={30} className="text-emerald-600 dark:text-emerald-300" />
            </div>
            <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full border flex items-center justify-center
              border-black/10 bg-white dark:border-white/15 dark:bg-[#0a1f0d]">
              <Lock size={12} className="text-emerald-600 dark:text-emerald-300" />
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-emerald-950 dark:text-emerald-50">NGelectionpolls</h1>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] mt-1.5 text-emerald-700/70 dark:text-emerald-300/70">Control Center</p>
        </div>

        {/* card */}
        <div className="rounded-3xl border p-6 sm:p-8 backdrop-blur-xl
          border-black/8 bg-white/70 dark:border-white/10 dark:bg-white/[0.045]"
          style={{ boxShadow: isDark ? '0 30px 80px -30px rgba(0,0,0,0.7)' : '0 30px 80px -40px rgba(5,46,22,0.35)' }}>

          <div className="mb-6">
            <h2 className="font-display text-xl font-bold text-emerald-950 dark:text-emerald-50">Administrative sign in</h2>
            <p className="text-sm mt-1 text-emerald-800/70 dark:text-emerald-200/55">Restricted access · authorized personnel only</p>
          </div>

          {/* tier toggle */}
          <div role="radiogroup" aria-label="Admin tier"
            className="grid grid-cols-2 gap-2 p-1 rounded-2xl border mb-3 border-black/8 bg-black/[0.03] dark:border-white/10 dark:bg-black/20">
            {TIERS.map(t => {
              const on = t.id === tier;
              const TIcon = t.icon;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => setTier(t.id)}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200
                    ${on
                      ? 'bg-white text-emerald-950 border border-black/8 shadow-sm dark:bg-white/[0.08] dark:text-emerald-50 dark:border-white/10 dark:shadow-inner'
                      : 'text-emerald-800/45 hover:text-emerald-900 dark:text-emerald-200/45 dark:hover:text-emerald-100'}`}>
                  <TIcon size={15} className={on ? 'text-emerald-600 dark:text-emerald-300' : ''} /> {t.label}
                </button>
              );
            })}
          </div>

          {/* tier descriptor */}
          <div className="flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 mb-6
            border-black/8 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.03]">
            <span className={`mt-0.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${active.chip}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${active.dot}`} /> <ActiveIcon size={11} /> {active.label}
            </span>
            <p className="text-xs leading-snug text-emerald-800/70 dark:text-emerald-200/55">{active.tagline}</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field id="admin-email" label="Work email" type="email" icon={Mail} autoComplete="email"
              value={email} onChange={setEmail} placeholder="chinedu.okafor@ngep.org" />

            <Field id="admin-pass" label="Password" type={showPass ? 'text' : 'password'} icon={Lock}
              autoComplete="current-password" value={password} onChange={setPassword} placeholder="Enter your password"
              trailing={
                <button type="button" onClick={() => setShowPass(v => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors
                    text-emerald-700/45 hover:text-emerald-800 dark:text-emerald-200/45 dark:hover:text-emerald-200">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              } />

            <Field id="admin-key" label="2FA access key" icon={KeyRound} mono
              value={accessKey} onChange={v => setAccessKey(v.toUpperCase().slice(0, 8))} placeholder="••••••" />

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-emerald-800/60 dark:text-emerald-200/60">
                <input type="checkbox" className="h-3.5 w-3.5 rounded border-black/20 dark:border-white/20 bg-transparent accent-emerald-500" />
                Trust this device
              </label>
              <Link href="/reset-password" className="text-xs font-semibold hover:underline text-emerald-600 hover:text-emerald-700 dark:text-emerald-300 dark:hover:text-emerald-200">
                Reset access?
              </Link>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            <button type="submit" disabled={submitting || !email || !password || !accessKey}
              className="group w-full inline-flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-[#04130a]
                transition-all duration-200 mt-1 disabled:cursor-not-allowed disabled:opacity-55"
              style={{ background: 'linear-gradient(180deg, #34d399, #10b981)', boxShadow: '0 12px 30px -10px rgba(16,185,129,0.6)' }}>
              {submitting ? 'Authenticating…' : `Authenticate as ${active.label}`}
              {!submitting && <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />}
            </button>
          </form>

          {/* security note */}
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border px-3.5 py-3
            border-black/8 bg-black/[0.02] dark:border-white/8 dark:bg-black/20">
            <Fingerprint size={16} className="shrink-0 text-emerald-600/70 dark:text-emerald-300/70" />
            <p className="text-[11px] leading-snug text-emerald-800/65 dark:text-emerald-200/45">
              Sessions are encrypted, time-limited and fully audit-logged. Unauthorized access is prohibited.
            </p>
          </div>
        </div>

        {/* footer row */}
        <div className="mt-6 flex items-center justify-center gap-5 text-[11px] text-emerald-800/55 dark:text-emerald-200/35">
          <span className="inline-flex items-center gap-1.5"><ScanLine size={12} /> SSO ready</span>
          <span className="inline-flex items-center gap-1.5"><CircleDot size={12} /> SOC-2 aligned</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={12} /> 2FA enforced</span>
        </div>
      </div>
    </div>
  );
}
