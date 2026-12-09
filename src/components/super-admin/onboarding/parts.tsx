'use client';

import type { ReactNode } from 'react';
import { Pill, Table, Th, Td, Avatar } from '@/components/super-admin/ui';
import { electionName, TRAINING_STATUS_META, type Trainee, type TrainingStatus } from '@/data/superAdminMock';

export interface TraineeFilterState {
  state: string;
  status: string;
  election: string;
  q: string;
}

export const EMPTY_FILTERS: TraineeFilterState = { state: 'all', status: 'all', election: 'all', q: '' };

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2 min-w-[110px]">
      <div className="flex-1 h-1.5 rounded-full bg-dim overflow-hidden">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${value}%` }} />
      </div>
      <span className="text-[11px] font-data text-muted w-8 text-right shrink-0">{value}%</span>
    </div>
  );
}

const selectCls = 'input-field !py-2 text-sm';

export function TraineeFilters({
  value, onChange, states, elections, showStatus = false,
}: {
  value: TraineeFilterState;
  onChange: (v: TraineeFilterState) => void;
  states: string[];
  elections: { id: string; name: string }[];
  showStatus?: boolean;
}) {
  const set = (patch: Partial<TraineeFilterState>) => onChange({ ...value, ...patch });
  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 mb-4">
      <input
        value={value.q}
        onChange={e => set({ q: e.target.value })}
        placeholder="Search name, email, LGA…"
        className="input-field !py-2 text-sm sm:max-w-xs" />
      <select className={selectCls} value={value.state} onChange={e => set({ state: e.target.value })}>
        <option value="all">All states</option>
        {states.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
      {showStatus && (
        <select className={selectCls} value={value.status} onChange={e => set({ status: e.target.value })}>
          <option value="all">All statuses</option>
          {(Object.keys(TRAINING_STATUS_META) as TrainingStatus[]).map(s => (
            <option key={s} value={s}>{TRAINING_STATUS_META[s].label}</option>
          ))}
        </select>
      )}
      <select className={selectCls} value={value.election} onChange={e => set({ election: e.target.value })}>
        <option value="all">All elections</option>
        {elections.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
    </div>
  );
}

/** Apply the shared filter set to a list of trainees. */
export function applyTraineeFilters(rows: Trainee[], f: TraineeFilterState): Trainee[] {
  const needle = f.q.trim().toLowerCase();
  return rows.filter(t => {
    if (f.state !== 'all' && t.state !== f.state) return false;
    if (f.status !== 'all' && t.status !== f.status) return false;
    if (f.election !== 'all' && t.electionId !== f.election) return false;
    if (needle && !(
      t.name.toLowerCase().includes(needle) ||
      t.email.toLowerCase().includes(needle) ||
      t.lga.toLowerCase().includes(needle)
    )) return false;
    return true;
  });
}

export function TraineeTable({ rows, actions }: { rows: Trainee[]; actions: (t: Trainee) => ReactNode }) {
  return (
    <Table head={<><Th>Trainee</Th><Th>Location</Th><Th>Assigned election</Th><Th>Session</Th><Th>Progress</Th><Th>Status</Th><Th className="text-right">Action</Th></>}>
      {rows.map(t => (
        <tr key={t.id} className="hover:bg-dim/40">
          <Td>
            <div className="flex items-center gap-2.5">
              <Avatar name={t.name} size={34} />
              <div className="min-w-0">
                <span className="block font-semibold text-primary">{t.name}</span>
                <span className="block text-[11px] text-muted">{t.role}</span>
              </div>
            </div>
          </Td>
          <Td className="text-xs">{t.state}<span className="block text-[10px] text-muted">{t.lga}</span></Td>
          <Td className="text-xs max-w-[180px]"><span className="line-clamp-2">{electionName(t.electionId)}</span></Td>
          <Td className="text-xs whitespace-nowrap">{t.session}</Td>
          <Td><ProgressBar value={t.progress} /></Td>
          <Td><Pill cls={TRAINING_STATUS_META[t.status].cls}>{TRAINING_STATUS_META[t.status].label}</Pill></Td>
          <Td className="text-right whitespace-nowrap">{actions(t)}</Td>
        </tr>
      ))}
    </Table>
  );
}
