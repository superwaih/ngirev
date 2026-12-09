'use client';

import { useState } from 'react';
import { Flag, Radio } from 'lucide-react';
import { SectionCard, DemoNote } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { Field, fieldCls, SettingRow, Toggle } from './parts';

const FLAGS = [
  { key: 'live_collation', label: 'Live collation feed', desc: 'Stream verified PU results to the public map in real time.', on: true },
  { key: 'reporter_payouts', label: 'Reporter payouts', desc: 'Allow eyewitnesses to redeem points for cash.', on: true },
  { key: 'store_enabled', label: 'Merchandise store', desc: 'Show the civic merchandise store to users.', on: true },
  { key: 'donations_enabled', label: 'Donations', desc: 'Accept public donations to fund monitoring.', on: true },
  { key: 'public_signups', label: 'Public sign-ups', desc: 'Allow new eyewitness registrations without invite.', on: false },
  { key: 'maintenance_mode', label: 'Maintenance mode', desc: 'Take public-facing pages offline for updates.', on: false },
];

export default function PlatformTab() {
  const { log } = useSuperAdmin();
  const [flags, setFlags] = useState(FLAGS);
  const [autoPublish, setAutoPublish] = useState(false);
  const [collationLock, setCollationLock] = useState(false);
  const [confidence, setConfidence] = useState('3');
  const [refresh, setRefresh] = useState('30');

  function toggleFlag(key: string) {
    const f = flags.find(x => x.key === key);
    setFlags(prev => prev.map(x => x.key === key ? { ...x, on: !x.on } : x));
    log('feature_flag:set', `${key} → ${f && !f.on ? 'on' : 'off'}`, true);
  }

  return (
    <>
      <SectionCard title="Feature flags" subtitle="Platform-wide toggles (System Administrator)" className="mb-5">
        <DemoNote>Flag changes are a privileged action and are written to the audit log. In production they are gated to the System Administrator role.</DemoNote>
        <div className="space-y-2.5">
          {flags.map(f => (
            <SettingRow key={f.key} icon={Flag} title={f.label} desc={f.desc}>
              <Toggle on={f.on} label={f.label} onChange={() => toggleFlag(f.key)} />
            </SettingRow>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Elections & collation" subtitle="Controls for result entry, verification and the public map.">
        <div className="space-y-2.5">
          <SettingRow icon={Radio} title="Auto-publish verified results" desc="Publish polling-unit results to the public map once they meet the confidence threshold.">
            <Toggle on={autoPublish} label="Auto-publish verified results" onChange={() => { log('election_config:auto_publish', autoPublish ? 'off' : 'on', true); setAutoPublish(v => !v); }} />
          </SettingRow>
          <SettingRow icon={Radio} title="Collation lock" desc="Freeze all result entry and editing during final collation.">
            <Toggle on={collationLock} label="Collation lock" onChange={() => { log('election_config:collation_lock', collationLock ? 'off' : 'on', true); setCollationLock(v => !v); }} />
          </SettingRow>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <Field label="Result confidence threshold">
            <select className={fieldCls} value={confidence} onChange={e => { setConfidence(e.target.value); log('election_config:confidence', e.target.value, true); }}>
              <option value="2">2 confirmations</option>
              <option value="3">3 confirmations</option>
              <option value="4">4 confirmations</option>
            </select>
          </Field>
          <Field label="Public map refresh interval">
            <select className={fieldCls} value={refresh} onChange={e => { setRefresh(e.target.value); log('election_config:refresh', `${e.target.value}s`); }}>
              <option value="15">Every 15 seconds</option>
              <option value="30">Every 30 seconds</option>
              <option value="60">Every 60 seconds</option>
            </select>
          </Field>
        </div>
      </SectionCard>
    </>
  );
}
