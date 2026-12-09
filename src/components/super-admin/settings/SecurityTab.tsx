'use client';

import { useState } from 'react';
import { Lock, Shield, KeyRound, Smartphone, Monitor, LogOut } from 'lucide-react';
import { SectionCard, Pill } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { Field, fieldCls, SettingRow, Toggle } from './parts';

const SESSIONS = [
  { id: 's1', device: 'Chrome · macOS', location: 'Lagos, NG', last: 'Active now', current: true },
  { id: 's2', device: 'Safari · iPhone', location: 'Lagos, NG', last: '2h ago', current: false },
  { id: 's3', device: 'Edge · Windows', location: 'Abuja, NG', last: 'Yesterday', current: false },
];

export default function SecurityTab() {
  const { log } = useSuperAdmin();
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [twoFA, setTwoFA] = useState(true);
  const [twoKey, setTwoKey] = useState(true);
  const [sessions, setSessions] = useState(SESSIONS);

  const pwValid = pw.current.length > 0 && pw.next.length >= 8 && pw.next === pw.confirm;
  function changePw() {
    if (!pwValid) return;
    log('security:password_change', 'Password updated', true);
    setPw({ current: '', next: '', confirm: '' });
  }
  function revoke(id: string) { setSessions(s => s.filter(x => x.id !== id)); log('security:session_revoke', id, true); }

  return (
    <>
      <SectionCard title="Change password" subtitle="Use at least 8 characters with a mix of letters and numbers." className="mb-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Current password"><input type="password" className={fieldCls} value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} /></Field>
          <Field label="New password"><input type="password" className={fieldCls} value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label="Confirm new"><input type="password" className={fieldCls} value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} /></Field>
        </div>
        {pw.next.length > 0 && pw.next.length < 8 && <p className="text-xs text-amber-500 mt-2">Password must be at least 8 characters.</p>}
        {pw.confirm.length > 0 && pw.next !== pw.confirm && <p className="text-xs text-red-500 mt-2">Passwords do not match.</p>}
        <button disabled={!pwValid} onClick={changePw} className="btn-primary !py-2 text-sm mt-4 disabled:opacity-50 disabled:cursor-not-allowed"><KeyRound size={15} /> Update password</button>
      </SectionCard>

      <SectionCard title="Authentication" className="mb-5">
        <div className="space-y-2.5">
          <SettingRow icon={Shield} title="Two-factor authentication" desc="Require a one-time code from your authenticator app at sign-in.">
            <Toggle on={twoFA} label="Two-factor authentication" onChange={() => { log('security:2fa', twoFA ? 'off' : 'on', true); setTwoFA(v => !v); }} />
          </SettingRow>
          <SettingRow icon={Lock} title="Two-key approvals" desc="Require a second administrator to confirm privileged actions — payouts, result publishing and role changes.">
            <Toggle on={twoKey} label="Two-key approvals" onChange={() => { log('security:two_key', twoKey ? 'off' : 'on', true); setTwoKey(v => !v); }} />
          </SettingRow>
        </div>
      </SectionCard>

      <SectionCard title="Active sessions" subtitle="Devices currently signed in to your account.">
        <div className="space-y-2.5">
          {sessions.map(s => (
            <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-default">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-dim flex items-center justify-center shrink-0">{s.device.includes('iPhone') ? <Smartphone size={16} className="text-muted" /> : <Monitor size={16} className="text-muted" />}</div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary flex items-center gap-2 flex-wrap">{s.device}{s.current && <Pill cls="bg-accent/12 text-accent border border-accent/25">This device</Pill>}</p>
                  <p className="text-xs text-muted">{s.location} · {s.last}</p>
                </div>
              </div>
              {!s.current && <button onClick={() => revoke(s.id)} className="btn-secondary !py-1.5 !px-2.5 text-xs text-red-500 shrink-0"><LogOut size={13} /> Revoke</button>}
            </div>
          ))}
        </div>
      </SectionCard>
    </>
  );
}
