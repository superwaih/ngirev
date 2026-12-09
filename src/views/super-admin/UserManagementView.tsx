'use client';

import { useState, useMemo } from 'react';
import { Users, Ban, ShieldCheck, UserCheck, MoreVertical, ShieldAlert, Info, Eye, Mail, Phone, MapPin, Globe, CalendarDays, FileText, Award, CreditCard, X, ChevronDown, User, Cake, Vote, Image as ImageIcon } from 'lucide-react';
import { PageHeader, SectionCard, Pill, StatGrid, Table, Th, Td, SearchInput, FilterChips, Avatar, Modal, EmptyState, type Stat } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { PLATFORM_USERS, USER_STATUS_META, type PlatformUser } from '@/data/superAdminMock';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'Eyewitness', label: 'Eyewitnesses' },
  { key: 'Subscriber', label: 'Subscribers' },
  { key: 'Volunteer', label: 'Volunteers' },
  { key: 'Coordinator', label: 'Coordinators' },
  { key: 'Donor', label: 'Donors' },
];

const LOCALE_FILTERS = [
  { key: 'all', label: 'All locations' },
  { key: 'Local', label: 'Local' },
  { key: 'Diaspora', label: 'Diaspora' },
];

export default function UserManagementView() {
  const { log, userStatus, setUserStatus } = useSuperAdmin();
  const users = useMemo<PlatformUser[]>(() => PLATFORM_USERS.map(u => ({ ...u, status: userStatus[u.id] ?? u.status })), [userStatus]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [locale, setLocale] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [menu, setMenu] = useState<string | null>(null);
  const [banTarget, setBanTarget] = useState<PlatformUser | null>(null);
  const [detail, setDetail] = useState<PlatformUser | null>(null);

  const states = useMemo(() => Array.from(new Set(users.filter(u => u.locale === 'Local' && u.state).map(u => u.state as string))).sort(), [users]);

  const shown = useMemo(() => users.filter(u =>
    (filter === 'all' || u.type === filter) &&
    (locale === 'all' || u.locale === locale) &&
    (stateFilter === 'all' || u.state === stateFilter) &&
    (statusFilter === 'all' || u.status === statusFilter) &&
    (q === '' || u.name.toLowerCase().includes(q.toLowerCase())
      || (u.state ?? '').toLowerCase().includes(q.toLowerCase())
      || (u.country ?? '').toLowerCase().includes(q.toLowerCase())
      || u.id.toLowerCase().includes(q.toLowerCase()))
  ), [users, filter, locale, stateFilter, statusFilter, q]);

  const anyFilterActive = filter !== 'all' || locale !== 'all' || stateFilter !== 'all' || statusFilter !== 'all' || q !== '';
  function clearFilters() { setFilter('all'); setLocale('all'); setStateFilter('all'); setStatusFilter('all'); setQ(''); }

  function setStatus(u: PlatformUser, status: PlatformUser['status'], action: string, flagged = false) {
    setUserStatus(u.id, status);
    log(action, `${u.id} · ${u.name}`, flagged);
    setMenu(null);
  }

  const stats: Stat[] = [
    { icon: Users, label: 'Total Members', value: users.length, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { icon: CreditCard, label: 'Subscribers', value: users.filter(u => u.type === 'Subscriber').length, color: 'text-violet-500', bg: 'bg-violet-500/10' },
    { icon: UserCheck, label: 'Active', value: users.filter(u => u.status === 'active').length, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { icon: Ban, label: 'Suspended / Banned', value: users.filter(u => u.status === 'suspended' || u.status === 'banned').length, color: 'text-red-500', bg: 'bg-red-500/10' },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1300px] mx-auto">
      <PageHeader icon={Users} title="User Management" subtitle="Subscribers, eyewitnesses, volunteers, coordinators & donors" />
      <StatGrid stats={stats} />

      <div className="rounded-2xl border border-default bg-card overflow-hidden mb-5">
        {/* Search + dropdown controls */}
        <div className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-0">
            <SearchInput value={q} onChange={setQ} placeholder="Search members by name, state, country or ID…" />
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 lg:shrink-0">
            <Field icon={MapPin} label="State">
              <select value={stateFilter} onChange={e => setStateFilter(e.target.value)} disabled={locale === 'Diaspora'}
                className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 pr-1.5">
                <option value="all">All states</option>
                {states.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field icon={ShieldCheck} label="Status">
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                className="appearance-none bg-transparent text-sm font-semibold text-primary outline-none cursor-pointer pr-1.5">
                <option value="all">All status</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="banned">Banned</option>
              </select>
            </Field>
            <div className="flex items-center gap-2">
              <span className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-muted shrink-0"><Globe size={13} /> Audience</span>
              <Segmented options={LOCALE_FILTERS} value={locale} onChange={v => { setLocale(v); if (v === 'Diaspora') setStateFilter('all'); }} />
            </div>
          </div>
        </div>

        {/* Role chips */}
        <div className="px-3 sm:px-4 pb-3 sm:pb-4">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <span className="hidden sm:block text-[11px] font-bold uppercase tracking-widest text-muted shrink-0 pr-0.5">Role</span>
            <FilterChips options={FILTERS} value={filter} onChange={setFilter} />
          </div>
        </div>

        {/* Footer: results + clear */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-default bg-dim/40">
          <span className="text-xs text-muted">Showing <strong className="text-primary font-semibold">{shown.length}</strong> of {users.length} members</span>
          {anyFilterActive && (
            <button onClick={clearFilters} className="flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline">
              <X size={13} /> Clear filters
            </button>
          )}
        </div>
      </div>

      <SectionCard noPad>
        {shown.length === 0 ? <EmptyState title="No users found" sub="Try a different search or filter." /> : (
          <>
            <div className="hidden lg:block">
              <Table head={<><Th>Member</Th><Th>Type</Th><Th>Email Address</Th><Th>Phone Number</Th><Th>Location</Th><Th>Reports</Th><Th>Status</Th><Th className="text-right">Manage</Th></>}>
                {shown.map(u => (
                  <tr key={u.id} className="hover:bg-dim/40">
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.name} size={34} />
                        <div><p className="font-semibold text-primary">{u.name}</p><p className="text-[11px] font-data text-muted">{u.id} · {u.points} pts</p></div>
                      </div>
                    </Td>
                    <Td><span className="text-xs font-semibold text-secondary">{u.type}</span></Td>
                    <Td><span className="text-xs text-secondary break-all">{u.email}</span></Td>
                    <Td><span className="text-xs font-data text-secondary whitespace-nowrap">{u.phone}</span></Td>
                    <Td className="text-xs">
                      <span className="flex items-center gap-1.5">{u.locale === 'Diaspora' ? (u.country ?? '—') : u.state}<LocalePill locale={u.locale} /></span>
                      <span className="block text-[10px] text-muted">{u.locale === 'Diaspora' ? 'Country of residence' : u.lga}</span>
                    </Td>
                    <Td className="font-data">{u.reports}</Td>
                    <Td><Pill cls={USER_STATUS_META[u.status].cls}>{USER_STATUS_META[u.status].label}</Pill></Td>
                    <Td className="text-right">
                      <div className="relative inline-block">
                        <button onClick={() => setMenu(menu === u.id ? null : u.id)} className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg text-secondary hover:bg-dim hover:text-primary transition-colors"><MoreVertical size={16} /></button>
                        {menu === u.id && (
                          <>
                            <div className="fixed inset-0 z-30" onClick={() => setMenu(null)} />
                            <div className="absolute right-0 mt-1 w-44 rounded-xl border border-default shadow-card z-40 py-1 text-left" style={{ background: 'var(--bg-card)' }}>
                              <MenuBtn icon={Eye} label="View details" onClick={() => { setMenu(null); setDetail(u); }} />
                              {u.status !== 'active' && <MenuBtn icon={UserCheck} label="Reactivate" onClick={() => setStatus(u, 'active', 'user:reactivate')} />}
                              {u.status === 'active' && <MenuBtn icon={ShieldAlert} label="Suspend" onClick={() => setStatus(u, 'suspended', 'user:suspend')} />}
                              {u.status !== 'banned' && <MenuBtn icon={Ban} label="Ban (two-key)" danger onClick={() => { setMenu(null); setBanTarget(u); }} />}
                            </div>
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </Table>
            </div>
            <div className="lg:hidden divide-y divide-dim">
              {shown.map(u => (
                <div key={u.id} className="p-4 flex flex-col gap-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} size={40} />
                      <div>
                        <p className="font-semibold text-primary">{u.name}</p>
                        <p className="text-[11px] font-data text-muted">{u.id} · {u.points} pts</p>
                      </div>
                    </div>
                    <div className="relative inline-block">
                      <button onClick={() => setMenu(menu === u.id ? null : u.id)} className="w-10 h-10 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-xl sm:rounded-lg text-secondary hover:bg-dim hover:text-primary transition-colors"><MoreVertical size={18} /></button>
                      {menu === u.id && (
                        <>
                          <div className="fixed inset-0 z-30" onClick={() => setMenu(null)} />
                          <div className="absolute right-0 mt-1 w-44 rounded-xl border border-default shadow-card z-40 py-1 text-left" style={{ background: 'var(--bg-card)' }}>
                            <MenuBtn icon={Eye} label="View details" onClick={() => { setMenu(null); setDetail(u); }} />
                            {u.status !== 'active' && <MenuBtn icon={UserCheck} label="Reactivate" onClick={() => setStatus(u, 'active', 'user:reactivate')} />}
                            {u.status === 'active' && <MenuBtn icon={ShieldAlert} label="Suspend" onClick={() => setStatus(u, 'suspended', 'user:suspend')} />}
                            {u.status !== 'banned' && <MenuBtn icon={Ban} label="Ban (two-key)" danger onClick={() => { setMenu(null); setBanTarget(u); }} />}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs bg-dim/30 rounded-xl p-3">
                    <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Role</span><span className="font-medium text-secondary">{u.type}</span></div>
                    <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Status</span><Pill cls={USER_STATUS_META[u.status].cls}>{USER_STATUS_META[u.status].label}</Pill></div>
                    <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Location</span><span className="font-medium text-secondary">{u.locale === 'Diaspora' ? u.country : u.state}</span></div>
                    <div><span className="text-muted block text-[10px] uppercase mb-0.5 tracking-wider">Reports</span><span className="font-data font-medium text-secondary">{u.reports}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </SectionCard>

      {detail && (
        <Modal open onClose={() => setDetail(null)} title="User details" wide
          footer={<button onClick={() => setDetail(null)} className="btn-secondary !py-2 text-sm">Close</button>}>
          <div className="flex items-center gap-3.5 mb-5">
            <Avatar name={detail.name} size={52} />
            <div className="min-w-0">
              <p className="font-display text-lg font-bold text-primary leading-tight">{detail.name}</p>
              <p className="text-[11px] font-data text-muted">{detail.id}</p>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <Pill cls="bg-blue-500/12 text-blue-600 dark:text-blue-400 border border-blue-500/25">{detail.type}</Pill>
                <Pill cls={USER_STATUS_META[detail.status].cls}>{USER_STATUS_META[detail.status].label}</Pill>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DetailRow icon={Mail} label="Email" value={detail.email} />
            <DetailRow icon={Phone} label="Phone" value={detail.phone} />
            {detail.type === 'Eyewitness' && <DetailRow icon={User} label="Sex" value={detail.gender ?? '—'} />}
            {detail.type === 'Eyewitness' && <DetailRow icon={Cake} label="Date of birth" value={detail.dob ?? '—'} />}
            {detail.locale === 'Diaspora'
              ? <DetailRow icon={Globe} label="Country of residence" value={detail.country ?? '—'} />
              : <DetailRow icon={MapPin} label="State of residence" value={`${detail.state ?? '—'}${detail.lga ? ` · ${detail.lga}` : ''}`} />}
            <DetailRow icon={Globe} label="Sign-up type" value={detail.locale === 'Diaspora' ? 'Diaspora' : 'Local (Nigeria)'} />
            <DetailRow icon={CalendarDays} label="Joined" value={detail.joined} />
            {detail.plan && <DetailRow icon={CreditCard} label="Subscription" value={detail.plan} />}
            <DetailRow icon={FileText} label="Reports submitted" value={String(detail.reports)} />
            <DetailRow icon={Award} label="Points balance" value={`${detail.points} pts`} />
          </div>

          {detail.type === 'Eyewitness' && (
            <>
              <SectionLabel icon={Vote} text="Coverage — assigned polling unit" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DetailRow icon={MapPin} label="State" value={detail.state ?? '—'} />
                <DetailRow icon={MapPin} label="LGA" value={detail.lga ?? '—'} />
                <DetailRow icon={MapPin} label="Registration area / ward" value={detail.ward ?? '—'} />
                <DetailRow icon={Vote} label="Polling unit" value={detail.pollingUnit ?? '—'} />
              </div>

              <SectionLabel icon={CreditCard} text="Permanent Voter's Card (PVC) submitted" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <PvcCard side="FRONT" user={detail} />
                <PvcCard side="BACK" user={detail} />
              </div>
              <p className="mt-2 text-[11px] text-muted leading-snug">
                Uploaded during onboarding and required before dashboard access. Documents shown are simulated for this demo.
              </p>
            </>
          )}
        </Modal>
      )}

      {banTarget && (
        <Modal open onClose={() => setBanTarget(null)} title="Ban user — two-key action"
          footer={<>
            <button onClick={() => setBanTarget(null)} className="btn-secondary !py-2 text-sm">Cancel</button>
            <button onClick={() => { setStatus(banTarget, 'banned', 'user:ban', true); setBanTarget(null); }} className="btn-secondary !py-2 text-sm text-red-500"><Ban size={15} /> Confirm ban</button>
          </>}>
          <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-3 border border-red-500/25 bg-red-500/8 mb-4">
            <Info size={16} className="text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-secondary leading-snug">Banning is a <strong>two-key</strong> sanction in production (Trust &amp; Safety proposes, a lead confirms). In this demo it is applied directly and recorded in the audit log.</p>
          </div>
          <p className="text-sm text-secondary">Permanently ban <strong className="text-primary">{banTarget.name}</strong> ({banTarget.id})? They will lose access to the platform and any pending payouts are voided.</p>
        </Modal>
      )}
    </div>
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

function Segmented({ options, value, onChange }: { options: { key: string; label: string }[]; value: string; onChange: (k: string) => void }) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-dim border border-default h-10">
      {options.map(o => (
        <button key={o.key} onClick={() => onChange(o.key)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all
            ${value === o.key ? 'bg-card text-accent shadow-sm' : 'text-muted hover:text-secondary'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function LocalePill({ locale }: { locale: PlatformUser['locale'] }) {
  return locale === 'Diaspora'
    ? <Pill cls="bg-violet-500/12 text-violet-600 dark:text-violet-400 border border-violet-500/25">Diaspora</Pill>
    : <Pill cls="bg-black/5 dark:bg-white/5 text-muted border border-default">Local</Pill>;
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

function PvcCard({ side, user }: { side: 'FRONT' | 'BACK'; user: PlatformUser }) {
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
              <p className="text-[9px] font-bold uppercase tracking-widest text-white/90 mb-2">Permanent Voter's Card</p>
              <div className="flex gap-2.5">
                <div className="w-12 h-14 rounded-md bg-white/15 border border-white/30 flex items-center justify-center text-sm font-bold text-white shrink-0">
                  {initials(user.name)}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <CardLine label="Name" value={user.name} />
                  <CardLine label="VIN" value={user.vin ?? '—'} mono />
                  <CardLine label="Sex" value={user.gender ?? '—'} />
                  <CardLine label="DOB" value={user.dob ?? '—'} />
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-[9px] font-bold uppercase tracking-widest text-white/90 mb-2">Delimitation</p>
              <div className="space-y-0.5">
                <CardLine label="State" value={user.state ?? '—'} />
                <CardLine label="LGA" value={user.lga ?? '—'} />
                <CardLine label="Ward" value={user.ward ?? '—'} />
                <CardLine label="Polling unit" value={user.pollingUnit ?? '—'} />
              </div>
            </>
          )}
        </div>
      </div>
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

function MenuBtn({ icon: Icon, label, onClick, danger }: { icon: React.ElementType; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2.5 w-full px-3 py-3 sm:py-2 text-sm hover:bg-dim transition-colors ${danger ? 'text-red-500' : 'text-secondary'}`}>
      <Icon size={15} /> {label}
    </button>
  );
}
