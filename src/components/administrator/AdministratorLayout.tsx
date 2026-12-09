'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import NavLink from '../NavLink';
import TrustedPortalGuard, { clearTrustedSession } from '../auth/TrustedPortalGuard';
import { useTheme } from '../../context/ThemeContext';
import { SuperAdminProvider } from '../../context/SuperAdminContext';
import { CURRENT_ADMINISTRATOR } from '../../data/administratorAssignments';
import {
  LayoutDashboard, BarChart3, Eye, Megaphone, Bell, LifeBuoy, Settings,
  LogOut, Sun, Moon, ClipboardCheck, ChevronRight, MoreHorizontal, X,
  CheckCheck, FileCheck2, ShieldAlert, Cog,
} from 'lucide-react';

/* ─── Nav config ──────────────────────────────────────────────────────────── */
interface NavItem { to: string; icon: React.ElementType; label: string; badge?: number; sub?: string; }
interface NavGroup { title: string; items: NavItem[]; }

const NAV_GROUPS: NavGroup[] = [
  { title: 'Overview', items: [
    { to: '/administrator', icon: LayoutDashboard, label: 'Dashboard', sub: 'Assigned polling units & review stats' },
  ]},
  { title: 'Review', items: [
    { to: '/administrator/results', icon: BarChart3, label: 'Election Results', badge: 2, sub: 'Cross-check eyewitness vs IReV EC8A' },
    { to: '/administrator/reports', icon: Eye,       label: 'Eyewitness Reports', badge: 4, sub: 'Field-evidence moderation' },
  ]},
  { title: 'Communication', items: [
    { to: '/administrator/messages',      icon: Megaphone, label: 'Messages', badge: 3, sub: 'Team & Super Admin channel' },
    { to: '/administrator/notifications', icon: Bell,      label: 'Notifications', sub: 'Updates from the Super Admin' },
    { to: '/administrator/support',       icon: LifeBuoy,  label: 'Support Center', sub: 'Enquiries & technical support' },
  ]},
  { title: 'Account', items: [
    { to: '/administrator/settings', icon: Settings, label: 'Settings', sub: 'Profile & assigned polling units' },
  ]},
];

const PRIMARY_NAV: NavItem[] = [
  { to: '/administrator',          icon: LayoutDashboard, label: 'Home' },
  { to: '/administrator/results',  icon: BarChart3,       label: 'Results' },
  { to: '/administrator/reports',  icon: Eye,             label: 'Reports', badge: 4 },
  { to: '/administrator/messages', icon: Megaphone,       label: 'Messages', badge: 3 },
];
const PRIMARY_SET = new Set(PRIMARY_NAV.map(i => i.to));

/* ─── Notification bell ───────────────────────────────────────────────────── */
const NOTIF_STYLE: Record<string, { icon: React.ElementType; color: string }> = {
  results:  { icon: BarChart3,   color: '#4169E1' },
  report:   { icon: FileCheck2,  color: '#9333ea' },
  security: { icon: ShieldAlert, color: '#ef4444' },
  system:   { icon: Cog,         color: '#6b7280' },
};

const NOTIFS = [
  { id: 'AD-01', title: 'New result submissions', body: '2 assigned polling units have fresh eyewitness submissions to review.', type: 'results',  time: '8m ago',  unread: true,  link: '/administrator/results' },
  { id: 'AD-02', title: 'Reports awaiting review', body: '4 eyewitness reports from your polling units need moderation.',        type: 'report',   time: '25m ago', unread: true,  link: '/administrator/reports' },
  { id: 'AD-03', title: 'Super Admin broadcast',   body: 'Election-day escalation protocol updated — please read.',              type: 'system',   time: '1h ago',  unread: true,  link: '/administrator/notifications' },
  { id: 'AD-04', title: 'Discrepancy flagged',     body: 'PU001 shows a mismatch against the official IReV EC8A form.',          type: 'security', time: '2h ago',  unread: false, link: '/administrator/results' },
];

