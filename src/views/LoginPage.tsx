'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Eye, EyeOff, ArrowLeft, CheckCircle2, Mail, KeyRound, ShieldCheck,
  X, ChevronRight, Handshake, AtSign,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AuthBrandPanel from '../components/AuthBrandPanel';
import OtpInput from '../components/OtpInput';
import { getAuthRole, type AuthRoleConfig } from '../data/authRoles';
import { PARTNERS, type Partner } from '../data/partners';

type View = 'login' | 'forgot-email' | 'forgot-otp';

const SOCIAL_BUTTONS = [
  {
    label: 'Google',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
    ),
  },
  {
    label: 'Apple',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
      </svg>
    ),
  },
];

/* ─── Partner avatar disc ─────────────────────────────────────────────────── */
function PartnerDisc({ partner, size = 40 }: { partner: Partner; size?: number }) {
  return (
    <span
      className="shrink-0 rounded-xl grid place-items-center font-black text-white"
      style={{ width: size, height: size, background: partner.color, fontSize: size * 0.34 }}
      aria-hidden="true"
    >
      {partner.initials}
    </span>
  );
}

/* ─── Modal shell (backdrop + Escape close + scroll lock) ─────────────────── */
function ModalShell({ onClose, label, children }: {
  onClose: () => void; label: string; children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={label}
        className="relative w-full sm:max-w-md max-h-[94vh] sm:max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl
                   border border-dim bg-card shadow-2xl overflow-hidden"
        style={{ animation: 'fadeSlideIn 0.2s ease both' }}>
        {children}
      </div>
    </div>
  );
}

/* ─── Modal 1: choose a partner ───────────────────────────────────────────── */
function PartnerListModal({ onClose, onSelect }: {
  onClose: () => void; onSelect: (p: Partner) => void;
}) {
  return (
    <ModalShell onClose={onClose} label="Choose a partner to sign in with">
      <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-accent/12">
            <Handshake size={17} className="text-accent" />
          </div>
          <div>
            <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight">Sign in with a Partner</h3>
            <p className="text-[11px] sm:text-xs text-muted mt-0.5">Select the organisation you have an account with.</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close"
          className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2">
        {PARTNERS.map(p => (
          <button key={p.id} type="button" onClick={() => onSelect(p)}
            className="w-full flex items-center gap-3 rounded-xl border border-dim bg-card p-3 text-left
                       hover:border-accent/50 hover:bg-glow transition group">
            <PartnerDisc partner={p} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-primary truncate">{p.name}</div>
              <div className="text-[11px] text-muted truncate">{p.category}</div>
            </div>
            <ChevronRight size={16} className="text-muted group-hover:text-accent transition-colors shrink-0" />
          </button>
        ))}
      </div>
    </ModalShell>
  );
}

/* ─── Modal 2: enter partner email / phone ────────────────────────────────── */
function PartnerContactModal({ partner, onClose, onBack, onSubmit }: {
  partner: Partner; onClose: () => void; onBack: () => void; onSubmit: (contact: string) => void;
}) {
  const [contact, setContact] = useState('');
  const trimmed = contact.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  const isPhone = /^\+?[0-9][0-9\s-]{6,}$/.test(trimmed);
  const valid = isEmail || isPhone;

  return (
    <ModalShell onClose={onClose} label={`Sign in with ${partner.name}`}>
      <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
        <div className="flex items-start gap-3">
          <PartnerDisc partner={partner} size={36} />
          <div>
            <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight">{partner.name}</h3>
            <p className="text-[11px] sm:text-xs text-muted mt-0.5">{partner.category}</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close"
          className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
          <X size={18} />
        </button>
      </div>

      <form onSubmit={e => { e.preventDefault(); if (valid) onSubmit(trimmed); }}
        className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
        <p className="text-sm text-muted leading-relaxed">
          Enter the email address or phone number linked to your <span className="font-semibold text-primary">{partner.name}</span> account.
          We&apos;ll send you a one-time code to verify it&apos;s you.
        </p>

        <div>
          <label htmlFor="partner-contact" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
            Email or phone number
          </label>
          <div className="relative">
            <AtSign size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input id="partner-contact" type="text" inputMode="email" autoComplete="username"
              placeholder="you@example.com or 080 1234 5678"
              value={contact} onChange={e => setContact(e.target.value)}
              className="input-field pl-10" autoFocus />
          </div>
        </div>

        <button type="submit" disabled={!valid}
          className={`btn-primary w-full justify-center py-3.5 text-sm ${!valid ? 'opacity-40 cursor-not-allowed' : ''}`}>
          Submit & Send Code
        </button>

        <button type="button" onClick={onBack}
          className="w-full inline-flex items-center justify-center gap-1.5 text-sm text-secondary hover:text-accent transition-colors">
          <ArrowLeft size={14} /> Choose a different partner
        </button>
      </form>
    </ModalShell>
  );
}

