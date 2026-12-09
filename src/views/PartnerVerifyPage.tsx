'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import AuthBrandPanel from '../components/AuthBrandPanel';
import OtpInput from '../components/OtpInput';
import { getAuthRole } from '../data/authRoles';
import { getPartner } from '../data/partners';

const DASHBOARD_BY_ROLE: Record<string, string> = {
  eyewitness: '/eyewitness/dashboard',
  subscriber: '/subscriber/dashboard',
  volunteer: '/eyewitness/dashboard',
};

export default function PartnerVerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const role = getAuthRole(searchParams.get('role'));
  const partner = getPartner(searchParams.get('partner'));

  const [contact, setContact] = useState('');
  const [otp, setOtp] = useState('');
  const [seconds, setSeconds] = useState(47);
  const complete = otp.length === 6;

  // Contact is kept out of the URL (PII) — read it from sessionStorage.
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('partner-verify-contact');
      if (stored) setContact(stored);
    } catch { /* sessionStorage unavailable — fall back to generic copy */ }
  }, []);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds(s => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const dashboard = DASHBOARD_BY_ROLE[role.id] ?? '/eyewitness/dashboard';

  const handleVerify = () => {
    if (!complete) return;
    try { sessionStorage.removeItem('partner-verify-contact'); } catch { /* noop */ }
    router.push(dashboard);
  };

  return (
    <div className="min-h-screen flex flex-col bg-page">
      <Navbar />

      <main className="flex-1 grid lg:grid-cols-2">
        {/* ── Left brand panel ── */}
        <AuthBrandPanel
          badgeLabel={role.portalName}
          badgeIcon={role.icon}
          heading="One Last Step,"
          highlight="Verify It's You"
          subtext={`Enter the one-time code we sent to verify your ${partner?.name ?? 'partner'} account and unlock your dashboard.`}
        />

        {/* ── Right panel ── */}
        <div className="flex flex-col justify-center px-6 sm:px-12 lg:px-16 py-12 bg-page">
          <div className="max-w-md w-full mx-auto">
            <Link href={`/login?role=${role.id}`}
              className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-accent transition-colors mb-8">
              <ArrowLeft size={14} /> Back to sign in
            </Link>

            <div className="text-center" style={{ animation: 'fadeSlideIn 0.2s ease both' }}>
              <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-6 mx-auto">
                <ShieldCheck size={24} className="text-accent" />
              </div>

              {partner && (
                <div className="inline-flex items-center gap-2 mb-4 px-3 py-1.5 rounded-full bg-glow border border-dim">
                  <span className="w-5 h-5 rounded-md grid place-items-center text-[9px] font-black text-white"
                    style={{ background: partner.color }}>{partner.initials}</span>
                  <span className="text-xs font-semibold text-secondary">via {partner.name}</span>
                </div>
              )}

              <h1 className="font-display text-3xl lg:text-4xl font-bold text-primary mb-2">Enter your OTP code</h1>
              <p className="text-sm text-muted mb-8 leading-relaxed">
                A 6-digit OTP code has been sent to{' '}
                <span className="font-semibold text-primary">{contact || 'your email or phone'}</span>.
                Enter it below to access your dashboard.
              </p>

              <form onSubmit={e => { e.preventDefault(); handleVerify(); }} className="space-y-6">
                <OtpInput onChange={setOtp} />

                <button type="submit" disabled={!complete}
                  className={`btn-primary w-full justify-center py-3.5 text-sm ${!complete ? 'opacity-40 cursor-not-allowed' : ''}`}>
                  Verify & Access Dashboard
                </button>
              </form>

              <p className="text-sm text-muted mt-5">
                Didn&apos;t receive the OTP?{' '}
                {seconds > 0 ? (
                  <span className="text-secondary font-semibold">Resend OTP in {seconds}s</span>
                ) : (
                  <button type="button" onClick={() => setSeconds(47)} className="text-accent font-semibold hover:underline">Resend OTP</button>
                )}
              </p>

              <div className="mt-8 p-4 rounded-xl bg-accent/5 border border-[color:var(--accent)]/20 text-center">
                <p className="text-sm text-accent leading-relaxed">
                  If you did not see the code in your inbox, kindly check your spam folder or your SMS messages.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
