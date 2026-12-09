'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Eye, EyeOff, ArrowLeft, Lock, Check, X, ShieldCheck, CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AuthBrandPanel from '../components/AuthBrandPanel';

/* ─── Password requirement rules ──────────────────────────────────────────── */
const RULES = [
  { label: 'At least 8 characters',     test: (p: string) => p.length >= 8 },
  { label: 'One uppercase letter',      test: (p: string) => /[A-Z]/.test(p) },
  { label: 'One number',                test: (p: string) => /\d/.test(p) },
  { label: 'One special character',     test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const STRENGTH_LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = ['#ef4444', '#ef4444', '#f59e0b', '#22c55e', '#16a34a'];

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);
  const [done, setDone]         = useState(false);

  const passed = RULES.filter(r => r.test(password)).length;
  const strength = password.length === 0 ? 0 : passed;
  const mismatch = confirm.length > 0 && password !== confirm;
  const canSubmit = passed === RULES.length && password === confirm && confirm.length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setDone(true);
  }

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />

      <main className="flex-1 grid lg:grid-cols-2">
        {/* ── Left brand panel ── */}
        <AuthBrandPanel
          heading="Secure Your Account,"
          highlight="Reset Your Password"
          subtext="Choose a strong new password to keep your eyewitness account safe and secure."
        />

        {/* ── Right panel ── */}
        <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12 bg-page">
          <div className="max-w-md w-full mx-auto">
            {done ? (
              /* ── Success state ── */
              <div className="text-center" style={{ animation: 'fadeSlideIn 0.25s ease both' }}>
                <div className="w-16 h-16 rounded-full bg-accent/12 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 size={34} className="text-accent" />
                </div>
                <h1 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-2">Password reset!</h1>
                <p className="text-sm text-muted mb-8 leading-relaxed">
                  Your password has been changed successfully. You can now sign in to your eyewitness account
                  with your new password.
                </p>
                <button onClick={() => router.push('/login')}
                  className="btn-primary w-full justify-center py-3.5 text-sm">
                  Back to Sign In
                </button>
              </div>
            ) : (
              /* ── Reset form ── */
              <>
                <Link href="/login"
                  className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-accent transition-colors mb-8">
                  <ArrowLeft size={14} /> Back to sign in
                </Link>

                <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-6">
                  <Lock size={24} className="text-accent" />
                </div>

                <h1 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-1.5">Reset your password</h1>
                <p className="text-sm text-muted mb-8">Create a new, strong password for your account.</p>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* New password */}
                  <div>
                    <label htmlFor="new-pass" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">New Password</label>
                    <div className="relative">
                      <input id="new-pass" type={showPass ? 'text' : 'password'} autoComplete="new-password"
                        placeholder="Enter new password" value={password} onChange={e => setPassword(e.target.value)}
                        className="input-field pr-11" autoFocus />
                      <button type="button" onClick={() => setShowPass(v => !v)}
                        aria-label={showPass ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors">
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    {/* Strength meter */}
                    {password.length > 0 && (
                      <div className="mt-3">
                        <div className="flex gap-1.5 mb-1.5">
                          {[0, 1, 2, 3].map(i => (
                            <div key={i} className="flex-1 h-1.5 rounded-full transition-all duration-300"
                              style={{ background: i < strength ? STRENGTH_COLORS[strength] : 'var(--border)' }} />
                          ))}
                        </div>
                        <p className="text-xs font-semibold" style={{ color: STRENGTH_COLORS[strength] }}>
                          {STRENGTH_LABELS[strength]} password
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Confirm password */}
                  <div>
                    <label htmlFor="conf-pass" className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Confirm Password</label>
                    <div className="relative">
                      <input id="conf-pass" type={showConf ? 'text' : 'password'} autoComplete="new-password"
                        placeholder="Re-enter new password" value={confirm} onChange={e => setConfirm(e.target.value)}
                        className={`input-field pr-11 ${mismatch ? 'border-red-500 focus:border-red-500' : ''}`} />
                      <button type="button" onClick={() => setShowConf(v => !v)}
                        aria-label={showConf ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-accent transition-colors">
                        {showConf ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    {mismatch && <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><X size={12} /> Passwords do not match</p>}
                  </div>

                  {/* Requirements checklist */}
                  <div className="p-4 rounded-xl bg-dim border border-default">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-3">Your password must contain</p>
                    <ul className="space-y-2">
                      {RULES.map(r => {
                        const ok = r.test(password);
                        return (
                          <li key={r.label} className="flex items-center gap-2.5 text-sm">
                            <span className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              ok ? 'bg-accent text-white' : 'bg-[var(--border)] text-muted'
                            }`}>
                              <Check size={10} strokeWidth={3} />
                            </span>
                            <span className={ok ? 'text-primary' : 'text-muted'}>{r.label}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <button type="submit" disabled={!canSubmit}
                    className={`btn-primary w-full justify-center py-3.5 text-sm ${!canSubmit ? 'opacity-40 cursor-not-allowed' : ''}`}>
                    <ShieldCheck size={16} /> Reset Password
                  </button>
                </form>

                <p className="text-center text-sm text-muted mt-6">
                  Remember your password?{' '}
                  <Link href="/login" className="text-accent font-bold hover:underline">Sign in</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}