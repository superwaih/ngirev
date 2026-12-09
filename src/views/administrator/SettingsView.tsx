'use client';

import { useState } from 'react';
import { Settings, Shield, Camera, Check, MapPin } from 'lucide-react';
import { PageHeader, FilterChips, SectionCard, Pill, Table, Th, Td } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { puStatus } from '@/views/super-admin/ResultsView';
import SecurityTab from '@/components/super-admin/settings/SecurityTab';
import NotificationsTab from '@/components/super-admin/settings/NotificationsTab';
import SystemTab from '@/components/super-admin/settings/SystemTab';
import { Field, fieldCls } from '@/components/super-admin/settings/parts';
import { ASSIGNED_PUS, ASSIGNED_PU_CODES, CURRENT_ADMINISTRATOR } from '@/data/administratorAssignments';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'assigned', label: 'Assigned Polling Units' },
  { key: 'security', label: 'Security' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'system', label: 'System' },
];

export default function AdministratorSettingsView() {
  const [tab, setTab] = useState('profile');

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[900px] mx-auto pb-safe">
      <PageHeader icon={Settings} title="Settings" subtitle="Your profile, assigned polling units, security & notification preferences" />
      <div className="mb-4 sm:mb-5 overflow-x-auto scrollbar-hide pb-1"><FilterChips options={TABS} value={tab} onChange={setTab} /></div>

      {tab === 'profile' && <ProfileTab />}
      {tab === 'assigned' && <AssignedTab />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'notifications' && <NotificationsTab />}
      {tab === 'system' && <SystemTab />}
    </div>
  );
}

function ProfileTab() {
  const [form, setForm] = useState({
    firstName: CURRENT_ADMINISTRATOR.firstName,
    lastName: CURRENT_ADMINISTRATOR.lastName,
    email: CURRENT_ADMINISTRATOR.email,
    phone: CURRENT_ADMINISTRATOR.phone,
    title: CURRENT_ADMINISTRATOR.title,
  });
  const [saved, setSaved] = useState(false);

  function update(k: keyof typeof form, v: string) { setForm(f => ({ ...f, [k]: v })); setSaved(false); }

  return (
    <SectionCard title="Update your profile" subtitle="View and edit your administrator profile information.">
      <div className="flex items-center gap-4 pb-5 border-b border-default">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center font-display font-bold text-white text-xl">{CURRENT_ADMINISTRATOR.initials}</div>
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
        <button onClick={() => setSaved(true)} className="btn-primary !py-2.5 text-sm">{saved ? <><Check size={15} /> Saved</> : 'Update profile'}</button>
        <Pill cls="bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25"><Shield size={11} /> 2FA on</Pill>
        <span className="text-xs text-muted">Administrator · {CURRENT_ADMINISTRATOR.roleId}</span>
      </div>
    </SectionCard>
  );
}

function AssignedTab() {
  const { puResults } = useSuperAdmin();
  const statusByCode = new Map(puResults.filter(p => ASSIGNED_PU_CODES.has(p.puCode)).map(p => [p.puCode, p] as const));
  const states = new Set(ASSIGNED_PUS.map(p => p.state)).size;

  return (
    <SectionCard
      title="Assigned Polling Units"
      subtitle={`${ASSIGNED_PUS.length} polling units across ${states} states are assigned to you for result & report review.`}
      noPad
      actions={
        <span className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-accent min-h-[40px]">
          <MapPin size={13} /> {CURRENT_ADMINISTRATOR.region}
        </span>
      }>
      <div className="overflow-x-auto">
        <Table head={<><Th>PU Code</Th><Th>Polling Unit</Th><Th>Location</Th><Th>Election</Th><Th>Assigned</Th><Th>Review Status</Th></>}>
          {ASSIGNED_PUS.map(p => {
            const live = statusByCode.get(p.puCode);
            const status = live?.discrepancy ? 'Discrepancy' : live && puStatus(live) === 'pending' ? 'Pending' : 'Verified';
            const cls = status === 'Discrepancy'
              ? 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25'
              : status === 'Pending'
                ? 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25'
                : 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25';
            return (
              <tr key={p.puCode}>
                <Td className="font-data font-bold">{p.puCode}</Td>
                <Td>{p.puName}</Td>
                <Td className="text-muted">{p.state} › {p.lga} › {p.ward}</Td>
                <Td className="text-muted">{p.election}</Td>
                <Td className="text-muted">{p.assignedOn}</Td>
                <Td><Pill cls={cls}>{status}</Pill></Td>
              </tr>
            );
          })}
        </Table>
      </div>
    </SectionCard>
  );
}
