'use client';

import { Suspense, useState, useRef, useEffect } from 'react';
import {
  Shield, LogOut, Sun, Moon,
  MapPin, Mail, Eye, EyeOff,
  Check, Camera, ChevronRight, ChevronDown,
  AlertTriangle, HelpCircle, FileText,
  Info, KeyRound, UserCheck, Fingerprint,
  Building2, Banknote, CreditCard, ShieldCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

/* ─── Tab config ──────────────────────────────────────────────────────────── */
type TabId = 'profile' | 'account' | 'email' | 'coverage' | 'verification' | 'notifications' | 'password';

const TABS: { id: TabId; label: string }[] = [
  { id: 'profile',       label: 'Profile Details' },
  { id: 'account',       label: 'Account Update' },
  { id: 'email',         label: 'Change Email' },
  { id: 'coverage',      label: 'Coverage Details' },
  { id: 'verification',  label: 'Eyewitness Verification' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'password',      label: 'Password' },
];

const NIGERIAN_BANKS = [
  'Access Bank', 'Citibank', 'Ecobank', 'Fidelity Bank', 'First Bank of Nigeria',
  'First City Monument Bank (FCMB)', 'Globus Bank', 'Guaranty Trust Bank', 'Heritage Bank',
  'Keystone Bank', 'Kuda Bank', 'Opay', 'Palmpay', 'Polaris Bank', 'Providus Bank',
  'Stanbic IBTC Bank', 'Standard Chartered', 'Sterling Bank', 'SunTrust Bank',
  'Union Bank', 'United Bank for Africa (UBA)', 'Unity Bank', 'Wema Bank', 'Zenith Bank',
];

/* ─── Notification config ─────────────────────────────────────────────────── */
const NOTIF_LIST = [
  { key: 'broadcasts',    label: 'Coordinator Broadcasts',  desc: 'Official messages from your LGA coordinator',  on: true  },
  { key: 'verifications', label: 'Report Verifications',    desc: 'When your reports are reviewed or verified',   on: true  },
  { key: 'alerts',        label: 'Area Alerts',             desc: 'Security or incident alerts near your PU',    on: true  },
  { key: 'deadlines',     label: 'Deadline Reminders',      desc: 'Reminders for result submission deadlines',   on: false },
  { key: 'updates',       label: 'System Updates',          desc: 'App updates and platform announcements',      on: false },
  { key: 'results',       label: 'Live Result Updates',     desc: 'Real-time result aggregation notifications',  on: true  },
];

/* ─── Toggle component ────────────────────────────────────────────────────── */
function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button" onClick={onToggle}
      className="relative w-11 h-6 rounded-full transition-colors duration-300 focus:outline-none shrink-0"
      style={{ background: on ? 'var(--accent)' : 'var(--border)' }}>
      <span
        className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 ${on ? 'translate-x-5' : 'translate-x-0'}`}
      />
    </button>
  );
}

/* ─── Field ───────────────────────────────────────────────────────────────── */
function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-muted mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

/* ─── Section shell ───────────────────────────────────────────────────────── */
function SectionShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="card rounded-2xl overflow-hidden">
      {/* Section header */}
      <div className="px-6 py-5 border-b border-default">
        <h2 className="font-display text-xl font-bold text-accent">{title}</h2>
        <p className="text-sm text-muted mt-0.5">{sub}</p>
      </div>
      <div className="px-6 py-6">{children}</div>
    </div>
  );
}

/* ─── Profile Details tab ─────────────────────────────────────────────────── */
function ProfileTab() {
  const [firstName, setFirstName] = useState('Amara');
  const [lastName,  setLastName]  = useState('Okonkwo');
  const [phone,     setPhone]     = useState('+234 801 234 5678');
  const [gender,    setGender]    = useState('Female');
  const [dob,       setDob]       = useState('1990-04-15');
  const [saved,     setSaved]     = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <SectionShell title="Update your profile." sub="Here you can view and edit public profile information about yourself.">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Avatar */}
        <div>
          <label className="block text-xs font-semibold text-muted mb-3">Profile Photo</label>
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-20 h-20 rounded-full bg-accent flex items-center justify-center font-black text-white text-2xl shadow-md">
                AO
              </div>
              <button
                type="button" onClick={() => avatarRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-accent flex items-center justify-center shadow-sm border-2 border-card hover:opacity-90 transition-opacity">
                <Camera size={13} className="text-white" />
              </button>
              <input ref={avatarRef} type="file" accept="image/*" className="hidden" />
            </div>
            <div>
              <button
                type="button" onClick={() => avatarRef.current?.click()}
                className="text-sm font-semibold text-accent hover:underline">
                Add Profile Photo
              </button>
              <p className="text-xs text-muted mt-0.5">JPG, PNG or WebP — max 5 MB</p>
            </div>
          </div>
        </div>

        {/* Name row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First Name" required>
            <input value={firstName} onChange={e => setFirstName(e.target.value)}
              className="input-field min-h-[40px]" placeholder="First name" />
          </Field>
          <Field label="Last Name" required>
            <input value={lastName} onChange={e => setLastName(e.target.value)}
              className="input-field min-h-[40px]" placeholder="Last name" />
          </Field>
        </div>

        {/* Gender + DOB */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Gender" required>
            <div className="relative">
              <select value={gender} onChange={e => setGender(e.target.value)}
                className="input-field appearance-none pr-8 min-h-[40px]">
                <option>Female</option>
                <option>Male</option>
                <option>Prefer not to say</option>
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
            </div>
          </Field>
          <Field label="Date of Birth" required>
            <input type="date" value={dob} onChange={e => setDob(e.target.value)}
              className="input-field min-h-[40px]" />
          </Field>
        </div>

        {/* Phone */}
        <Field label="Phone Number">
          <input value={phone} onChange={e => setPhone(e.target.value)}
            className="input-field min-h-[40px]" placeholder="+234 xxx xxx xxxx" />
        </Field>

        <button type="submit"
          className="btn-primary w-full py-3 min-h-[40px] justify-center text-sm font-bold">
          {saved ? <><Check size={15} /> Saved!</> : 'Update Profile'}
        </button>
      </form>
    </SectionShell>
  );
}

/* ─── Account Update tab ──────────────────────────────────────────────────── */
function AccountTab() {
  const CURRENT = { bank: 'Guaranty Trust Bank', number: '0123456042', name: 'Amara Okonkwo' };

  const [bank,    setBank]    = useState(CURRENT.bank);
  const [number,  setNumber]  = useState(CURRENT.number);
  const [name,    setName]    = useState(CURRENT.name);
  const [bvn,     setBvn]     = useState('');
  const [saved,   setSaved]   = useState(false);

  const numberValid = /^\d{10}$/.test(number);
  const bvnValid = bvn.length === 0 || /^\d{11}$/.test(bvn);
  const dirty = bank !== CURRENT.bank || number !== CURRENT.number || name !== CURRENT.name;
  const canSave = numberValid && bvnValid && name.trim().length > 1 && dirty;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <SectionShell
      title="Update your account details."
      sub="Manage the bank account used for your payouts. Make sure these details are accurate to avoid failed transactions.">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Current account card */}
        <div className="rounded-2xl p-5 text-white relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/5" />
          <div className="flex items-center justify-between relative">
            <Building2 size={20} className="text-white/80" />
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-emerald-300">
              <ShieldCheck size={12} /> Verified
            </span>
          </div>
          <p className="font-mono text-lg tracking-[0.2em] mt-6 relative">
            •••• •••• {CURRENT.number.slice(-4)}
          </p>
          <div className="flex items-end justify-between mt-4 relative">
            <div>
              <p className="text-[9px] uppercase tracking-widest text-white/50">Account Name</p>
              <p className="text-sm font-semibold">{CURRENT.name}</p>
            </div>
            <p className="text-xs font-semibold text-white/80">{CURRENT.bank}</p>
          </div>
        </div>

        {/* Bank */}
        <Field label="Bank Name" required>
          <div className="relative">
            <Building2 size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <select value={bank} onChange={e => setBank(e.target.value)}
              className="input-field appearance-none pl-9 pr-8">
              {NIGERIAN_BANKS.map(b => <option key={b}>{b}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
          </div>
        </Field>

        {/* Account number + name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Account Number" required>
            <div className="relative">
              <CreditCard size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                value={number} inputMode="numeric" maxLength={10}
                onChange={e => setNumber(e.target.value.replace(/\D/g, ''))}
                className={`input-field pl-9 font-mono tracking-wider ${number.length > 0 && !numberValid ? 'border-red-500 focus:border-red-500' : ''}`}
                placeholder="10-digit NUBAN" />
            </div>
            {number.length > 0 && !numberValid && (
              <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><AlertTriangle size={11} /> Enter a valid 10-digit account number</p>
            )}
          </Field>
          <Field label="Account Name" required>
            <input value={name} onChange={e => setName(e.target.value)}
              className="input-field" placeholder="As registered with your bank" />
          </Field>
        </div>

        {/* BVN (optional) */}
        <Field label="BVN (optional)">
          <div className="relative">
            <Fingerprint size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={bvn} inputMode="numeric" maxLength={11}
              onChange={e => setBvn(e.target.value.replace(/\D/g, ''))}
              className={`input-field pl-9 font-mono tracking-wider ${!bvnValid ? 'border-red-500 focus:border-red-500' : ''}`}
              placeholder="11-digit BVN for verification" />
          </div>
          {!bvnValid && (
            <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><AlertTriangle size={11} /> BVN must be 11 digits</p>
          )}
        </Field>

        {/* Info note */}
        <div className="p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
          <Info size={13} className="shrink-0 mt-0.5" />
          Account name must match the name on your bank account. Updated details are re-verified before your next payout is processed.
        </div>

        <button type="submit" disabled={!canSave}
          className={`btn-primary w-full py-3 justify-center text-sm font-bold ${!canSave ? 'opacity-40 cursor-not-allowed' : ''}`}>
          {saved ? <><Check size={15} /> Account Updated</> : <><Banknote size={15} /> Save Account Details</>}
        </button>
      </form>
    </SectionShell>
  );
}

/* ─── Change Email tab ────────────────────────────────────────────────────── */
function EmailTab() {
  const [newEmail,  setNewEmail]  = useState('');
  const [confEmail, setConfEmail] = useState('');
  const [saved, setSaved] = useState(false);
  const mismatch = confEmail.length > 0 && newEmail !== confEmail;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (mismatch || !newEmail) return;
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <SectionShell title="Change your email." sub="Enter a new email address to update your login credentials.">
      <form onSubmit={handleSave} className="space-y-5 max-w-md">
        <Field label="Current Email">
          <div className="input-field flex items-center gap-2 cursor-default text-muted">
            <Mail size={13} style={{ color: 'var(--accent)' }} />
            <span className="text-sm text-primary">amara.okonkwo@email.com</span>
            <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-500/10 text-green-600 border border-green-500/20">Verified</span>
          </div>
        </Field>
        <Field label="New Email Address" required>
          <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)}
            className="input-field" placeholder="new@email.com" />
        </Field>
        <Field label="Confirm New Email" required>
          <input type="email" value={confEmail} onChange={e => setConfEmail(e.target.value)}
            className={`input-field ${mismatch ? 'border-red-500 focus:border-red-500' : ''}`}
            placeholder="Repeat new email" />
          {mismatch && <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1"><AlertTriangle size={11} /> Emails do not match</p>}
        </Field>

        <div className="p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
          <Info size={13} className="shrink-0 mt-0.5" />
          A verification link will be sent to your new email. Your current email will remain active until confirmed.
        </div>

        <button type="submit" disabled={!newEmail || mismatch}
          className={`btn-primary w-full py-3 justify-center text-sm font-bold ${(!newEmail || mismatch) ? 'opacity-40 cursor-not-allowed' : ''}`}>
          {saved ? <><Check size={15} /> Email Updated</> : 'Update Email'}
        </button>
      </form>
    </SectionShell>
  );
}

/* ─── Coverage Details tab ────────────────────────────────────────────────── */
function CoverageTab() {
  return (
    <SectionShell title="Your coverage assignment." sub="These details can only be updated with the approval of the NGelectionpolls support team. Kindly contact the team if you need to update your coverage details.">
      <div className="space-y-4">
        {[
          { label: 'State',        value: 'Lagos State',                  icon: MapPin },
          { label: 'LGA',           value: 'Ikeja Local Government Area',  icon: MapPin },
          { label: 'Ward',          value: 'Ward 5 – Ikeja North',         icon: MapPin },
          { label: 'Polling Unit',  value: 'PU 003 – Ikeja Central School',icon: MapPin },
          { label: 'PU Code',       value: '25/12/03/003',                 icon: FileText },
          { label: 'Party Agents',  value: '5 present',                    icon: UserCheck },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3 p-4 rounded-xl bg-dim border border-default">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-accent/10">
              <Icon size={15} style={{ color: 'var(--accent)' }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</p>
              <p className="text-sm font-semibold text-primary mt-0.5">{value}</p>
            </div>
          </div>
        ))}

        <div className="mt-2 p-4 rounded-xl border border-default bg-accent/4 flex items-start gap-3">
          <Info size={14} style={{ color: 'var(--accent)' }} className="shrink-0 mt-0.5" />
          <p className="text-xs text-muted leading-relaxed">
            To request a coverage update, contact the NGelectionpolls Support Team directly. Only the Support Team can review and approve requests to update coverage details.
          </p>
        </div>
      </div>
    </SectionShell>
  );
}

/* ─── Observer Verification tab ───────────────────────────────────────────── */
function VerificationTab() {
  return (
    <SectionShell title="Observer verification status." sub="Your accreditation and identity verification details as registered with INEC.">
      <div className="space-y-4">
        {/* Status badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: 'Eyewitness Role',   status: 'Active',    color: '#16a34a', icon: UserCheck  },
            { label: 'Accreditation',     status: 'Confirmed', color: '#4169E1', icon: Check      },
            { label: 'PVC Verification',  status: 'Verified',  color: '#9333ea', icon: Shield     },
          ].map(s => (
            <div key={s.label} className="flex items-center gap-3 p-4 rounded-xl border border-default bg-dim">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `${s.color}18` }}>
                <s.icon size={16} style={{ color: s.color }} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{s.label}</p>
                <p className="text-sm font-bold mt-0.5" style={{ color: s.color }}>{s.status}</p>
              </div>
            </div>
          ))}
        </div>

        {/* PVC & observer ID fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <Field label="Voter Registration Number (VRN)">
            <div className="input-field flex items-center gap-2 cursor-default">
              <Fingerprint size={13} style={{ color: 'var(--accent)' }} />
              <span className="text-sm text-primary font-mono">8523 •••• •••• 1204</span>
            </div>
          </Field>
          <Field label="Observer Credential ID">
            <div className="input-field flex items-center gap-2 cursor-default">
              <Shield size={13} style={{ color: 'var(--accent)' }} />
              <span className="text-sm text-primary font-mono">EW-2025-LG-00481</span>
            </div>
          </Field>
        </div>

        <div className="p-4 rounded-xl border border-default bg-dim flex items-start gap-3">
          <Info size={14} style={{ color: 'var(--accent)' }} className="shrink-0 mt-0.5" />
          <p className="text-xs text-muted leading-relaxed">
            Your verification was completed on <strong className="text-primary">February 12, 2025</strong>. If you believe your credentials are incorrect, contact your LGA coordinator.
          </p>
        </div>
      </div>
    </SectionShell>
  );
}

/* ─── Notifications tab ───────────────────────────────────────────────────── */
function NotificationsTab() {
  const [notifs, setNotifs] = useState(
    Object.fromEntries(NOTIF_LIST.map(n => [n.key, n.on]))
  );

  return (
    <SectionShell title="Notification preferences." sub="Choose what you want to be notified about during election monitoring.">
      <div className="divide-y divide-dim">
        {NOTIF_LIST.map(n => (
          <div key={n.key} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-primary">{n.label}</p>
              <p className="text-xs text-muted mt-0.5">{n.desc}</p>
            </div>
            <Toggle on={notifs[n.key]} onToggle={() => setNotifs(v => ({ ...v, [n.key]: !v[n.key] }))} />
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-default">
        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">Delivery Channels</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'Push Notifications', on: true  },
            { label: 'SMS Alerts',          on: false },
          ].map(ch => (
            <div key={ch.label} className="flex items-center justify-between p-3.5 rounded-xl bg-dim border border-default">
              <p className="text-sm font-semibold text-primary">{ch.label}</p>
              <Toggle on={ch.on} onToggle={() => {}} />
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

/* ─── Password tab ────────────────────────────────────────────────────────── */
function PasswordTab() {
  const [current,  setCurrent]  = useState('');
  const [next,     setNext]     = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [show,     setShow]     = useState({ current: false, next: false, confirm: false });
  const [saved,    setSaved]    = useState(false);

  const strength = next.length === 0 ? 0 : next.length < 6 ? 1 : next.length < 10 ? 2 : /[A-Z]/.test(next) && /\d/.test(next) && /[^A-Za-z0-9]/.test(next) ? 4 : 3;
  const mismatch = confirm.length > 0 && next !== confirm;
  const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const STRENGTH_COLORS = ['', '#ef4444', '#f59e0b', '#22c55e', '#16a34a'];

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!current || !next || mismatch) return;
    setSaved(true);
    setTimeout(() => { setSaved(false); setCurrent(''); setNext(''); setConfirm(''); }, 2500);
  }

  function PasswordInput({ label, value, onChange, showKey }: {
    label: string; value: string; onChange: (v: string) => void; showKey: 'current' | 'next' | 'confirm';
  }) {
    return (
      <Field label={label} required>
        <div className="relative">
          <input
            type={show[showKey] ? 'text' : 'password'} value={value}
            onChange={e => onChange(e.target.value)}
            className={`input-field pr-10 ${showKey === 'confirm' && mismatch ? 'border-red-500' : ''}`}
            placeholder={showKey === 'current' ? 'Current password' : showKey === 'next' ? 'New password' : 'Confirm new password'}
          />
          <button type="button"
            onClick={() => setShow(s => ({ ...s, [showKey]: !s[showKey] }))}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary transition-colors">
            {show[showKey] ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </Field>
    );
  }

  return (
    <SectionShell title="Change your password." sub="Use a strong password with a mix of letters, numbers, and symbols.">
      <form onSubmit={handleSave} className="space-y-5 max-w-md">
        <PasswordInput label="Current Password" value={current} onChange={setCurrent} showKey="current" />
        <PasswordInput label="New Password"     value={next}    onChange={setNext}    showKey="next" />

        {/* Strength meter */}
        {next.length > 0 && (
          <div>
            <div className="flex gap-1 mb-1">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex-1 h-1.5 rounded-full transition-all duration-300"
                  style={{ background: i <= strength ? STRENGTH_COLORS[strength] : 'var(--bg-dim)' }} />
              ))}
            </div>
            <p className="text-xs font-semibold" style={{ color: STRENGTH_COLORS[strength] }}>
              {STRENGTH_LABELS[strength]} password
            </p>
          </div>
        )}

        <PasswordInput label="Confirm New Password" value={confirm} onChange={setConfirm} showKey="confirm" />
        {mismatch && <p className="text-xs text-red-500 -mt-3 flex items-center gap-1"><AlertTriangle size={11} /> Passwords do not match</p>}

        {/* 2FA promo */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-dim border border-default">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-accent/10">
              <KeyRound size={15} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary">Two-Factor Authentication</p>
              <p className="text-xs text-muted">Add an extra layer of security</p>
            </div>
          </div>
          <button type="button" className="text-xs font-bold text-accent hover:underline shrink-0">Enable →</button>
        </div>

        <button type="submit" disabled={!current || !next || mismatch}
          className={`btn-primary w-full py-3 justify-center text-sm font-bold ${(!current || !next || mismatch) ? 'opacity-40 cursor-not-allowed' : ''}`}>
          {saved ? <><Check size={15} /> Password Updated</> : 'Update Password'}
        </button>
      </form>
    </SectionShell>
  );
}

/* ─── Main Settings Page ──────────────────────────────────────────────────── */
function SettingsPageContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname() ?? '/eyewitness/settings';
  const urlTab = TABS.find(t => t.id === searchParams?.get('tab'))?.id ?? 'profile';
  const [tab, setTab] = useState<TabId>(urlTab);
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();

  useEffect(() => {
    if (urlTab !== tab) setTab(urlTab);
  }, [urlTab]); // eslint-disable-line react-hooks/exhaustive-deps

  function selectTab(id: TabId) {
    setTab(id);
    router.replace(id === 'profile' ? pathname : `${pathname}?tab=${id}`);
  }

  const tabContent: Record<TabId, React.ReactNode> = {
    profile:       <ProfileTab />,
    account:       <AccountTab />,
    email:         <EmailTab />,
    coverage:      <CoverageTab />,
    verification:  <VerificationTab />,
    notifications: <NotificationsTab />,
    password:      <PasswordTab />,
  };

  return (
    <div className="min-h-full bg-page">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

        {/* Page heading */}
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary">Settings</h1>
          <p className="text-sm text-muted mt-1">Manage your account, coverage and notification preferences</p>
        </div>

        {/* ── Tab bar ── */}
        <div className="relative mb-6">
          <div className="flex overflow-x-auto scrollbar-none gap-0 border-b border-default"
            style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}>
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => selectTab(t.id)}
                className={`shrink-0 px-4 py-3 text-sm font-semibold transition-all duration-200 border-b-2 -mb-px whitespace-nowrap ${
                  tab === t.id
                    ? 'border-accent text-accent'
                    : 'border-transparent text-muted hover:text-primary hover:border-default'
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab content ── */}
        <div key={tab} style={{ animation: 'fadeSlideIn 0.18s ease both' }}>
          {tabContent[tab]}
        </div>

        {/* ── Utility links ── */}
        <div className="mt-6 card rounded-2xl overflow-hidden">
          {[
            { icon: HelpCircle,   label: 'Help & Support',         sub: 'FAQs, guides and contact support' },
            { icon: FileText,     label: 'Eyewitness Guidelines',   sub: 'Official NGelectionpolls election monitoring guide' },
            { icon: Info,         label: 'About NGelectionpolls',   sub: 'v2.4.1 · Build 2025.06' },
          ].map(({ icon: Icon, label, sub }, i, arr) => (
            <button key={label}
              className={`flex items-center gap-4 w-full px-5 py-4 hover:bg-dim transition-colors text-left ${i < arr.length - 1 ? 'border-b border-dim' : ''}`}>
              <div className="w-9 h-9 rounded-xl bg-dim flex items-center justify-center shrink-0">
                <Icon size={15} style={{ color: 'var(--accent)' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-primary">{label}</p>
                <p className="text-xs text-muted mt-0.5">{sub}</p>
              </div>
              <ChevronRight size={15} className="text-muted shrink-0" />
            </button>
          ))}
        </div>

        {/* Appearance + Sign out */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button onClick={toggleTheme}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-sm border border-default hover:bg-dim transition-all duration-200 text-secondary">
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
            {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          </button>
          <button onClick={() => router.push('/')}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-sm text-red-500 border-2 border-red-500/25 hover:bg-red-500/8 transition-all duration-200">
            <LogOut size={16} />
            Sign Out
          </button>
        </div>

        <p className="text-center text-xs text-muted mt-6 mb-2">NGelectionpolls Eyewitness Portal · v2.4.1</p>
      </div>

      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .scrollbar-none::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsPageContent />
    </Suspense>
  );
}