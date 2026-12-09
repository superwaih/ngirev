'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Radio, Lock, Mail, KeyRound, Eye, EyeOff, ArrowLeft, ArrowRight,
  Sun, Moon, ShieldCheck, type LucideIcon,
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { SR_ROLES, type SRRoleId } from './roles';
import { getSRParty, type SRPartyId } from './party';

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

export default function SituationRoomLoginPage({ partyId = 'ok' }: { partyId?: SRPartyId } = {}) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const [roleId, setRoleId] = useState<SRRoleId>('national');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [opCode, setOpCode] = useState('');
  const [showPass, setShowPass] = useState(false);

  const party = getSRParty(partyId);
  const isAdc = party.id === 'adc';
  const isJdpc = party.id === 'jdpc';
  const availableRoles = party.allowedRoleIds
    ? SR_ROLES.filter(role => party.allowedRoleIds?.includes(role.id))
    : SR_ROLES;
  const active = availableRoles.find(r => r.id === roleId)!;
  const ActiveIcon = active.icon;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`${party.basePath}/${roleId}`);
  };

  const bg = isJdpc
    ? isDark
      ? 'radial-gradient(120% 120% at 50% -10%, #46151c 0%, #241014 48%, #10080a 100%)'
      : 'radial-gradient(120% 120% at 50% -10%, #f7dfe0 0%, #fff8f4 48%, #f1ece7 100%)'
    : isDark
    ? 'radial-gradient(120% 120% at 50% -10%, #0c3320 0%, #08210f 45%, #050a07 100%)'
    : 'radial-gradient(120% 120% at 50% -10%, #d1fae5 0%, #f0fdf4 45%, #f5f3ef 100%)';

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 py-10"
      style={{ background: bg }}>

      {/* ambient layers */}
      <div className={`absolute inset-0 pointer-events-none ${isDark ? 'bg-grid-dark opacity-[0.18]' : 'bg-grid opacity-60'}`} />
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full blur-[120px] pointer-events-none"
          style={{ background: isJdpc ? (isDark ? 'rgba(180,35,43,0.25)' : 'rgba(180,35,43,0.16)') : isDark ? 'rgba(16,185,129,0.18)' : 'rgba(16,185,129,0.14)' }} />
      <div className="absolute bottom-[-15%] right-[-5%] w-80 h-80 rounded-full blur-[120px] pointer-events-none"
          style={{ background: isJdpc ? 'rgba(180,35,43,0.15)' : isAdc ? 'rgba(194,65,12,0.20)' : 'rgba(245,158,11,0.10)' }} />
      {isAdc && (
        <div className="absolute top-[20%] left-[-8%] w-72 h-72 rounded-full blur-[130px] pointer-events-none"
          style={{ background: 'rgba(234,88,12,0.12)' }} />
      )}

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
          Situation Room live
        </div>
      </div>

      <style>{`@keyframes srFadeIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}`}</style>

      <div className="relative w-full max-w-xl" style={{ animation: 'srFadeIn 0.35s ease both' }}>
        {/* brand mark */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="relative mb-4">
            {party.logoSrc ? (
              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white p-1.5 border"
                style={{ borderColor: `${party.secondary}66`, boxShadow: `0 0 40px ${party.secondary}40` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={party.logoSrc} alt={`${party.name} logo`} className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center border border-emerald-400/30"
                style={{ background: 'linear-gradient(145deg, rgba(16,185,129,0.22), rgba(16,185,129,0.06))', boxShadow: '0 0 40px rgba(16,185,129,0.22)' }}>
                <Radio size={30} className="text-emerald-600 dark:text-emerald-300" />
              </div>
            )}
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] mb-1"
            style={isAdc || isJdpc ? { color: isDark ? (isJdpc ? '#f7b6b9' : '#fdba74') : party.secondary } : undefined}>
            <span className={isAdc || isJdpc ? '' : 'text-emerald-700/70 dark:text-emerald-300/70'}>{party.name}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-emerald-950 dark:text-emerald-50 tracking-tight">
            Election Coordination Team
          </h1>
          <p className="text-sm text-emerald-800/60 dark:text-emerald-200/50 mt-1">
            {isJdpc ? 'Situation Room — secure coordinator access' : 'Situation Room — secure coordinator & agent access'}
          </p>
        </div>

        <div className="rounded-3xl border p-6 sm:p-8
          border-black/10 bg-white/70 backdrop-blur-xl shadow-xl
          dark:border-white/10 dark:bg-white/[0.03]">

          {/* role selector */}
          <p className="text-[11px] font-semibold uppercase tracking-widest mb-2.5 text-emerald-800/70 dark:text-emerald-200/50">
            Sign in as
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3" role="radiogroup" aria-label="Coordination role">
            {availableRoles.map(r => {
              const Icon = r.icon;
              const selected = r.id === roleId;
              return (
                <button key={r.id} type="button" role="radio" aria-checked={selected}
                  onClick={() => setRoleId(r.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-all
                    ${selected
                      ? isJdpc ? 'border-red-700/60 bg-red-700/10 dark:border-red-300/50 dark:bg-red-300/10' : 'border-emerald-500/60 bg-emerald-500/10 dark:border-emerald-400/50 dark:bg-emerald-400/10'
                      : 'border-black/10 bg-black/[0.02] hover:border-emerald-500/30 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-emerald-400/30'}`}>
                  <Icon size={15} className={selected ? 'text-emerald-600 dark:text-emerald-300 shrink-0' : 'text-emerald-800/45 dark:text-emerald-200/40 shrink-0'} />
                  <span className={`text-xs font-bold leading-tight ${selected ? 'text-emerald-950 dark:text-emerald-50' : 'text-emerald-900/70 dark:text-emerald-100/60'}`}>
                    {r.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* active role tagline */}
          <div className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 mb-6 ${active.chip}`}>
            <ActiveIcon size={14} className="mt-0.5 shrink-0" />
            <p className="text-[11px] font-medium leading-relaxed">{active.tagline}</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field id="sr-email" label="Coordinator email" type="email" value={email} onChange={setEmail}
              placeholder={party.emailPlaceholder} icon={Mail} autoComplete="email" />
            <Field id="sr-pass" label="Password" type={showPass ? 'text' : 'password'} value={password} onChange={setPassword}
              placeholder="••••••••" icon={Lock} autoComplete="current-password"
              trailing={
                <button type="button" onClick={() => setShowPass(s => !s)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-700/45 hover:text-emerald-900 dark:text-emerald-200/40 dark:hover:text-emerald-100 transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              } />
            <Field id="sr-op" label="Operation code" value={opCode} onChange={setOpCode}
              placeholder={party.opCodePlaceholder} icon={KeyRound} mono />

            <button type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500
                px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 transition-all active:scale-[0.99]"
              style={isAdc ? { background: `linear-gradient(90deg, #059669 0%, #047857 55%, ${party.secondary} 130%)` } : isJdpc ? { background: 'linear-gradient(105deg, #8d1822 0%, #b4232b 58%, #6e1119 100%)' } : undefined}>
              Enter the Situation Room <ArrowRight size={16} />
            </button>
          </form>

          <div className="flex items-center justify-center gap-1.5 mt-5 text-[11px] text-emerald-800/50 dark:text-emerald-200/40">
            <ShieldCheck size={12} />
            Access is logged. Credentials are issued by your coordinating officer.
          </div>
        </div>
      </div>
    </div>
  );
}
