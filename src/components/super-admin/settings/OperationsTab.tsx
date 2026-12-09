'use client';

import { useState } from 'react';
import { BadgeCheck, Wallet, ShoppingBag } from 'lucide-react';
import { SectionCard } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { STORE_COURIERS } from '@/data/superAdminMock';
import { Field, fieldCls, SettingRow, Toggle } from './parts';

export default function OperationsTab() {
  const { log } = useSuperAdmin();
  const [autoKyc, setAutoKyc] = useState(true);
  const [kycTier, setKycTier] = useState('tier1');
  const [twoKeyPayout, setTwoKeyPayout] = useState(true);
  const [minRedemption, setMinRedemption] = useState('5000');
  const [dailyCap, setDailyCap] = useState('2000000');
  const [lowStock, setLowStock] = useState('20');
  const [courier, setCourier] = useState<string>(STORE_COURIERS[0]);
  const [saved, setSaved] = useState(false);

  function dirty() { setSaved(false); }
  function save() {
    log('operations:settings', `min=${minRedemption} cap=${dailyCap} lowStock=${lowStock}`, true);
    setSaved(true);
  }

  return (
    <>
      <SectionCard title="Verification & KYC" subtitle="How identity submissions are reviewed." className="mb-5">
        <div className="space-y-2.5">
          <SettingRow icon={BadgeCheck} title="Auto-approve low-risk submissions" desc="Automatically clear submissions that pass automated document checks.">
            <Toggle on={autoKyc} label="Auto-approve low-risk submissions" onChange={() => { log('kyc_config:auto_approve', autoKyc ? 'off' : 'on', true); setAutoKyc(v => !v); }} />
          </SettingRow>
        </div>
        <div className="max-w-xs mt-4">
          <Field label="Manual review required above">
            <select className={fieldCls} value={kycTier} onChange={e => { setKycTier(e.target.value); log('kyc_config:review_tier', e.target.value, true); }}>
              <option value="tier1">Tier 1 — basic</option>
              <option value="tier2">Tier 2 — verified reporter</option>
              <option value="tier3">Tier 3 — payout eligible</option>
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Payouts" subtitle="Limits and controls for reporter cash-outs." className="mb-5">
        <div className="space-y-2.5 mb-4">
          <SettingRow icon={Wallet} title="Require two-key for payouts" desc="Every payout must be proposed by one admin and approved by another.">
            <Toggle on={twoKeyPayout} label="Require two-key for payouts" onChange={() => { log('payout_config:two_key', twoKeyPayout ? 'off' : 'on', true); setTwoKeyPayout(v => !v); }} />
          </SettingRow>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Minimum redemption (₦)"><input type="number" className={fieldCls} value={minRedemption} onChange={e => { setMinRedemption(e.target.value); dirty(); }} /></Field>
          <Field label="Daily payout cap (₦)"><input type="number" className={fieldCls} value={dailyCap} onChange={e => { setDailyCap(e.target.value); dirty(); }} /></Field>
        </div>
      </SectionCard>

      <SectionCard title="Store" subtitle="Defaults for the merchandise store.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Low-stock alert threshold (units)"><input type="number" className={fieldCls} value={lowStock} onChange={e => { setLowStock(e.target.value); dirty(); }} /></Field>
          <Field label="Default courier">
            <select className={fieldCls} value={courier} onChange={e => { setCourier(e.target.value); dirty(); }}>
              {STORE_COURIERS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
        <button onClick={save} className="btn-primary !py-2 text-sm mt-5"><ShoppingBag size={15} /> {saved ? 'Saved' : 'Save operations settings'}</button>
      </SectionCard>
    </>
  );
}