function NotificationBell({ size = 18 }: { size?: number }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const [items, setItems] = useState(NOTIFS);
  const unread = items.filter(n => n.unread).length;

  return (
    <div className="relative">
      <button onClick={() => setOpen(v => !v)} className="relative nav-icon-btn" title="Notifications">
        <Bell size={size} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{unread}</span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-default shadow-card z-50 overflow-hidden"
            style={{ background: 'var(--bg-card)', animation: 'notifDrop 0.18s ease both' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-default">
              <p className="text-sm font-bold text-primary">Notifications</p>
              {unread > 0 && (
                <button onClick={() => setItems(p => p.map(n => ({ ...n, unread: false })))}
                  className="flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline">
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
            </div>
            <div className="max-h-[360px] overflow-y-auto">
              {items.map(n => {
                const { icon: Icon, color } = NOTIF_STYLE[n.type] ?? NOTIF_STYLE.system;
                return (
                  <button key={n.id}
                    onClick={() => { setItems(p => p.map(x => x.id === n.id ? { ...x, unread: false } : x)); setOpen(false); router.push(n.link); }}
                    className={`flex items-start gap-3 w-full px-4 py-3 text-left border-b border-dim last:border-none hover:bg-dim transition-colors ${n.unread ? 'bg-accent/5' : ''}`}>
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}18` }}>
                      <Icon size={16} style={{ color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-primary leading-snug">{n.title}</p>
                      <p className="text-xs text-muted leading-snug mt-0.5">{n.body}</p>
                      <p className="text-[10px] text-muted mt-1">{n.time}</p>
                    </div>
                    {n.unread && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0 mt-2" />}
                  </button>
                );
              })}
            </div>
            <button onClick={() => { setOpen(false); router.push('/administrator/notifications'); }}
              className="w-full px-4 py-3 text-xs font-bold text-accent hover:bg-dim transition-colors border-t border-default">
              View all notifications →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ─── Sidebar ─────────────────────────────────────────────────────────────── */
function SidebarContent() {
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-default">
        <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center shadow-sm">
          <ClipboardCheck size={17} className="text-white" />
        </div>
        <div>
          <p className="font-display font-bold text-sm text-primary leading-none">NGelectionpolls</p>
          <p className="text-[10px] text-muted tracking-widest uppercase mt-0.5">Administrator Portal</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map(group => (
          <div key={group.title} className="mb-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted px-3 mb-2">{group.title}</p>
            <ul className="space-y-1">
              {group.items.map(({ to, icon: Icon, label, badge }) => (
                <li key={to}>
                  <NavLink to={to} end={to === '/administrator'}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
                       ${isActive ? 'bg-accent text-white shadow-sm' : 'text-secondary hover:bg-dim hover:text-primary'}`}>
                    {({ isActive }) => (
                      <>
                        <Icon size={17} className="shrink-0" />
                        <span className="flex-1 leading-tight">{label}</span>
                        {badge && !isActive && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{badge}</span>
                        )}
                        {isActive && <ChevronRight size={13} className="opacity-70" />}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-3 pb-4 pt-3 border-t border-default space-y-1">
        <button onClick={toggleTheme}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-secondary hover:bg-dim hover:text-primary transition-all">
          {isDark ? <Sun size={16} /> : <Moon size={16} />}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={() => {
          void clearTrustedSession().finally(() => router.replace('/admin-login'));
        }}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-all">
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
}

/* ─── Top bar ─────────────────────────────────────────────────────────────── */
function TopBar() {
  const router = useRouter();
  return (
    <header className="hidden lg:flex items-center justify-between px-6 py-3 bg-card border-b border-default shrink-0 z-20">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted">Signed in as</span>
        <span className="font-semibold text-primary">{CURRENT_ADMINISTRATOR.name}</span>
        <span className="badge-green !py-0.5">{CURRENT_ADMINISTRATOR.roleId} · {CURRENT_ADMINISTRATOR.title}</span>
      </div>
      <div className="flex items-center gap-1">
        <NotificationBell size={18} />
        <div className="w-px h-6 mx-2" style={{ background: 'var(--border)' }} />
        <button onClick={() => router.push('/administrator/settings')}
          className="flex items-center gap-2.5 rounded-xl px-2 py-1 transition-all hover:bg-dim">
          <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center font-bold text-white text-sm shadow-sm">{CURRENT_ADMINISTRATOR.initials}</div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold text-primary leading-none">{CURRENT_ADMINISTRATOR.name}</p>
            <p className="text-[10px] text-muted mt-0.5 leading-none">{CURRENT_ADMINISTRATOR.title}</p>
          </div>
        </button>
      </div>
    </header>
  );
}

/* ─── More sheet ──────────────────────────────────────────────────────────── */
function MoreSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  function go(to: string) { router.push(to); onClose(); }
  const groups = NAV_GROUPS
    .map(g => ({ ...g, items: g.items.filter(i => !PRIMARY_SET.has(i.to)) }))
    .filter(g => g.items.length);

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl border-t border-default max-h-[82vh] flex flex-col"
        style={{ background: 'var(--bg-card)', animation: 'slideUpSheet 0.28s cubic-bezier(0.16,1,0.3,1) both' }}>
        <div className="flex justify-center pt-3 pb-1 shrink-0"><div className="w-10 h-1 rounded-full bg-dim" /></div>
        <div className="px-4 pb-2 flex items-center justify-between shrink-0">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted">All Pages</p>
          <button onClick={onClose} className="nav-icon-btn"><X size={16} /></button>
        </div>
        <div className="overflow-y-auto px-4 pb-4">
          {groups.map(group => (
            <div key={group.title} className="mb-4">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">{group.title}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {group.items.map(p => {
                  const Icon = p.icon;
                  return (
                    <button key={p.to} onClick={() => go(p.to)}
                      className="flex items-start gap-2.5 p-3 rounded-2xl text-left transition-all active:scale-95"
                      style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-accent/10 shrink-0">
                        <Icon size={17} className="text-accent" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-primary leading-snug">{p.label}</p>
                        {p.sub && <p className="text-[10px] text-muted mt-0.5 leading-snug line-clamp-2">{p.sub}</p>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="px-4 pb-4 flex items-center gap-2 border-t border-dim pt-3 shrink-0">
          <button onClick={() => { toggleTheme(); }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-secondary border border-dim hover:bg-dim transition-colors">
            {isDark ? <Sun size={15} /> : <Moon size={15} />}{isDark ? 'Light' : 'Dark'}
          </button>
          <button onClick={() => {
            void clearTrustedSession().finally(() => go('/admin-login'));
          }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-red-500 border border-red-500/20 hover:bg-red-500/5 transition-colors">
            <LogOut size={15} /> Sign Out
          </button>
        </div>
        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>
      <style>{`@keyframes slideUpSheet{from{transform:translateY(100%)}to{transform:translateY(0)}}`}</style>
    </>
  );
}

/* ─── Layout shell ────────────────────────────────────────────────────────── */
function Shell({ children }: { children: React.ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();

  return (
    <div className="flex h-screen overflow-hidden bg-page font-sans">
      <aside className="hidden lg:flex flex-col w-64 h-full bg-card border-r border-default shrink-0">
        <SidebarContent />
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar />

        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 flex items-center justify-between px-3 py-2.5 bg-card/90 backdrop-blur-md border-b border-default z-30 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shrink-0">
              <ClipboardCheck size={13} className="text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-sm text-primary leading-none block">NGelectionpolls</span>
              <span className="text-[9px] text-muted tracking-widest uppercase">Administrator</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={toggleTheme} className="nav-icon-btn">{isDark ? <Sun size={16} /> : <Moon size={16} />}</button>
            <NotificationBell size={16} />
            <button onClick={() => router.push('/administrator/settings')}
              className="w-8 h-8 rounded-full bg-accent flex items-center justify-center font-bold text-white text-xs shrink-0 ml-1">
              {CURRENT_ADMINISTRATOR.initials}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-20 lg:pb-0">{children}</main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-default z-40"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
          <div className="flex items-center justify-around px-1 py-1.5">
            {PRIMARY_NAV.map(({ to, icon: Icon, label, badge }) => (
              <NavLink key={to} to={to} end={to === '/administrator'}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-all min-w-[52px] ${isActive ? 'text-accent' : 'text-muted'}`}>
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute inset-0 rounded-xl bg-accent/10" />}
                    <div className="relative">
                      <Icon size={20} />
                      {badge && (
                        <span className="absolute -top-1 -right-1.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">{badge}</span>
                      )}
                    </div>
                    <span className={`text-[10px] font-semibold ${isActive ? 'text-accent' : 'text-muted'}`}>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
            <button onClick={() => setMoreOpen(v => !v)}
              className="relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl text-muted min-w-[52px]">
              <MoreHorizontal size={20} />
              <span className="text-[10px] font-semibold">More</span>
            </button>
          </div>
        </nav>

        {moreOpen && <MoreSheet onClose={() => setMoreOpen(false)} />}
      </div>
    </div>
  );
}

export default function AdministratorLayout({ children }: { children: React.ReactNode }) {
  return (
    <TrustedPortalGuard allowedRoles={['administrator', 'super-admin']}>
      <SuperAdminProvider actor={CURRENT_ADMINISTRATOR}>
        <Shell>{children}</Shell>
      </SuperAdminProvider>
    </TrustedPortalGuard>
  );
}
