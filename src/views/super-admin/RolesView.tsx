'use client';

import { useState } from 'react';
import {
  ShieldCheck, RotateCcw, Banknote, ShieldAlert, KeyRound, ArrowRight, Lock, Info,
} from 'lucide-react';
import { PageHeader, SectionCard, Pill, Modal, FilterChips, DemoNote } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import {
  ROLES, DOMAINS, ACCESS_META, ACCESS_ORDER, PRIORITY_META, PERMISSION_MATRIX,
  TWO_KEY_CONTROLS, SEPARATION_OF_DUTIES, TWO_KEY_NOTE, actionsForDomain,
  type AccessLevel,
} from '@/data/superAdminRbac';

const TABS = [
  { key: 'matrix', label: 'Permission Matrix' },
  { key: 'roles', label: 'Roles' },
  { key: 'twokey', label: 'Two-Key Controls' },
  { key: 'sod', label: 'Separation of Duties' },
];

export default function RolesView() {
  const [tab, setTab] = useState('matrix');
  const { access, setAccess, resetOverrides, log, overrides } = useSuperAdmin();
  const [edit, setEdit] = useState<{ roleId: string; domainKey: string } | null>(null);

  const overrideCount = Object.values(overrides).reduce((n, d) => n + Object.keys(d).length, 0);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1400px] mx-auto pb-safe">
      <PageHeader
        icon={ShieldCheck}
        title="Role & Permission Management"
        subtitle="16 roles · 13 domains · the centrepiece of platform governance"
        actions={overrideCount > 0 ? (
          <button onClick={() => { resetOverrides(); log('permission:reset', `${overrideCount} override(s) cleared`); }}
            className="btn-secondary !py-2 !px-3 text-sm min-h-[40px]">
            <RotateCcw size={14} /> Reset {overrideCount} change{overrideCount > 1 ? 's' : ''}
          </button>
        ) : undefined}
      />

      <DemoNote>
        Editing the matrix updates this front-end model and writes to the audit log. In production these checks are enforced server-side in middleware on every request — never by hiding buttons.
      </DemoNote>

      <div className="mb-4 sm:mb-5 overflow-x-auto scrollbar-hide pb-1"><FilterChips options={TABS} value={tab} onChange={setTab} /></div>

      {tab === 'matrix' && (
        <SectionCard noPad>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-card px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-muted border-b border-default min-w-[180px]">Role ▸ Domain</th>
                  {DOMAINS.map(d => (
                    <th key={d.key} className="px-2 py-3 border-b border-default border-l border-dim min-w-[92px]">
                      <span className="block text-[10px] font-bold text-secondary leading-tight">{d.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROLES.map(role => (
                  <tr key={role.id} className="hover:bg-dim/40">
                    <td className="sticky left-0 z-10 bg-card px-4 py-2.5 border-b border-dim">
                      <p className="text-sm font-semibold text-primary leading-tight">{role.name}</p>
                      <p className="text-[10px] font-data text-muted">{role.id}</p>
                    </td>
                    {DOMAINS.map(d => {
                      const lvl = access(role.id, d.key);
                      const m = ACCESS_META[lvl];
                      const changed = overrides[role.id]?.[d.key] !== undefined;
                      return (
                        <td key={d.key} className="px-2 py-2.5 border-b border-dim border-l border-dim text-center">
                          <button onClick={() => setEdit({ roleId: role.id, domainKey: d.key })}
                            className={`w-full inline-flex items-center justify-center gap-1 text-[10px] font-bold px-1.5 py-1 rounded-md transition-all hover:scale-105 ${m.cls} ${changed ? 'ring-2 ring-accent ring-offset-1 ring-offset-[var(--bg-card)]' : ''}`}
                            title={`${role.name} · ${d.name}: ${m.label}`}>
                            {lvl === 'none' ? '—' : m.label}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-t border-default">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted">Legend</span>
            {ACCESS_ORDER.map(l => (
              <span key={l} className="inline-flex items-center gap-1.5 text-xs text-secondary">
                <span className="w-3 h-3 rounded" style={{ background: ACCESS_META[l].dot }} />
                {ACCESS_META[l].label}
              </span>
            ))}
          </div>
        </SectionCard>
      )}

      {tab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ROLES.map(role => (
            <div key={role.id} className="card p-5">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-base font-bold text-primary leading-tight">{role.name}</h3>
                  </div>
                  <p className="text-[11px] font-data text-muted mt-0.5">{role.id} · {role.type} · {role.scope}</p>
                </div>
                <Pill cls={PRIORITY_META[role.priority].cls}>{role.priority}</Pill>
              </div>
              <p className="text-sm text-secondary leading-snug">{role.description}</p>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                {role.touchesMoney && <Pill cls="bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25"><Banknote size={11} /> Touches money</Pill>}
                {role.touchesSanctions && <Pill cls="bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25"><ShieldAlert size={11} /> Touches sanctions</Pill>}
                <span className="text-[11px] text-muted ml-auto">
                  {DOMAINS.filter(d => PERMISSION_MATRIX[role.id][d.key] !== 'none').length} / {DOMAINS.length} domains
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'twokey' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2.5 rounded-xl px-4 py-3 border border-violet-500/25 bg-violet-500/8">
            <Info size={16} className="text-violet-500 shrink-0 mt-0.5" />
            <p className="text-xs text-secondary leading-snug">{TWO_KEY_NOTE}</p>
          </div>
          {TWO_KEY_CONTROLS.map(c => (
            <div key={c.control} className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center"><KeyRound size={17} className="text-violet-500" /></div>
                <h3 className="font-display text-base font-bold text-primary">{c.control}</h3>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-3">
                <div className="flex-1 rounded-xl border border-default p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">Key 1 · Maker</p>
                  <p className="text-sm font-semibold text-primary">{c.maker}</p>
                </div>
                <ArrowRight size={16} className="text-muted mx-auto rotate-90 sm:rotate-0" />
                <div className="flex-1 rounded-xl border border-default p-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-1">Key 2 · Checker</p>
                  <p className="text-sm font-semibold text-primary">{c.checker}</p>
                </div>
              </div>
              <p className="text-xs font-data text-accent bg-accent/8 rounded-lg px-3 py-2 mb-2">{c.sequence}</p>
              <p className="text-xs text-muted leading-snug">{c.why}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'sod' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SEPARATION_OF_DUTIES.map((s, i) => (
            <div key={i} className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center"><Lock size={16} className="text-red-500" /></div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted">Must never be the same person</p>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <span className="flex-1 text-sm font-semibold text-primary rounded-lg bg-dim px-3 py-2 leading-snug">{s.role}</span>
                <span className="text-red-500 font-bold text-lg">✗</span>
                <span className="flex-1 text-sm font-semibold text-primary rounded-lg bg-red-500/8 px-3 py-2 leading-snug">{s.mustNot}</span>
              </div>
              <p className="text-xs text-muted leading-snug">{s.why}</p>
            </div>
          ))}
        </div>
      )}

      {/* Cell editor */}
      {edit && (() => {
        const role = ROLES.find(r => r.id === edit.roleId)!;
        const domain = DOMAINS.find(d => d.key === edit.domainKey)!;
        const current = access(edit.roleId, edit.domainKey);
        const actions = actionsForDomain(edit.domainKey);
        return (
          <Modal open onClose={() => setEdit(null)} title="Edit permission"
            footer={<button onClick={() => setEdit(null)} className="btn-secondary !py-2 text-sm">Done</button>}>
            <p className="text-sm text-primary font-semibold">{role.name}</p>
            <p className="text-xs text-muted mb-4">{role.id} · {domain.name}</p>

            <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Access level</p>
            <div className="grid grid-cols-1 gap-2 mb-5">
              {ACCESS_ORDER.map(l => (
                <button key={l}
                  onClick={() => { setAccess(edit.roleId, edit.domainKey, l as AccessLevel); log('permission:grant', `${role.id} → ${domain.name}: ${ACCESS_META[l].label}`, l === 'two-key' || role.id === 'SA-00'); }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm transition-all ${current === l ? 'border-accent bg-accent/8' : 'border-default hover:bg-dim'}`}>
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded" style={{ background: ACCESS_META[l].dot }} />
                    <span className="font-semibold text-primary">{ACCESS_META[l].label}</span>
                  </span>
                  {current === l && <span className="text-xs font-bold text-accent">Current</span>}
                </button>
              ))}
            </div>

            <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2">Actions in this domain</p>
            <div className="space-y-1.5">
              {actions.map(a => (
                <div key={a.resource} className="flex items-center justify-between text-xs rounded-lg bg-dim px-3 py-2">
                  <span className="font-data text-secondary">{a.resource}</span>
                  {a.twoKey && <Pill cls="bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25">two-key</Pill>}
                </div>
              ))}
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