/* ─── Login form view ─────────────────────────────────────────────────────── */
function LoginView({ email, setEmail, onForgot, onAuthenticated, role }: {
  email: string;
  setEmail: (v: string) => void;
  onForgot: () => void;
  onAuthenticated: (role: AuthRoleConfig['id']) => void;
  role: AuthRoleConfig;
}) {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [partnerStep, setPartnerStep] = useState<'closed' | 'list' | 'contact'>('closed');
  const [selectedPartner, setSelectedPartner] = useState<Partner | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const RoleIcon = role.icon;

  const closePartner = () => { setPartnerStep('closed'); setSelectedPartner(null); };

  const handlePartnerSubmit = (contact: string) => {
    if (!selectedPartner) return;
    // Keep the user's contact out of the URL (PII): stash it in sessionStorage
    // and pass only non-sensitive identifiers (partner id + role) as params.
    try {
      sessionStorage.setItem('partner-verify-contact', contact);
    } catch { /* sessionStorage may be unavailable; verify page falls back gracefully */ }
    const params = new URLSearchParams({
      partner: selectedPartner.id,
      role: role.id,
    });
    closePartner();
    router.push(`/partner-verify?${params.toString()}`);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.emailUnverified && typeof data.email === 'string') {
          router.push(`/verify-email?email=${encodeURIComponent(data.email)}`);
          return;
        }
        setError(typeof data.error === 'string' ? data.error : 'Sign-in could not be completed. Please try again.');
        return;
      }
      const authenticatedRole = data.role as AuthRoleConfig['id'];
      if (
        (authenticatedRole === 'eyewitness' || authenticatedRole === 'volunteer')
        && !data.biodataCompleted
      ) {
        router.push('/eyewitness-volunteer-biodata');
        return;
      }
      onAuthenticated(authenticatedRole);
    } catch {
      setError('Sign-in could not be completed. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 mb-6">
        <span className="text-xs font-bold text-muted uppercase tracking-widest">Admitiq</span>
        <span className="text-muted opacity-40">·</span>
        <span className="badge-green text-[10px] flex items-center gap-1">
          <RoleIcon size={10} /> {role.label}
        </span>
      </div>

      <h1 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-1.5">Welcome back</h1>
      <p className="text-sm text-muted mb-8">Sign in to your {role.accountNoun}</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
        <div>
          <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Email Address</label>
          <input id="email" type="email" autoComplete="email" placeholder="muhammed.bello@gmail.com"
            value={email} onChange={e => setEmail(e.target.value)} className="input-field" required />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-muted">Password</label>
            <button type="button" onClick={onForgot} className="text-xs font-semibold text-accent hover:underline">
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input id="password" type={showPass ? 'text' : 'password'} autoComplete="current-password"
              placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)}
              className="input-field pr-11" required />
            <button type="button" onClick={() => setShowPass(v => !v)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors">
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <div className="relative w-4 h-4 shrink-0">
            <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="sr-only" />
            <div className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all duration-200 ${
              remember ? 'border-[var(--accent)] bg-[var(--accent)]' : 'border-[var(--border)] hover:border-[var(--accent)]'
            }`}>
              {remember && <CheckCircle2 size={10} className="text-white fill-white" />}
            </div>
          </div>
          <span className="text-sm text-secondary">Remember me for 30 days</span>
        </label>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center py-3.5 text-sm mt-2">
          {isSubmitting ? 'Signing in…' : role.signInCta}
        </button>
        <p aria-live="polite" className="sr-only">{isSubmitting ? 'Signing in' : ''}</p>
      </form>

      <div className="relative my-6 flex items-center gap-4">
        <div className="flex-1 border-t border-default" />
        <span className="text-xs text-muted font-medium uppercase tracking-widest">or continue with</span>
        <div className="flex-1 border-t border-default" />
      </div>

      <div className="mb-3">
        <a
          href="/api/auth/google?source=login"
          className="flex w-full items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-sm font-semibold card border-default text-primary hover:border-[var(--accent)] transition-all duration-200"
        >
          {SOCIAL_BUTTONS[0].icon}Google
        </a>
      </div>

      <button type="button" onClick={() => setPartnerStep('list')}
        className="card w-full flex items-center gap-3 py-3 px-4 rounded-xl text-sm font-medium
                   hover:border-[var(--accent)] transition-all duration-200 mb-6">
        <div className="w-8 h-8 rounded-lg bg-glow flex items-center justify-center shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </div>
        <div className="text-left">
          <div className="text-xs font-bold text-primary">Sign in with our Partner Account</div>
          <div className="text-[10px] text-muted">Sign in with your account from any of our partners</div>
        </div>
      </button>

      <p className="text-center text-sm text-muted">
        Don't have an account?{' '}
        <Link href="/signup" className="text-accent font-bold hover:underline">Create free account →</Link>
      </p>

      {partnerStep === 'list' && (
        <PartnerListModal
          onClose={closePartner}
          onSelect={p => { setSelectedPartner(p); setPartnerStep('contact'); }}
        />
      )}
      {partnerStep === 'contact' && selectedPartner && (
        <PartnerContactModal
          partner={selectedPartner}
          onClose={closePartner}
          onBack={() => { setSelectedPartner(null); setPartnerStep('list'); }}
          onSubmit={handlePartnerSubmit}
        />
      )}
    </>
  );
}

/* ─── Forgot password — email view ────────────────────────────────────────── */
function ForgotEmailView({ email, setEmail, onSent, onBack }: {
  email: string; setEmail: (v: string) => void; onSent: () => void; onBack: () => void;
}) {
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return (
    <>
      <button type="button" onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-accent transition-colors mb-8">
        <ArrowLeft size={14} /> Back to sign in
      </button>

      <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-6">
        <KeyRound size={24} className="text-accent" />
      </div>

      <h1 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-1.5">Forgot password?</h1>
      <p className="text-sm text-muted mb-8">
        No worries — enter the email linked to your account and we'll send you a code to reset your password.
      </p>

      <form onSubmit={e => { e.preventDefault(); if (valid) onSent(); }} className="space-y-5">
        <div>
          <label htmlFor="forgot-email" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Email Address</label>
          <div className="relative">
            <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input id="forgot-email" type="email" autoComplete="email" placeholder="muhammed.bello@gmail.com"
              value={email} onChange={e => setEmail(e.target.value)} className="input-field pl-10" autoFocus />
          </div>
        </div>

        <button type="submit" disabled={!valid}
          className={`btn-primary w-full justify-center py-3.5 text-sm ${!valid ? 'opacity-40 cursor-not-allowed' : ''}`}>
          Send Reset Code
        </button>
      </form>

      <p className="text-center text-sm text-muted mt-6">
        Remember your password?{' '}
        <button type="button" onClick={onBack} className="text-accent font-bold hover:underline">Sign in</button>
      </p>
    </>
  );
}

/* ─── Forgot password — OTP view ──────────────────────────────────────────── */
function OtpView({ email, onVerify, onBack }: { email: string; onVerify: () => void; onBack: () => void }) {
  const [otp, setOtp] = useState('');
  const [seconds, setSeconds] = useState(47);
  const complete = otp.length === 6;

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  return (
    <div className="text-center">
      <button type="button" onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-accent transition-colors mb-8">
        <ArrowLeft size={14} /> Change email
      </button>

      <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-6 mx-auto">
        <ShieldCheck size={24} className="text-accent" />
      </div>

      <h1 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-2">Verify your account</h1>
      <p className="text-sm text-muted mb-8 leading-relaxed">
        An OTP code has been sent to <span className="font-semibold text-primary">{email || 'your email'}</span>.
        Enter the six-digit OTP below to verify your account.
      </p>

      <form onSubmit={e => { e.preventDefault(); if (complete) onVerify(); }} className="space-y-6">
        <OtpInput onChange={setOtp} />

        <button type="submit" disabled={!complete}
          className={`btn-primary w-full justify-center py-3.5 text-sm ${!complete ? 'opacity-40 cursor-not-allowed' : ''}`}>
          Verify & Continue
        </button>
      </form>

      <p className="text-sm text-muted mt-5">
        Didn't receive the OTP?{' '}
        {seconds > 0 ? (
          <span className="text-secondary font-semibold">Resend OTP in {seconds}s</span>
        ) : (
          <button type="button" onClick={() => setSeconds(47)} className="text-accent font-semibold hover:underline">Resend OTP</button>
        )}
      </p>

      <div className="mt-8 p-4 rounded-xl bg-accent/5 border border-[color:var(--accent)]/20 text-center">
        <p className="text-sm text-accent leading-relaxed">
          If you did not see the email in your inbox, kindly check your spam folder.
        </p>
      </div>
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────── */
export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = getAuthRole(searchParams.get('role'));
  const [view, setView] = useState<View>('login');
  const [email, setEmail] = useState('');
  const handleAuthenticated = (authenticatedRole: AuthRoleConfig['id']) => {
    if (authenticatedRole === 'eyewitness' || authenticatedRole === 'volunteer') {
      router.push('/eyewitness/dashboard');
      return;
    }
    const params = new URLSearchParams();
    if (searchParams.get('intent') === 'donate') {
      params.set('intent', 'donate');
      const amount = searchParams.get('amount');
      const allocation = searchParams.get('allocation');
      if (amount) params.set('amount', amount);
      if (allocation) params.set('allocation', allocation);
    }
    router.push(`/subscriber/dashboard${params.size ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />

      <main className="flex-1 grid lg:grid-cols-2">
        {/* ── Left brand panel ── */}
        <AuthBrandPanel
          badgeLabel={role.portalName}
          badgeIcon={role.icon}
          heading={role.brand.heading}
          highlight={role.brand.highlight}
          subtext={role.brand.subtext}
          features={role.brand.features}
          testimonial={role.brand.testimonial}
        />

        {/* ── Right panel ── */}
        <div className="flex flex-col justify-center px-5 sm:px-12 lg:px-16 py-8 sm:py-12 bg-page">
          <div className="max-w-md w-full mx-auto">
            {/* Mobile back to roles (only on login view) */}
            {view === 'login' && (
              <Link href="/role-select"
                className="lg:hidden inline-flex items-center gap-1.5 text-xs sm:text-sm text-secondary hover:text-accent transition-colors mb-6">
                <ArrowLeft size={14} /> All roles
              </Link>
            )}

            <div key={view} style={{ animation: 'fadeSlideIn 0.2s ease both' }}>
              {view === 'login' && (
                <LoginView email={email} setEmail={setEmail} onForgot={() => setView('forgot-email')}
                  onAuthenticated={handleAuthenticated} role={role} />
              )}
              {view === 'forgot-email' && (
                <ForgotEmailView email={email} setEmail={setEmail}
                  onSent={() => setView('forgot-otp')} onBack={() => setView('login')} />
              )}
              {view === 'forgot-otp' && (
                <OtpView email={email}
                  onVerify={() => router.push('/reset-password')} onBack={() => setView('forgot-email')} />
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}