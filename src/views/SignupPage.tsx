'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Eye, EyeOff, ArrowLeft, CheckCircle2,
  Users, HandHeart, User, Mail, Phone, MapPin, Lock, Globe, Building2, Landmark,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import PreferredPollingUnit from '@/components/donations/PreferredPollingUnit';

import { NIGERIAN_STATES, DIASPORA_COUNTRIES } from '@/data/locations';
import { trackSignupView, trackSignupSubmitIntent } from '@/lib/socialAnalytics';

const ROLES = [
  {
    id: 'eyewitness',
    icon: Eye,
    label: 'Eyewitness',
    desc: 'Report activities at polling units',
  },
  {
    id: 'subscriber',
    icon: Users,
    label: 'Subscriber',
    desc: 'Follow & verify election results',
  },
  {
    id: 'volunteer',
    icon: HandHeart,
    label: 'Volunteer',
    desc: 'Support the monitoring mission',
  },
];

const VOLUNTEER_ROLES = [
  {
    id: 'heros-award',
    label: 'Heros Award Program',
    desc: 'Celebrate and reward outstanding election reporters',
  },
  {
    id: 'admin-training',
    label: 'Admin Trainning Team',
    desc: 'Help train and certify platform administrators',
  },
  {
    id: 'field-operative',
    label: 'Election Field Operative',
    desc: 'Support on-the-ground operations on election day',
  },
];

const LEFT_FEATURES = [
  'Real-time Election Result Collation at Polling Units',
  'Report Violence, Threats or Vote Buying instantly',
  'Confirm Election Start and End times',
  'Secure data — your identity is protected',
  'Join 150K+ verified eyewitnesses across Nigeria',
];

