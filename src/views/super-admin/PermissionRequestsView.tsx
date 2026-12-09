'use client';

import { useState } from 'react';
import { KeyRound, Check, X, Clock, ShieldCheck } from 'lucide-react';
import { PageHeader, SectionCard, Pill, FilterChips, EmptyState, Avatar, DemoNote } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { roleById } from '@/data/superAdminRbac';

const FILTERS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'denied', label: 'Denied' },
  { key: 'all', label: 'All' },
];

const STATUS_META: Record<string, string> = {
  pending: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25',
  approved: 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25',
  denied: 'bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25',
};

export default function PermissionRequestsView() {
  const { requests, resolveRequest, log } = useSuperAdmin();
  const [filter, setFilter] = useState('pending');

  const shown = requests.filter(r => filter === 'all' || r.status === filter);
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  function decide(id: string, decision: 'approved' | 'denied', requester: string, requested: string) {
    resolveRequest(id, decision);
    log(decision === 'approved' ? 'permission_request:approve' : 'permission_request:deny', `${requester} · ${requested}`, decision === 'approved');
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1100px] mx-auto pb-safe">
      <PageHeader icon={KeyRound} title="Permission Requests"
        subtitle={`${pendingCount} request${pendingCount !== 1 ? 's' : ''} awaiting your decision`} />

      <DemoNote>Access elevation requests follow least-privilege: an admin justifies why they need more access, and an apex role grants it for the minimum scope. Every decision is logged.</DemoNote>

      <div className="mb-4 sm:mb-5 overflow-x-auto scrollbar-hide pb-1"><FilterChips options={FILTERS} value={filter} onChange={setFilter} /></div>

      {shown.length === 0 ? (
        <SectionCard><EmptyState icon={ShieldCheck} title="Nothing here" sub="No requests match this filter." /></SectionCard>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map(r => {
            const role = roleById(r.roleId);
            return (
              <div key={r.id} className="card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={r.requester} size={42} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-primary leading-tight">{r.requester}</p>
                        <p className="text-[11px] font-data text-muted">{role?.name ?? r.roleId} · {r.when}</p>
                      </div>
                      <Pill cls={STATUS_META[r.status]}>{r.status}</Pill>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-muted">Requesting</span>
                      <span className="font-data text-accent bg-accent/8 rounded px-2 py-0.5">{r.requested}</span>
                      <span className="text-muted">on</span>
                      <span className="font-semibold text-primary">{r.domain}</span>
                    </div>
                    <p className="text-sm text-secondary mt-2 leading-snug bg-dim rounded-lg px-3 py-2">“{r.reason}”</p>

                    {r.status === 'pending' && (
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <button onClick={() => decide(r.id, 'approved', r.requester, r.requested)}
                          className="btn-primary !py-2 !px-3 text-sm min-h-[40px] flex-1 sm:flex-none justify-center"><Check size={14} /> Approve</button>
                        <button onClick={() => decide(r.id, 'denied', r.requester, r.requested)}
                          className="btn-secondary !py-2 !px-3 text-sm text-red-500 min-h-[40px] flex-1 sm:flex-none justify-center"><X size={14} /> Deny</button>
                        <span className="flex items-center gap-1 text-[11px] text-muted w-full sm:w-auto sm:ml-auto justify-center"><Clock size={12} /> Awaiting decision</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
