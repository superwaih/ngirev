'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { SectionCard, Table, Th, Td } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { Field, fieldCls } from './parts';

const EVENTS = [
  { key: 'kyc', label: 'KYC submissions', desc: 'New identity verifications awaiting review' },
  { key: 'payouts', label: 'Payout requests', desc: 'Reporter cash-out requests' },
  { key: 'flags', label: 'Flagged reports', desc: 'Eyewitness reports flagged for review' },
  { key: 'disputes', label: 'Result disputes', desc: 'Disputed polling-unit results' },
  { key: 'permissions', label: 'Permission requests', desc: 'Role & access escalation requests' },
  { key: 'system', label: 'System alerts', desc: 'Outages, security & platform health' },
];
const CHANNELS = ['inApp', 'email', 'sms'] as const;
type Channel = (typeof CHANNELS)[number];
const CHANNEL_LABEL: Record<Channel, string> = { inApp: 'In-app', email: 'Email', sms: 'SMS' };

type Matrix = Record<string, Record<Channel, boolean>>;
const INITIAL: Matrix = Object.fromEntries(
  EVENTS.map(e => [e.key, { inApp: true, email: e.key !== 'system', sms: e.key === 'payouts' || e.key === 'system' }]),
) as Matrix;

export default function NotificationsTab() {
  const { log } = useSuperAdmin();
  const [matrix, setMatrix] = useState<Matrix>(INITIAL);
  const [digest, setDigest] = useState('realtime');
  const [saved, setSaved] = useState(false);

  function toggle(ev: string, ch: Channel) {
    setMatrix(m => ({ ...m, [ev]: { ...m[ev], [ch]: !m[ev][ch] } }));
    setSaved(false);
  }
  function save() { log('notifications:preferences', `digest=${digest}`); setSaved(true); }

  return (
    <SectionCard title="Notification preferences" subtitle="Choose how you are alerted for each type of platform event.">
      <Table head={<><Th>Event</Th>{CHANNELS.map(c => <Th key={c} className="text-center">{CHANNEL_LABEL[c]}</Th>)}</>}>
        {EVENTS.map(e => (
          <tr key={e.key}>
            <Td>
              <span className="block font-semibold text-primary">{e.label}</span>
              <span className="block text-[11px] text-muted">{e.desc}</span>
            </Td>
            {CHANNELS.map(c => (
              <Td key={c} className="text-center">
                <input type="checkbox" checked={matrix[e.key][c]} onChange={() => toggle(e.key, c)} aria-label={`${e.label} via ${CHANNEL_LABEL[c]}`} className="accent-accent w-4 h-4 align-middle cursor-pointer" />
              </Td>
            ))}
          </tr>
        ))}
      </Table>

      <div className="mt-5 max-w-xs">
        <Field label="Email digest frequency">
          <select className={fieldCls} value={digest} onChange={e => { setDigest(e.target.value); setSaved(false); }}>
            <option value="realtime">Real-time</option>
            <option value="hourly">Hourly summary</option>
            <option value="daily">Daily summary</option>
          </select>
        </Field>
      </div>

      <button onClick={save} className="btn-primary !py-2 text-sm mt-5">{saved ? <><Check size={15} /> Saved</> : 'Save preferences'}</button>
    </SectionCard>
  );
}
