'use client';

import { useState } from 'react';
import { Settings } from 'lucide-react';
import { PageHeader, FilterChips } from '@/components/super-admin/ui';
import ProfileTab from '@/components/super-admin/settings/ProfileTab';
import SecurityTab from '@/components/super-admin/settings/SecurityTab';
import NotificationsTab from '@/components/super-admin/settings/NotificationsTab';
import PlatformTab from '@/components/super-admin/settings/PlatformTab';
import OperationsTab from '@/components/super-admin/settings/OperationsTab';
import SystemTab from '@/components/super-admin/settings/SystemTab';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'security', label: 'Security' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'platform', label: 'Platform' },
  { key: 'operations', label: 'Operations' },
  { key: 'system', label: 'System' },
];

export default function SettingsView() {
  const [tab, setTab] = useState('profile');

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[900px] mx-auto pb-safe">
      <PageHeader icon={Settings} title="Settings" subtitle="Account, security, platform configuration & operations" />
      <div className="mb-4 sm:mb-5 overflow-x-auto scrollbar-hide pb-1"><FilterChips options={TABS} value={tab} onChange={setTab} /></div>

      {tab === 'profile' && <ProfileTab />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'notifications' && <NotificationsTab />}
      {tab === 'platform' && <PlatformTab />}
      {tab === 'operations' && <OperationsTab />}
      {tab === 'system' && <SystemTab />}
    </div>
  );
}
