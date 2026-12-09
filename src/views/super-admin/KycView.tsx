'use client';

import { useState, useMemo } from 'react';
import { BadgeCheck, Check, X, ShieldAlert, FileText, MapPin, Eye, MoreVertical, Vote, CreditCard, Users, Image as ImageIcon, Info, ShieldCheck, ChevronDown, Building2, Landmark } from 'lucide-react';
import { PageHeader, SectionCard, Pill, StatGrid, Table, Th, Td, SearchInput, Avatar, Modal, EmptyState, type Stat } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { KYC_QUEUE, PLATFORM_USERS, USER_STATUS_META, PVC_DOC_LABEL, type KycItem, type PlatformUser } from '@/data/superAdminMock';

const ROLE_META: Record<KycItem['role'], string> = {
  Eyewitness: 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25',
  Volunteer: 'bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25',
};

const baseStatus = (userId: string): PlatformUser['status'] =>
  PLATFORM_USERS.find(u => u.id === userId)?.status ?? 'active';

export default function KycView() {
  const { log, userStatus, setUserStatus } = useSuperAdmin();
  const [q, setQ] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [lgaFilter, setLgaFilter] = useState('all');
  const [wardFilter, setWardFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [menu, setMenu] = useState<string | null>(null);
  const [detail, setDetail] = useState<KycItem | null>(null);
  const [reviewed, setReviewed] = useState<Record<string, 'approved' | 'rejected'>>({});

  const effStatus = (item: KycItem): PlatformUser['status'] => userStatus[item.userId] ?? baseStatus(item.userId);

  const states = useMemo(() => Array.from(new Set(KYC_QUEUE.map(i => i.state))).sort(), []);
  const lgas = useMemo(() => Array.from(new Set(KYC_QUEUE.filter(i => stateFilter === 'all' || i.state === stateFilter).map(i => i.lga))).sort(), [stateFilter]);
  const wards = useMemo(() => Array.from(new Set(KYC_QUEUE.filter(i => (stateFilter === 'all' || i.state === stateFilter) && (lgaFilter === 'all' || i.lga === lgaFilter)).map(i => i.ward))).sort(), [stateFilter, lgaFilter]);

  const shown = KYC_QUEUE.filter(i =>
    (stateFilter === 'all' || i.state === stateFilter) &&
    (lgaFilter === 'all' || i.lga === lgaFilter) &&
    (wardFilter === 'all' || i.ward === wardFilter) &&
    (statusFilter === 'all' || effStatus(i) === statusFilter) &&
    (q === '' || i.applicant.toLowerCase().includes(q.toLowerCase())
      || i.state.toLowerCase().includes(q.toLowerCase())
      || i.pollingUnit.toLowerCase().includes(q.toLowerCase())
      || i.id.toLowerCase().includes(q.toLowerCase())
      || i.userId.toLowerCase().includes(q.toLowerCase()))
  );

  const anyFilterActive = stateFilter !== 'all' || lgaFilter !== 'all' || wardFilter !== 'all' || statusFilter !== 'all' || q !== '';
  function clearFilters() { setStateFilter('all'); setLgaFilter('all'); setWardFilter('all'); setStatusFilter('all'); setQ(''); }

  function decide(item: KycItem, decision: 'approved' | 'rejected') {
    setUserStatus(item.userId, decision === 'rejected' ? 'suspended' : 'active');
    setReviewed(prev => ({ ...prev, [item.id]: decision }));
    log(decision === 'approved' ? 'kyc_doc:approve' : 'kyc_doc:reject', `${item.id} · ${item.applicant}`, decision === 'rejected');
    setMenu(null);
  }

  const stats: Stat[] = [
    { icon: FileText, label: 'PVC Submissions', value: KYC_QUEUE.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: Eye, label: 'Eyewitnesses', value: KYC_QUEUE.filter(i => i.role === 'Eyewitness').length, color: 'text-accent', bg: 'bg-accent/10' },
    { icon: Users, label: 'Volunteers', value: KYC_QUEUE.filter(i => i.role === 'Volunteer').length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
    { icon: ShieldAlert, label: 'Suspended', value: KYC_QUEUE.filter(i => effStatus(i) === 'suspended').length, color: 'text-orange-500', bg: 'bg-orange-500/10' },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1200px] mx-auto pb-safe">
      <PageHeader icon={BadgeCheck} title="KYC / Verification" subtitle="Voter's Card (PVC) verification for eyewitnesses & volunteers" />
      <StatGrid stats={stats} />

      <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 border border-default bg-card shadow-card mb-4">
        <Info size={16} className="text-accent shrink-0 mt-0.5" />
        <p className="text-xs text-secondary leading-snug">
          Accounts are <strong className="text-primary">Active</strong> by default once they sign up. Review the submitted PVC and
          <strong className="text-primary"> Approve</strong> to keep access, or <strong className="text-primary">Reject</strong> to
          suspend the account until a valid document is provided. Suspensions are reflected on the User Management page.
        </p>
      </div>

      <div className="rounded-2xl border border-default bg-card overflow-hidden mb-5">
        <div className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-0">
            <SearchInput value={q} onChange={setQ} placeholder="Search by applicant, polling unit or ID…" />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 -mb-1 lg:pb-0 lg:mb-0 lg:shrink-0">
            <Field icon={MapPin} label="State">
              <select value={stateFilter} onChange={e => { setStateFilter(e.target.value); setLgaFilter('all'); setWardFilter('all'); }}
                className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                <option value="all">All states</option>
                {states.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field icon={Building2} label="LGA">
              <select value={lgaFilter} onChange={e => { setLgaFilter(e.target.value); setWardFilter('all'); }}
                className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                <option value="all">All LGAs</option>
                {lgas.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <Field icon={Landmark} label="Ward">
              <select value={wardFilter} onChange={e => setWardFilter(e.target.value)}
                className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                <option value="all">All wards</option>
                {wards.map(w => <option key={w} value={w}>{w}</option>)}
              </select>
            </Field>
            <Field icon={ShieldCheck} label="Status">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5 min-h-[40px] pl-2">
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="banned">Banned</option>
              </select>
            </Field>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-default bg-dim/40">
          <span className="text-xs text-muted">Showing <strong className="text-primary font-semibold">{shown.length}</strong> of {KYC_QUEUE.length} submissions</span>
          {anyFilterActive && (
            <button onClick={clearFilters} className="flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline min-h-[30px]">
              <X size={13} /> Clear filters
            </button>
          )}
        </div>
      </div>

      <SectionCard noPad>
        {shown.length === 0 ? <EmptyState icon={BadgeCheck} title="Queue clear" sub="No documents match this filter." /> : (
          <>
            <div className="hidden lg:block">
              <Table head={<><Th>Applicant</Th><Th>Role</Th><Th>Document</Th><Th>Assigned polling unit</Th><Th>Status</Th><Th className="text-right">Action</Th></>}>
                {shown.map(i => {
                  const status = effStatus(i);
                  const rv = reviewed[i.id];
                  return (
                    <tr key={i.id} className="hover:bg-dim/40">
                      <Td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={i.applicant} size={34} />
                          <div>
                            <p className="font-semibold text-primary">{i.applicant}</p>
                            <p className="text-[11px] text-muted flex items-center gap-1"><MapPin size={10} />{i.state} · {i.submitted}</p>
                          </div>
                        </div>
                      </Td>
                      <Td><Pill cls={ROLE_META[i.role]}>{i.role}</Pill></Td>
                      <Td>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary"><CreditCard size={13} className="text-muted" />{PVC_DOC_LABEL}</span>
                        {rv && <span className={`block text-[10px] font-semibold mt-0.5 ${rv === 'approved' ? 'text-green-600 dark:text-green-400' : 'text-red-500'}`}>{rv === 'approved' ? 'Document approved' : 'Document rejected'}</span>}
                      </Td>
                      <Td>
                        <span className="text-xs text-secondary">{i.pollingUnit}</span>
                        <span className="block text-[10px] text-muted">{i.lga} · {i.ward}</span>
                      </Td>
                      <Td><Pill cls={USER_STATUS_META[status].cls}>{USER_STATUS_META[status].label}</Pill></Td>
                      <Td className="text-right">
                        <div className="relative inline-block">
                          <button onClick={() => setMenu(menu === i.id ? null : i.id)} className="nav-icon-btn"><MoreVertical size={16} /></button>
                          {menu === i.id && (
                            <>
                              <div className="fixed inset-0 z-30" onClick={() => setMenu(null)} />
                              <div className="absolute right-0 mt-1 w-44 rounded-xl border border-default shadow-card z-40 py-1 text-left" style={{ background: 'var(--bg-card)' }}>
                                <MenuBtn icon={Eye} label="View details" onClick={() => { setMenu(null); setDetail(i); }} />
                                <MenuBtn icon={Check} label="Approve" onClick={() => decide(i, 'approved')} />
                                <MenuBtn icon={X} label="Reject" danger onClick={() => decide(i, 'rejected')} />
                              </div>
                            </>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            </div>
            <div className="lg:hidden divide-y divide-dim">
              {shown.map(i => {
                const status = effStatus(i);
                const rv = reviewed[i.id];
                return (
                  <div key={i.id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar name={i.applicant} size={40} />
                        <div>
                          <p className="font-semibold text-primary">{i.applicant}</p>
                          <p className="text-[11px] text-muted flex items-center gap-1"><MapPin size={10} />{i.state} · {i.submitted}</p>
                        </div>
                      </div>
                      <div className="relative inline-block">
                        <button onClick={() => setMenu(menu === i.id ? null : i.id)} className="nav-icon-btn"><MoreVertical size={18} /></button>
                        {menu === i.id && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setMenu(null)} />
                            <div className="absolute right-0 mt-1 w-44 rounded-xl border border-default shadow-card z-40 py-1 text-left" style={{ background: 'var(--bg-card)' }}>
                              <MenuBtn icon={Eye} label="View details" onClick={() => { setMenu(null); setDetail(i); }} />
                              <MenuBtn icon={Check} label="Approve" onClick={() => decide(i, 'approved')} />
                              <MenuBtn icon={X} label="Reject" danger onClick={() => decide(i, 'rejected')} />
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs bg-dim/30 rounded-xl p-3">
                      <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Role</span><Pill cls={ROLE_META[i.role]}>{i.role}</Pill></div>
                      <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Status</span><Pill cls={USER_STATUS_META[status].cls}>{USER_STATUS_META[status].label}</Pill></div>
                      <div className="col-span-2"><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Polling Unit</span><span className="font-medium text-secondary">{i.pollingUnit} ({i.lga} · {i.ward})</span></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </SectionCard>

      {detail && (
        <Modal open onClose={() => setDetail(null)} title="Document details" wide
          footer={<>
            <button onClick={() => setDetail(null)} className="btn-secondary !py-2 text-sm">Close</button>
            <button onClick={() => { decide(detail, 'rejected'); setDetail(null); }} className="btn-secondary !py-2 text-sm text-red-500"><X size={15} /> Reject</button>
            <button onClick={() => { decide(detail, 'approved'); setDetail(null); }} className="btn-primary !py-2 text-sm"><Check size={15} /> Approve</button>
          </>}>
          <div className="flex items-center gap-3.5 mb-5">
            <Avatar name={detail.applicant} size={52} />
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-primary leading-tight">{detail.applicant}</p>
              <p className="text-[11px] font-data text-muted">{detail.userId} · {detail.id}</p>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <Pill cls={ROLE_META[detail.role]}>{detail.role}</Pill>
                <Pill cls={USER_STATUS_META[effStatus(detail)].cls}>{USER_STATUS_META[effStatus(detail)].label}</Pill>
              </div>
            </div>
          </div>

          <SectionLabel icon={Vote} text="Coverage — assigned polling unit" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DetailRow icon={MapPin} label="State" value={detail.state} />
            <DetailRow icon={MapPin} label="LGA" value={detail.lga} />
            <DetailRow icon={MapPin} label="Registration area / ward" value={detail.ward} />
            <DetailRow icon={Vote} label="Polling unit" value={detail.pollingUnit} />
          </div>

          <SectionLabel icon={CreditCard} text="Permanent Voter's Card (PVC) submitted" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PvcCard side="FRONT" item={detail} />
            <PvcCard side="BACK" item={detail} />
          </div>
          <p className="mt-2 text-[11px] text-muted leading-snug">
            Uploaded during onboarding and required before dashboard access. Approving keeps the account active; rejecting suspends it
            until a valid PVC is provided. Documents shown are simulated for this demo.
          </p>
        </Modal>
      )}
    </div>
  );
}

function MenuBtn({ icon: Icon, label, onClick, danger }: { icon: React.ElementType; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2.5 w-full px-3 py-2 text-sm hover:bg-dim transition-colors ${danger ? 'text-red-500' : 'text-secondary'}`}>
      <Icon size={15} /> {label}
    </button>
  );
}

function Field({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 h-10 px-3 rounded-xl border border-default bg-page">
      <Icon size={15} className="text-muted shrink-0" />
      <span className="hidden md:block text-[11px] font-bold uppercase tracking-widest text-muted shrink-0">{label}</span>
      <div className="relative flex items-center min-w-0">{children}<ChevronDown size={14} className="text-muted pointer-events-none shrink-0" /></div>
    </div>
  );
}

function SectionLabel({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <div className="flex items-center gap-2 mt-5 mb-3">
      <Icon size={15} className="text-accent shrink-0" />
      <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{text}</p>
      <div className="flex-1 border-t border-default" />
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-default p-3">
      <Icon size={15} className="text-accent shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</p>
        <p className="text-sm text-primary break-words">{value}</p>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
}

function CardLine({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <p className="text-[10px] leading-snug text-white/75 truncate">
      <span className="text-white/55">{label}: </span>
      <span className={`text-white font-semibold ${mono ? 'font-data tracking-tight' : ''}`}>{value}</span>
    </p>
  );
}

function PvcCard({ side, item }: { side: 'FRONT' | 'BACK'; item: KycItem }) {
  return (
    <div className="rounded-xl border border-default overflow-hidden bg-page">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-default bg-dim">
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted">PVC · {side}</span>
        <span className="inline-flex items-center gap-1 text-[10px] text-muted">
          <ImageIcon size={11} /> {side === 'FRONT' ? 'pvc_front.jpg' : 'pvc_back.jpg'}
        </span>
      </div>
      <div className="p-3">
        <div className="relative rounded-lg overflow-hidden p-3"
          style={{ background: 'linear-gradient(135deg,#166534,#15803d 55%,#14532d)' }}>
          <span className="absolute top-1.5 right-1.5 text-[7px] font-bold uppercase tracking-widest text-white/55 border border-white/30 rounded px-1 py-0.5">Demo</span>
          <div className="flex items-center gap-1.5 mb-2">
            <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[7px] font-bold text-white shrink-0">INEC</div>
            <p className="text-[8px] font-bold uppercase tracking-wider text-white/90 leading-tight">Independent National<br />Electoral Commission</p>
          </div>
          {side === 'FRONT' ? (
            <>
              <p className="text-[9px] font-bold uppercase tracking-widest text-white/90 mb-2">Permanent Voter&apos;s Card</p>
              <div className="flex gap-2.5">
                <div className="w-12 h-14 rounded-md bg-white/15 border border-white/30 flex items-center justify-center text-sm font-bold text-white shrink-0">
                  {initials(item.applicant)}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <CardLine label="Name" value={item.applicant} />
                  <CardLine label="VIN" value={item.vin} mono />
                  <CardLine label="Sex" value={item.gender} />
                  <CardLine label="DOB" value={item.dob} />
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-[9px] font-bold uppercase tracking-widest text-white/90 mb-2">Delimitation</p>
              <div className="space-y-0.5">
                <CardLine label="State" value={item.state} />
                <CardLine label="LGA" value={item.lga} />
                <CardLine label="Ward" value={item.ward} />
                <CardLine label="Polling unit" value={item.pollingUnit} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