export default function SignupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const intent     = searchParams.get('intent');
  const amountRaw  = searchParams.get('amount');
  const allocation = searchParams.get('allocation');

  const [role,        setRole]        = useState(() => {
    const r = searchParams.get('role');
    return r && ['eyewitness', 'subscriber', 'volunteer'].includes(r) ? r : 'eyewitness';
  });

  // Fire signup_view once on mount (NOT a conversion event)
  useEffect(() => {
    trackSignupView(role);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [volunteerRole, setVolunteerRole] = useState('');
  const [fullName,    setFullName]    = useState('');
  const [isOrg,       setIsOrg]       = useState(false);
  const [orgName,     setOrgName]     = useState('');
  const [orgType,     setOrgType]     = useState('');
  const [email,       setEmail]       = useState('');
  const [phone,       setPhone]       = useState('');
  const [diaspora,    setDiaspora]    = useState(false);
  const [state,       setState]       = useState('');
  const [country,     setCountry]     = useState('');
  const [password,    setPassword]    = useState('');
  const [confirm,     setConfirm]     = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreed,      setAgreed]      = useState(false);
  const [error,       setError]       = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Organisation sign-up is only offered to subscribers.
  const orgMode = role === 'subscriber' && isOrg;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Fire intent event (NOT conversion/success — just that the user attempted submit)
    trackSignupSubmitIntent(role);
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: (orgMode ? orgName : fullName).trim(),
          isOrganization: orgMode,
          organizationName: orgMode ? orgName.trim() : '',
          organizationType: orgMode ? orgType : undefined,
          email,
          phone,
          password,
          role,
          volunteerRole: role === 'volunteer' ? volunteerRole : undefined,
          diaspora,
          state: diaspora ? '' : state,
          country: diaspora ? country : '',
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(typeof data.error === 'string' ? data.error : 'Registration could not be completed. Please try again.');
        return;
      }

      const params = new URLSearchParams({ email });
      if (role === 'subscriber' && intent === 'donate') {
        params.set('intent', intent);
        if (amountRaw) params.set('amount', amountRaw);
        if (allocation) params.set('allocation', allocation);
      }
      router.push(`/verify-email?${params.toString()}`);
    } catch {
      setError('Registration could not be completed. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />

      <main className="flex-1 grid lg:grid-cols-2">
        {/* ── Left panel ── */}
        <div className="hidden lg:flex flex-col justify-between p-12 cta-section grain relative overflow-hidden">
          <div className="absolute inset-0 bg-grid opacity-10 pointer-events-none" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl pointer-events-none bg-green-500/15" />

          <div className="relative">
            <div className="flex items-center justify-between gap-4 mb-8">
              <span className="cta-badge inline-flex items-center gap-2">
                <Eye size={12} />
                Create Your Account
              </span>

              <Link href="/" className="login-portal-link">
                <ArrowLeft size={14} /> Back to home
              </Link>
            </div>

            <h2 className="font-display text-4xl font-bold cta-heading leading-tight mb-4">
              Join Nigeria's Largest<br />
              <span className="text-[#4ade80]">Election Monitor Network</span>
            </h2>
            <p className="cta-subtext text-sm leading-relaxed mb-10">
              Sign up to start monitoring, reporting, and protecting the integrity of elections across 176,000+ polling units.
            </p>

            <ul className="space-y-4">
              {LEFT_FEATURES.map(f => (
                <li key={f} className="flex items-start gap-3">
                  <CheckCircle2 size={15} className="text-[#4ade80] mt-0.5 shrink-0" />
                  <span className="cta-subtext text-sm">{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Stats strip */}
          <div className="relative grid grid-cols-3 gap-4 mt-10">
            {[
              { n: '150K+', l: 'Eyewitnesses' },
              { n: '176K+', l: 'Polling Units' },
              { n: '37',    l: 'States + FCT'  },
            ].map(s => (
              <div key={s.l} className="rounded-2xl p-4 text-center"
                   style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div className="font-data text-xl font-medium text-[#4ade80]">{s.n}</div>
                <div className="cta-subtext text-[10px] mt-0.5">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Right panel — Signup form ── */}
        <div className="flex flex-col justify-center px-4 sm:px-10 lg:px-14 py-6 sm:py-10 bg-page overflow-y-auto">
          <div className="max-w-md w-full mx-auto">
            {/* Mobile back */}
            <Link
              href="/"
              className="lg:hidden inline-flex items-center gap-1.5 text-xs sm:text-sm text-secondary hover:text-accent transition-colors mb-6 sm:mb-8"
            >
              <ArrowLeft size={14} /> Back to home
            </Link>

            <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-primary mb-1">
              Create your account
            </h1>
            <p className="text-xs sm:text-sm text-muted mb-6">
              Already have an account?{' '}
              <Link href="/login" className="text-accent font-semibold hover:underline">
                Sign in →
              </Link>
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {role === 'eyewitness' && searchParams.get('pu') && <PreferredPollingUnit code={searchParams.get('pu')!} />}
              {error && (
                <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                  {error}
                </p>
              )}
              {role !== 'subscriber' && (
                <p className="text-xs text-muted" role="status">
                  {role === 'volunteer' ? 'Volunteer registration is not available yet.' : 'Eyewitness registration is not available yet.'}
                </p>
              )}

              {/* ── Role selector ── */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  I am joining as a
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map(r => {
                    const active = role === r.id;
                    return (
                      <button
                        type="button"
                        key={r.id}
                        onClick={() => { setRole(r.id); setError(''); }}
                        className={`flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl border-2 text-center transition-all duration-200 ${
                          active
                            ? 'border-[var(--accent)] bg-glow'
                            : 'border-[var(--border)] bg-card hover:border-[var(--accent)]'
                        }`}
                      >
                        <r.icon
                          size={18}
                          className={active ? 'text-accent' : 'text-muted'}
                        />
                        <span className={`text-xs font-semibold leading-tight ${active ? 'text-accent' : 'text-secondary'}`}>
                          {r.label}
                        </span>
                        <span className="text-[9px] text-muted leading-tight hidden sm:block">
                          {r.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── Volunteer role picker ── */}
              {role === 'volunteer' && (
                <fieldset>
                  <legend className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                    Choose your volunteer role
                  </legend>
                  <div className="space-y-2">
                    {VOLUNTEER_ROLES.map(v => {
                      const active = volunteerRole === v.id;
                      return (
                        <label
                          key={v.id}
                          className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer select-none transition-all duration-200 ${
                            active
                              ? 'border-[var(--accent)] bg-glow'
                              : 'border-[var(--border)] bg-card hover:border-[var(--accent)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="volunteerRole"
                            value={v.id}
                            checked={active}
                            onChange={() => setVolunteerRole(v.id)}
                            className="sr-only"
                            required
                          />
                          <div
                            className={`w-4 h-4 mt-0.5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent)]'
                                : 'border-[var(--border)]'
                            }`}
                          >
                            {active && <CheckCircle2 size={10} className="text-white fill-white" />}
                          </div>
                          <div>
                            <span className={`block text-xs font-semibold ${active ? 'text-accent' : 'text-primary'}`}>
                              {v.label}
                            </span>
                            <span className="block text-[10px] text-muted leading-snug mt-0.5">
                              {v.desc}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* ── Name / Organisation ── */}
              <div>
                {orgMode ? (
                  <div className="space-y-4">
                    {/* Organisation Name */}
                    <div>
                      <label htmlFor="orgName" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        Organisation Name
                      </label>
                      <div className="relative">
                        <Building2 size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                        <input
                          id="orgName"
                          type="text"
                          autoComplete="organization"
                          placeholder="Civic Trust Foundation"
                          value={orgName}
                          onChange={e => setOrgName(e.target.value)}
                          className="input-field pl-10"
                          required
                        />
                      </div>
                    </div>

                    {/* Type of Organisation */}
                    <div>
                      <label htmlFor="orgType" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                        Type of Organisation
                      </label>
                      <div className="relative">
                        <Landmark size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                        <select
                          id="orgType"
                          value={orgType}
                          onChange={e => setOrgType(e.target.value)}
                          className="input-field pl-10 appearance-none cursor-pointer"
                          required
                        >
                          <option value="" disabled>Select organisation type</option>
                          <option value="NGO">NGO</option>
                          <option value="Civil Society Organisation">Civil Society Organisation</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                      <input
                        id="fullName"
                        type="text"
                        autoComplete="name"
                        placeholder="Muhammed Bello"
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        className="input-field pl-10"
                        required
                      />
                    </div>
                  </div>
                )}

                {/* ── Organisation toggle (subscribers only) ── */}
                {role === 'subscriber' && (
                  <label className="flex items-center gap-2.5 cursor-pointer select-none mt-2.5">
                    <div className="relative w-4 h-4 shrink-0">
                      <input
                        type="checkbox"
                        checked={isOrg}
                        onChange={e => { setIsOrg(e.target.checked); }}
                        className="sr-only"
                      />
                      <div
                        className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all duration-200 ${
                          isOrg
                            ? 'border-[var(--accent)] bg-[var(--accent)]'
                            : 'border-[var(--border)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {isOrg && <CheckCircle2 size={10} className="text-white fill-white" />}
                      </div>
                    </div>
                    <span className="text-xs text-secondary leading-relaxed">
                      We are signing up as an organisation
                    </span>
                  </label>
                )}
              </div>

              {/* ── Email ── */}
              <div>
                <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="muhammed.bello@gmail.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="input-field pl-10"
                    required
                  />
                </div>

                {/* ── Diaspora toggle ── */}
                <label className="flex items-center gap-2.5 cursor-pointer select-none mt-2.5">
                  <div className="relative w-4 h-4 shrink-0">
                    <input
                      type="checkbox"
                      checked={diaspora}
                      onChange={e => { setDiaspora(e.target.checked); setState(''); setCountry(''); }}
                      className="sr-only"
                    />
                    <div
                      className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all duration-200 ${
                        diaspora
                          ? 'border-[var(--accent)] bg-[var(--accent)]'
                          : 'border-[var(--border)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {diaspora && <CheckCircle2 size={10} className="text-white fill-white" />}
                    </div>
                  </div>
                  <span className="text-xs text-secondary leading-relaxed">
                    I live outside Nigeria (Diaspora)
                  </span>
                </label>
              </div>

              {/* ── Phone + State/Country (2 col) ── */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="080 0000 0000"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      className="input-field pl-10"
                      required
                    />
                  </div>
                </div>

                {diaspora ? (
                  <div>
                    <label htmlFor="country" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                      Country of Residence
                    </label>
                    <div className="relative">
                      <Globe size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                      <select
                        id="country"
                        value={country}
                        onChange={e => setCountry(e.target.value)}
                        className="input-field pl-10 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" disabled>Select country</option>
                        {DIASPORA_COUNTRIES.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="state" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                      State
                    </label>
                    <div className="relative">
                      <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                      <select
                        id="state"
                        value={state}
                        onChange={e => setState(e.target.value)}
                        className="input-field pl-10 appearance-none cursor-pointer"
                        required
                      >
                        <option value="" disabled>Select state</option>
                        {NIGERIAN_STATES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Password ── */}
              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min. 8 characters"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="input-field pl-10 pr-11"
                    required
                    minLength={8}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* ── Confirm password ── */}
              <div>
                <label htmlFor="confirm" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input
                    id="confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirm}
                    onChange={e => setConfirm(e.target.value)}
                    className="input-field pl-10 pr-11"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(v => !v)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors"
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* ── Terms ── */}
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <div className="relative w-4 h-4 shrink-0 mt-0.5">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={e => setAgreed(e.target.checked)}
                    className="sr-only"
                    required
                  />
                  <div
                    className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-all duration-200 ${
                      agreed
                        ? 'border-[var(--accent)] bg-[var(--accent)]'
                        : 'border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {agreed && <CheckCircle2 size={10} className="text-white fill-white" />}
                  </div>
                </div>
                <span className="text-xs text-secondary leading-relaxed">
                  I agree that NGelectionpolls may use these details to create my account
                  and contact me about election participation.
                </span>
              </label>

              {/* ── Submit ── */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full justify-center py-3.5 text-sm mt-2"
              >
                {isSubmitting ? 'Creating account…' : 'Create Account'}
              </button>
              <p aria-live="polite" className="sr-only">{isSubmitting ? 'Creating your account' : ''}</p>
            </form>

            {/* Divider */}
            <div className="relative my-5 flex items-center gap-4">
              <div className="flex-1 border-t border-default" />
              <span className="text-xs text-muted font-medium uppercase tracking-widest">or sign up with</span>
              <div className="flex-1 border-t border-default" />
            </div>

            <a
              href={`/api/auth/google?${new URLSearchParams({
                source: 'signup',
                ...(intent === 'donate' ? {
                  intent: 'donate',
                  ...(amountRaw ? { amount: amountRaw } : {}),
                  ...(allocation ? { allocation } : {}),
                } : {}),
              }).toString()}`}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-sm font-semibold card border-default text-primary hover:border-[var(--accent)] transition-all duration-200"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}