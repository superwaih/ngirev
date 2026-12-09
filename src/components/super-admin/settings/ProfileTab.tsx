'use client';

import { useState } from 'react';
import { Shield, Camera, LifeBuoy, BookOpen, Info, ChevronRight, Check, type LucideIcon } from 'lucide-react';
import { SectionCard, Pill } from '@/components/super-admin/ui';
import { useSuperAdmin, CURRENT_ADMIN } from '@/context/SuperAdminContext';
import { roleById } from '@/data/superAdminRbac';
import { Field, fieldCls } from './parts';

export default function ProfileTab() {
  const { log } = useSuperAdmin();
  const role = roleById(CURRENT_ADMIN.roleId);
  const [form, setForm] = useState({
    firstName: 'Chinedu', lastName: 'Okafor',
    email: 'c.okafor@ngelectionpolls.org', phone: '+234 802 345 6789',
    title: CURRENT_ADMIN.title,
  });
  const [saved, setSaved] = useState(false);

  function update(k: keyof typeof form, v: string) { setForm(f => ({ ...f, [k]: v })); setSaved(false); }
  function save() { log('profile:update', `${form.firstName} ${form.lastName}`); setSaved(true); }

  return (
    <>
      <SectionCard title="Update your profile" subtitle="View and edit your administrator profile information." className="mb-5">
        <div className="flex items-center gap-4 pb-5 border-b border-default">
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center font-display font-bold text-white text-xl">{CURRENT_ADMIN.initials}</div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-dim border border-default flex items-center justify-center"><Camera size={12} className="text-muted" /></span>
          </div>
          <div>
            <button className="text-sm font-bold text-accent">Add profile photo</button>
            <p className="text-xs text-muted mt-0.5">JPG, PNG or WebP — max 5 MB</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-5">
          <Field label="First name"><input className={fieldCls} value={form.firstName} onChange={e => update('firstName', e.target.value)} /></Field>
          <Field label="Last name"><input className={fieldCls} value={form.lastName} onChange={e => update('lastName', e.target.value)} /></Field>
          <Field label="Email address"><input type="email" className={fieldCls} value={form.email} onChange={e => update('email', e.target.value)} /></Field>
          <Field label="Phone number"><input className={fieldCls} value={form.phone} onChange={e => update('phone', e.target.value)} /></Field>
          <div className="sm:col-span-2"><Field label="Job title"><input className={fieldCls} value={form.title} onChange={e => update('title', e.target.value)} /></Field></div>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-5">
          <button onClick={save} className="btn-primary !py-2.5 text-sm">{saved ? <><Check size={15} /> Saved</> : 'Update profile'}</button>
          <Pill cls="bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25"><Shield size={11} /> 2FA on</Pill>
          <span className="text-xs text-muted">{role?.name} · {CURRENT_ADMIN.roleId}</span>
        </div>
      </SectionCard>

      <div className="space-y-2.5">
        <LinkRow icon={LifeBuoy} title="Help & Support" desc="FAQs, guides and contact support" />
        <LinkRow icon={BookOpen} title="Administrator Guidelines" desc="Two-key approvals, audit and escalation policy" />
        <LinkRow icon={Info} title="About NGelectionpolls" desc="v2.4.1 · Build 2026.06" />
      </div>
    </>
  );
}

function LinkRow({ icon: Icon, title, desc }: { icon: LucideIcon; title: string; desc: string }) {
  return (
    <button className="flex items-center justify-between w-full p-3.5 rounded-xl border border-default hover:bg-dim transition-colors">
      <span className="flex items-center gap-3 min-w-0">
        <span className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center shrink-0"><Icon size={16} className="text-accent" /></span>
        <span className="min-w-0 text-left">
          <span className="block text-sm font-semibold text-primary">{title}</span>
          <span className="block text-xs text-muted">{desc}</span>
        </span>
      </span>
      <ChevronRight size={16} className="text-muted shrink-0" />
    </button>
  );
}
