'use client';

import { Suspense, useState, useRef, useEffect, useMemo } from 'react';
import {
  LogOut, Sun, Moon,
  MapPin, Mail, Eye, EyeOff,
  Check, Camera, ChevronRight, ChevronDown,
  AlertTriangle, HelpCircle, FileText,
  Info, KeyRound, UserCheck,
  ClipboardList, Search, Plus, X, Star, Zap,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  WATCHLIST_KEY, WATCH_REGIONS, WATCH_PUS, WATCH_STATE_OPTIONS,
  type WatchPU,
} from '@/data/watchlist';

/* ─── Tab config ──────────────────────────────────────────────────────────── */
type TabId = 'profile' | 'email' | 'coverage' | 'notifications' | 'password';

const TABS: { id: TabId; label: string }[] = [
  { id: 'profile',       label: 'Profile Details' },
  { id: 'email',         label: 'Change Email' },
  { id: 'coverage',      label: 'Followed Area' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'password',      label: 'Password' },
];

/* ─── Notification config ─────────────────────────────────────────────────── */
const NOTIF_LIST = [
  { key: 'verified',    label: 'Verified Results',        desc: 'When new results are verified and published in your followed area', on: true  },
  { key: 'reports',     label: 'New Eyewitness Reports',  desc: 'When eyewitnesses file new field reports in areas you follow',      on: true  },
  { key: 'flags',       label: 'Flagged Inconsistencies', desc: 'When a collation mismatch or irregularity is flagged',             on: true  },
  { key: 'collation',   label: 'Collation Updates',       desc: 'Progress updates as wards and LGAs report results',                on: true  },
  { key: 'broadcasts',  label: 'Official Broadcasts',     desc: 'Announcements from the NGelectionpolls desk',                      on: false },
  { key: 'updates',     label: 'System Updates',          desc: 'App updates and platform announcements',                           on: false },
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
  const [firstName, setFirstName] = useState('Ngozi');
  const [lastName,  setLastName]  = useState('Adeyemi');
  const [phone,     setPhone]     = useState('+234 802 345 6789');
  const [gender,    setGender]    = useState('Female');
  const [dob,       setDob]       = useState('1992-09-22');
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
                NA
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
            <span className="text-sm text-primary">ngozi.adeyemi@email.com</span>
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

/* ─── Followed Area tab ───────────────────────────────────────────────────── */
function WatchSelect({ label, value, onChange, placeholder, options, disabled }: {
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
        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
      </div>
    </label>
  );
}

function CoverageTab() {
  const [watch, setWatch]   = useState<string[]>([]);
  const [pState, setPState] = useState('all');
  const [pLga, setPLga]     = useState('all');
  const [pWard, setPWard]   = useState('all');
  const [search, setSearch] = useState('');

  /* Hydrate persisted watchlist after mount (avoids SSR mismatch) */
  useEffect(() => {
    try {
      const w = localStorage.getItem(WATCHLIST_KEY);
      if (w) {
        const parsed = JSON.parse(w);
        if (Array.isArray(parsed)) setWatch(parsed.filter((x): x is string => typeof x === 'string'));
      }
    } catch { /* ignore */ }
  }, []);

  function persist(next: string[]) {
    setWatch(next);
    try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }
  function addPU(id: string)    { if (!watch.includes(id)) persist([...watch, id]); }
  function removePU(id: string) { persist(watch.filter(x => x !== id)); }
  function clearAll()           { persist([]); }

  const lgaOptions = useMemo(() => {
    if (pState === 'all') return [];
    const reg = WATCH_REGIONS.find(r => r.state === pState);
    return reg ? reg.lgas.map(l => `${l.lga} LGA`) : [];
  }, [pState]);

  const wardOptions = useMemo(() => {
    if (pState === 'all' || pLga === 'all') return [];
    const reg = WATCH_REGIONS.find(r => r.state === pState);
    const lga = reg?.lgas.find(l => `${l.lga} LGA` === pLga);
    return lga ? lga.wards : [];
  }, [pState, pLga]);

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WATCH_PUS.filter(pu => {
      if (pState !== 'all' && pu.state !== pState) return false;
      if (pLga   !== 'all' && pu.lga   !== pLga)   return false;
      if (pWard  !== 'all' && pu.ward  !== pWard)  return false;
      if (q && !`${pu.name} ${pu.ward} ${pu.lga} ${pu.state}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pState, pLga, pWard, search]);

  const watched = watch
    .map(id => WATCH_PUS.find(p => p.id === id))
    .filter((p): p is WatchPU => Boolean(p));

  function onStateChange(v: string) { setPState(v); setPLga('all'); setPWard('all'); }
  function onLgaChange(v: string)   { setPLga(v); setPWard('all'); }

  return (
    <SectionShell
      title="Your polling-unit watchlist."
      sub="Add any polling unit — from any state, LGA or ward where elections are holding — to your watchlist. Watchlisted units get real-time results and incident updates as priority, ahead of everywhere else you follow. Add, remove or change them anytime.">
      <div className="space-y-6">

        {/* ── Current watchlist ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-2">
              Watchlist
              {watched.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-accent/15" style={{ color: 'var(--accent)' }}>
                  {watched.length}
                </span>
              )}
            </p>
            {watched.length > 0 && (
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-red-500 hover:underline">
                Clear all
              </button>
            )}
          </div>

          {watched.length === 0 ? (
            <div className="rounded-xl border border-dashed border-default p-7 text-center">
              <Star size={24} className="mx-auto mb-2 text-muted" />
              <p className="text-sm font-semibold text-primary">No polling units on your watchlist yet</p>
              <p className="text-xs text-muted mt-1">Use the picker below to add the units you want prioritised for real-time updates.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {watched.map(pu => (
                <div key={pu.id} className="flex items-center gap-3 p-3.5 rounded-xl bg-dim border border-default">
                  <div className="w-9 h-9 rounded-xl grid place-items-center shrink-0 bg-accent/10">
                    <Star size={15} style={{ color: 'var(--accent)', fill: 'var(--accent)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-primary truncate">{pu.name}</p>
                    <p className="text-[11px] text-muted truncate mt-0.5">{pu.ward} · {pu.lga} · {pu.state}</p>
                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                      <Zap size={10} /> Priority updates
                    </span>
                  </div>
                  <button type="button" onClick={() => removePU(pu.id)} aria-label={`Remove ${pu.name} from watchlist`}
                    className="w-8 h-8 rounded-lg grid place-items-center text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0">
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Add a polling unit ── */}
        <div className="pt-5 border-t border-default">
          <p className="text-xs font-bold uppercase tracking-wider text-muted mb-3">Add a polling unit</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            <WatchSelect label="State" value={pState} onChange={onStateChange}
              placeholder="All states" options={WATCH_STATE_OPTIONS} />
            <WatchSelect label="LGA" value={pLga} onChange={onLgaChange}
              placeholder={pState === 'all' ? 'Select a state first' : 'All LGAs'}
              options={lgaOptions} disabled={pState === 'all'} />
            <WatchSelect label="Ward" value={pWard} onChange={setPWard}
              placeholder={pLga === 'all' ? 'Select an LGA first' : 'All wards'}
              options={wardOptions} disabled={pLga === 'all'} />
          </div>

          <div className="relative mb-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="input-field pl-9" placeholder="Search polling units by name…" />
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pr-0.5">
            {results.length === 0 ? (
              <div className="rounded-xl border border-dashed border-default p-6 text-center">
                <MapPin size={20} className="mx-auto mb-2 text-muted" />
                <p className="text-sm font-medium text-muted">No polling units match your filters</p>
              </div>
            ) : (
              results.map(pu => {
                const added = watch.includes(pu.id);
                return (
                  <div key={pu.id} className="flex items-center gap-3 p-3 rounded-xl border border-default hover:bg-dim transition-colors">
                    <div className="w-8 h-8 rounded-lg grid place-items-center shrink-0 bg-dim">
                      <MapPin size={14} style={{ color: 'var(--accent)' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-primary truncate">{pu.name}</p>
                      <p className="text-[11px] text-muted truncate mt-0.5">{pu.ward} · {pu.lga} · {pu.state}</p>
                    </div>
                    <button type="button" onClick={() => addPU(pu.id)} disabled={added}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        added
                          ? 'bg-accent/10 cursor-default'
                          : 'border border-default text-secondary hover:bg-accent/10 hover:border-accent/40'
                      }`}
                      style={added ? { color: 'var(--accent)' } : undefined}>
                      {added ? <><Check size={13} /> Added</> : <><Plus size={13} /> Add</>}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── Info note ── */}
        <div className="p-4 rounded-xl border border-default bg-accent/4 flex items-start gap-3">
          <Zap size={14} style={{ color: 'var(--accent)' }} className="shrink-0 mt-0.5" />
          <p className="text-xs text-muted leading-relaxed">
            Watchlisted units are monitored in real time — you are alerted first when their results are verified or an incident is flagged there, ahead of updates from every other area you follow.
          </p>
        </div>
      </div>
    </SectionShell>
  );
}

/* ─── Notifications tab ───────────────────────────────────────────────────── */
function NotificationsTab({ broadcastDescription }: { broadcastDescription: string }) {
  const [notifs, setNotifs] = useState(
    Object.fromEntries(NOTIF_LIST.map(n => [n.key, n.on]))
  );

  return (
    <SectionShell title="Notification preferences." sub="Choose what you want to be notified about as you follow election updates.">
      <div className="divide-y divide-dim">
        {NOTIF_LIST.map(n => (
          <div key={n.key} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-primary">{n.label}</p>
              <p className="text-xs text-muted mt-0.5">{n.key === 'broadcasts' ? broadcastDescription : n.desc}</p>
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
interface SubscriberSettingsProps {
  signOutPath?: string;
  portalLabel?: string;
  guidelinesLabel?: string;
  aboutLabel?: string;
  broadcastDescription?: string;
}

function SubscriberSettingsContent({
  signOutPath = '/',
  portalLabel = 'NGelectionpolls Subscriber Portal · v2.4.1',
  guidelinesLabel = 'Subscriber Guidelines',
  aboutLabel = 'About NGelectionpolls',
  broadcastDescription = 'Announcements from the NGelectionpolls desk',
}: SubscriberSettingsProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname() ?? '/subscriber/settings';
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
    email:         <EmailTab />,
    coverage:      <CoverageTab />,
    notifications: <NotificationsTab broadcastDescription={broadcastDescription} />,
    password:      <PasswordTab />,
  };

  return (
    <div className="min-h-full bg-page">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">

        {/* Page heading */}
        <div className="mb-6">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary">Settings</h1>
          <p className="text-sm text-muted mt-1">Manage your account, followed areas and notification preferences</p>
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
            { icon: FileText,     label: guidelinesLabel,           sub: 'How to follow, confirm and flag results' },
            { icon: Info,         label: aboutLabel,                sub: 'v2.4.1 · Build 2025.06' },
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
          <button onClick={() => router.push(signOutPath)}
            className="flex items-center justify-center gap-2 py-3 rounded-2xl font-semibold text-sm text-red-500 border-2 border-red-500/25 hover:bg-red-500/8 transition-all duration-200">
            <LogOut size={16} />
            Sign Out
          </button>
        </div>

        <p className="text-center text-xs text-muted mt-6 mb-2">{portalLabel}</p>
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

export default function SubscriberSettings(props: SubscriberSettingsProps = {}) {
  return (
    <Suspense fallback={null}>
      <SubscriberSettingsContent {...props} />
    </Suspense>
  );
}
