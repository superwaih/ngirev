'use client';

import { Moon, Sun, Globe, FileClock, Download, Database } from 'lucide-react';
import { SectionCard, DemoNote } from '@/components/super-admin/ui';
import { useTheme } from '@/context/ThemeContext';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { rowsToCsv, downloadCsv } from '@/components/super-admin/analytics';
import { useState } from 'react';
import { Field, fieldCls } from './parts';

export default function SystemTab() {
  const { isDark, toggleTheme } = useTheme();
  const { audit, log, resetAllState } = useSuperAdmin();
  const [tz, setTz] = useState('Africa/Lagos');
  const [lang, setLang] = useState('en-NG');
  const [dateFmt, setDateFmt] = useState('dd/mm/yyyy');
  const [retention, setRetention] = useState('365');

  function exportAudit() {
    const csv = rowsToCsv(audit.map(a => ({ id: a.id, actor: a.actor, action: a.action, target: a.target, flagged: a.flagged, time: a.time })));
    downloadCsv('audit-log.csv', csv);
    log('audit:export', `${audit.length} entries`);
  }

  function clearLocal() {
    resetAllState();
    if (typeof window !== 'undefined') window.location.reload();
  }

  return (
    <>
      <SectionCard title="Appearance" className="mb-5">
        <button onClick={toggleTheme} className="flex items-center justify-between w-full p-3 rounded-xl border border-default hover:bg-dim transition-colors">
          <span className="flex items-center gap-3 text-sm font-semibold text-primary">{isDark ? <Moon size={17} className="text-accent" /> : <Sun size={17} className="text-accent" />}Theme</span>
          <span className="text-xs font-semibold text-muted">{isDark ? 'Dark' : 'Light'} · tap to switch</span>
        </button>
      </SectionCard>

      <SectionCard title="Localization" subtitle="Regional formatting for the admin portal." className="mb-5">
        <div className="grid sm:grid-cols-3 gap-4">
          <Field label="Timezone">
            <select className={fieldCls} value={tz} onChange={e => { setTz(e.target.value); log('system:timezone', e.target.value); }}>
              <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
              <option value="UTC">UTC</option>
              <option value="Africa/Abidjan">Africa/Abidjan (GMT)</option>
            </select>
          </Field>
          <Field label="Language">
            <select className={fieldCls} value={lang} onChange={e => { setLang(e.target.value); log('system:language', e.target.value); }}>
              <option value="en-NG">English (Nigeria)</option>
              <option value="ha">Hausa</option>
              <option value="yo">Yoruba</option>
              <option value="ig">Igbo</option>
            </select>
          </Field>
          <Field label="Date format">
            <select className={fieldCls} value={dateFmt} onChange={e => { setDateFmt(e.target.value); log('system:date_format', e.target.value); }}>
              <option value="dd/mm/yyyy">DD/MM/YYYY</option>
              <option value="mm/dd/yyyy">MM/DD/YYYY</option>
              <option value="yyyy-mm-dd">YYYY-MM-DD</option>
            </select>
          </Field>
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-muted mt-3"><Globe size={12} /> Applies to timestamps shown across the admin portal.</p>
      </SectionCard>

      <SectionCard title="Data & audit" subtitle="Retention and export of the platform audit trail." className="mb-5">
        <div className="grid sm:grid-cols-2 gap-4 items-end">
          <Field label="Audit log retention">
            <select className={fieldCls} value={retention} onChange={e => { setRetention(e.target.value); log('system:audit_retention', `${e.target.value} days`, true); }}>
              <option value="90">90 days</option>
              <option value="180">180 days</option>
              <option value="365">1 year</option>
              <option value="1825">5 years</option>
            </select>
          </Field>
          <button onClick={exportAudit} className="btn-secondary !py-2 text-sm justify-center"><Download size={15} /> Export audit log ({audit.length})</button>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted mt-3">
          <FileClock size={12} /><span>Most recent: {audit[0]?.action ?? '—'} · {audit[0]?.time ?? '—'}</span>
        </div>
      </SectionCard>

      <SectionCard title="Danger zone">
        <DemoNote>Resetting clears feature-flag overrides, two-key decisions, store data and audit entries stored in your browser. This cannot be undone.</DemoNote>
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-red-500/25 bg-red-500/5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary flex items-center gap-2"><Database size={14} className="text-red-500" />Reset simulated state</p>
            <p className="text-xs text-muted mt-0.5 leading-snug">Restore the demo to its original seeded data.</p>
          </div>
          <button onClick={clearLocal} className="btn-secondary !py-2 !px-3 text-xs text-red-500 shrink-0">Reset</button>
        </div>
      </SectionCard>
    </>
  );
}
