'use client';

import { useState, useEffect } from 'react';
import NavLink from '../NavLink';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, ClipboardList, AlertTriangle, BarChart3,
  MessageSquare, Settings, LogOut, Wallet, Radar,
  Sun, Moon, ChevronRight, Radio,
  Eye, MoreHorizontal, X, Bell,
  Megaphone, CheckCircle2, CheckCheck, HelpCircle
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { getSRRole, type SRRoleId } from '../../views/situation-room/roles';
import { getSRParty, type SRPartyId, type SRParty } from '../../views/situation-room/party';

/* ─── Nav config (per role) ───────────────────────────────────────────────── */

interface NavItem { to: string; icon: React.ElementType; label: string; badge?: number }
interface MorePage { to: string; icon: React.ElementType; label: string; sub: string; color: string }

function navFor(roleId: SRRoleId, party: SRParty) {
  const base = `${party.basePath}/${roleId}`;

  if (roleId === 'national') {
    const NAV_ITEMS: NavItem[] = [
      { to: base,                       icon: LayoutDashboard, label: 'Dashboard' },
      { to: `${base}/monitoring`,       icon: Radar,           label: 'Election Monitoring' },
      { to: `${base}/election-results`, icon: BarChart3,       label: 'Election Results' },
      { to: `${base}/incidents`,        icon: AlertTriangle,   label: 'Incident Reports' },
      { to: `${base}/notifications`,    icon: Bell,            label: 'Notifications', badge: 12 },
      { to: `${base}/messages`,         icon: MessageSquare,   label: 'Messages', badge: 3 },
      { to: `${base}/support`,          icon: HelpCircle,      label: 'Support Center' },
      { to: `${base}/settings`,         icon: Settings,        label: 'Settings' },
    ];
    const PRIMARY_NAV: NavItem[] = [
      { to: base,                 icon: LayoutDashboard, label: 'Home' },
      { to: `${base}/monitoring`, icon: Radar,           label: 'Monitoring' },
      { to: `${base}/incidents`,  icon: AlertTriangle,   label: 'Incidents' },
      { to: `${base}/messages`,   icon: MessageSquare,   label: 'Messages', badge: 3 },
    ];
    const MORE_PAGES: MorePage[] = [
      { to: `${base}/notifications`,    icon: Bell,      label: 'Notifications',  sub: 'Critical alerts & updates',          color: '#ef4444' },
      { to: `${base}/election-results`, icon: BarChart3, label: 'Election Results', sub: 'Drill down to every polling unit',    color: '#4169E1' },
      { to: `${base}/support`,          icon: HelpCircle,label: 'Support Center',   sub: 'Help, FAQ & contact HQ',             color: '#16a34a' },
      { to: `${base}/settings`,         icon: Settings,  label: 'Settings',         sub: 'Account & notification preferences', color: '#6b7280' },
    ];
    return { NAV_ITEMS, PRIMARY_NAV, MORE_PAGES };
  }

  if (roleId === 'pu-agent') {
    const NAV_ITEMS: NavItem[] = [
      { to: base,                       icon: LayoutDashboard, label: 'Dashboard' },
      { to: `${base}/pu-results`,       icon: ClipboardList,   label: 'My PU Results' },
      { to: `${base}/incidents`,        icon: AlertTriangle,   label: 'Incident Reports' },
      { to: `${base}/reports`,          icon: Eye,             label: 'Eyewitness Reports' },
      { to: `${base}/election-results`, icon: BarChart3,       label: 'Election Results' },
      { to: `${base}/wallet`,           icon: Wallet,          label: 'Wallet' },
      { to: `${base}/notifications`,    icon: Bell,            label: 'Notifications', badge: 12 },
      { to: `${base}/messages`,         icon: MessageSquare,   label: 'Messages', badge: 3 },
      { to: `${base}/support`,          icon: HelpCircle,      label: 'Support Center' },
      { to: `${base}/settings`,         icon: Settings,        label: 'Settings' },
    ];
    const PRIMARY_NAV: NavItem[] = [
      { to: base,                 icon: LayoutDashboard, label: 'Home' },
      { to: `${base}/pu-results`, icon: ClipboardList,   label: 'Results' },
      { to: `${base}/incidents`,  icon: AlertTriangle,   label: 'Incidents' },
      { to: `${base}/messages`,   icon: MessageSquare,   label: 'Messages', badge: 3 },
    ];
    const MORE_PAGES: MorePage[] = [
      { to: `${base}/reports`,          icon: Eye,       label: 'Eyewitness Reports', sub: 'GPS-verified field evidence',        color: '#16a34a' },
      { to: `${base}/election-results`, icon: BarChart3, label: 'Election Results',   sub: 'National, state & LGA breakdowns',   color: '#4169E1' },
      { to: `${base}/wallet`,           icon: Wallet,    label: 'Wallet',             sub: 'Points earned & request payout',     color: '#16a34a' },
      { to: `${base}/notifications`,    icon: Bell,      label: 'Notifications',      sub: 'Critical alerts & updates',          color: '#ef4444' },
      { to: `${base}/support`,          icon: HelpCircle,label: 'Support Center',     sub: 'Help, FAQ & contact HQ',             color: '#16a34a' },
      { to: `${base}/settings`,         icon: Settings,  label: 'Settings',           sub: 'Account & notification preferences', color: '#6b7280' },
    ];
    return { NAV_ITEMS, PRIMARY_NAV, MORE_PAGES };
  }

  const NAV_ITEMS: NavItem[] = [
    { to: base,                       icon: LayoutDashboard, label: 'Dashboard' },
    { to: `${base}/monitoring`,       icon: Radar,           label: 'Election Monitoring' },
    { to: `${base}/election-results`, icon: BarChart3,       label: 'Election Results' },
    { to: `${base}/incidents`,        icon: AlertTriangle,   label: 'Incident Reports' },
    { to: `${base}/notifications`,    icon: Bell,            label: 'Notifications', badge: 12 },
    { to: `${base}/messages`,         icon: MessageSquare,   label: 'Messages', badge: 3 },
    { to: `${base}/support`,          icon: HelpCircle,      label: 'Support Center' },
    { to: `${base}/settings`,         icon: Settings,        label: 'Settings' },
  ];
  const PRIMARY_NAV: NavItem[] = [
    { to: base,                 icon: LayoutDashboard, label: 'Home' },
    { to: `${base}/monitoring`, icon: Radar,           label: 'Monitoring' },
    { to: `${base}/incidents`,  icon: AlertTriangle,   label: 'Incidents' },
    { to: `${base}/messages`,   icon: MessageSquare,   label: 'Messages', badge: 3 },
  ];
  const MORE_PAGES: MorePage[] = [
    { to: `${base}/notifications`,    icon: Bell,      label: 'Notifications',    sub: 'Critical alerts & updates',          color: '#ef4444' },
    { to: `${base}/election-results`, icon: BarChart3, label: 'Election Results', sub: 'Drill down to every polling unit',    color: '#4169E1' },
    { to: `${base}/support`,          icon: HelpCircle,label: 'Support Center',   sub: 'Help, FAQ & contact HQ',             color: '#16a34a' },
    { to: `${base}/settings`,         icon: Settings,  label: 'Settings',         sub: 'Account & notification preferences', color: '#6b7280' },
  ];
  return { NAV_ITEMS, PRIMARY_NAV, MORE_PAGES };
}

/* ─── Notifications ───────────────────────────────────────────────────────── */
type NotifType = 'broadcast' | 'coordinator' | 'alert' | 'verification';

interface Notif {
  id: string;
  type: NotifType;
  from: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  link?: string;
}

function notifsFor(roleId: SRRoleId, party: SRParty): Notif[] {
  const base = `${party.basePath}/${roleId}`;
  return [
    { id: 'n1', type: 'broadcast',    from: 'National Situation Room', title: 'Mid-day SITREP due',        body: 'Submit your situation report before 1:00 PM today.',            time: '5m ago',  unread: true,  link: roleId === 'pu-agent' ? `${base}/pu-results` : `${base}/monitoring` },
    { id: 'n2', type: 'coordinator',  from: party.hq,                  title: 'New coordination message',  body: 'Please confirm agent check-in status for your command.',        time: '22m ago', unread: true,  link: `${base}/messages` },
    { id: 'n3', type: 'verification', from: 'NGelectionpolls',         title: 'Report verified',           body: 'Your latest situation report has been verified.',               time: '1h ago',  unread: true,  link: roleId === 'pu-agent' ? `${base}/reports` : `${base}/monitoring` },
    { id: 'n4', type: 'alert',        from: 'Area Alert',              title: 'Security advisory',         body: 'Stay alert — minor disturbance reported in a nearby ward.',     time: '2h ago',  unread: false, link: `${base}/incidents` },
    { id: 'n5', type: 'broadcast',    from: party.hq,                  title: 'Platform update',           body: 'Result aggregation now updates in real time.',                  time: '5h ago',  unread: false },
  ];
}

const NOTIF_STYLE: Record<NotifType, { icon: React.ElementType; color: string }> = {
  broadcast:    { icon: Megaphone,     color: '#4169E1' },
  coordinator:  { icon: MessageSquare, color: '#16a34a' },
  alert:        { icon: AlertTriangle, color: '#ef4444' },
  verification: { icon: CheckCircle2,  color: '#9333ea' },
};

function NotificationBell({ roleId, party, size = 18 }: { roleId: SRRoleId; party: SRParty; size?: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>(() => notifsFor(roleId, party));
  const router = useRouter();
  const unread = items.filter(n => n.unread).length;

  function markAllRead() {
    setItems(prev => prev.map(n => ({ ...n, unread: false })));
  }
  function openItem(n: Notif) {
    setItems(prev => prev.map(x => (x.id === n.id ? { ...x, unread: false } : x)));
    setOpen(false);
    if (n.link) router.push(n.link);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="relative nav-icon-btn"
        title="Notifications">
        <Bell size={size} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute right-0 mt-2 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-default shadow-card z-50 overflow-hidden"
            style={{ background: 'var(--bg-card)', animation: 'srNotifDrop 0.18s ease both' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-default">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-primary">Notifications</p>
                {unread > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-accent/15 text-accent">{unread} new</span>
                )}
              </div>
              {unread > 0 && (
                <button onClick={markAllRead}
                  className="flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline">
                  <CheckCheck size={12} /> Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[360px] overflow-y-auto">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell size={24} className="mx-auto text-muted mb-2 opacity-50" />
                  <p className="text-sm text-muted">You&apos;re all caught up</p>
                </div>
              ) : (
                items.map(n => {
                  const { icon: Icon, color } = NOTIF_STYLE[n.type];
                  return (
                    <button key={n.id} onClick={() => openItem(n)}
                      className={`flex items-start gap-3 w-full px-4 py-3 text-left border-b border-dim last:border-none hover:bg-dim transition-colors ${n.unread ? 'bg-accent/4' : ''}`}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: `${color}18` }}>
                        <Icon size={16} style={{ color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color }}>{n.from}</p>
                          {n.unread && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
                        </div>
                        <p className="text-sm font-semibold text-primary leading-snug mt-0.5">{n.title}</p>
                        <p className="text-xs text-muted leading-snug mt-0.5">{n.body}</p>
                        <p className="text-[10px] text-muted mt-1">{n.time}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <button
              onClick={() => { setOpen(false); router.push(`${party.basePath}/${roleId}/messages`); }}
              className="w-full px-4 py-3 text-xs font-bold text-accent hover:bg-dim transition-colors border-t border-default">
              View all in Messages →
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/* ─── Live clock hook ─────────────────────────────────────────────────────── */
function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const date = now ? now.toLocaleDateString('en-NG', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  const time = now ? now.toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true }) : '';
  return { date, time };
}

/* ─── User avatar button ──────────────────────────────────────────────────── */
function UserBadge({ roleId, party, onClick, compact = false }: { roleId: SRRoleId; party: SRParty; onClick: () => void; compact?: boolean }) {
  const role = getSRRole(roleId);
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-xl transition-all duration-200 hover:bg-dim ${compact ? 'px-2 py-1' : 'px-3 py-1.5'}`}>
      <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center font-bold text-white text-sm shadow-sm shrink-0 overflow-hidden"
        style={party.id === 'adc' ? { background: `linear-gradient(135deg, var(--accent) 55%, ${party.secondary})` } : undefined}>
        {party.logoSrc ? <img src={party.logoSrc} alt="" className="w-full h-full object-contain bg-white p-0.5" /> : 'OK'}
      </div>
      {!compact && (
        <div className="text-left hidden sm:block">
          <p className="text-xs font-bold text-primary leading-none">{role.label}</p>
          <p className="text-[10px] text-muted mt-0.5 leading-none truncate max-w-[160px]">{role.scopeName}</p>
        </div>
      )}
    </button>
  );
}

/* ─── Top bar (desktop) ───────────────────────────────────────────────────── */
function TopBar({ roleId, party }: { roleId: SRRoleId; party: SRParty }) {
  const { date, time } = useClock();
  const router = useRouter();
  const role = getSRRole(roleId);
  const RoleIcon = role.icon;
  const base = `${party.basePath}/${roleId}`;

  return (
    <header className="hidden lg:flex items-center justify-between px-6 py-3 bg-card border-b border-default shrink-0 z-20">
      <div className="flex items-center gap-1.5 text-sm text-muted">
        <span className="font-medium text-primary">{date}</span>
        <span className="text-muted">•</span>
        <span className="font-medium">{time}</span>
      </div>

      <div className="flex items-center gap-1">
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold mr-1 ${role.chip}`}>
          <RoleIcon size={12} /> {role.label}
        </span>

        <button
          onClick={() => router.push(`${base}/messages`)}
          className="relative nav-icon-btn"
          title="Messages">
          <MessageSquare size={18} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        <NotificationBell roleId={roleId} party={party} size={18} />

        <div className="w-px h-6 mx-2" style={{ background: 'var(--border)' }} />

        <div className="flex items-center gap-2">
          <UserBadge roleId={roleId} party={party} onClick={() => router.push(`${base}/settings`)} />
          <div className="hidden sm:flex items-center gap-1 bg-green-500/10 border border-green-500/20 rounded-full px-2 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider">On duty</span>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ─── Desktop Sidebar content ─────────────────────────────────────────────── */
function SidebarContent({ roleId, party }: { roleId: SRRoleId; party: SRParty }) {
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const { NAV_ITEMS } = navFor(roleId, party);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-default"
        style={party.id === 'adc' ? { borderBottom: `2px solid ${party.secondary}55` } : undefined}>
        {party.logoSrc ? (
          <div className="w-9 h-9 rounded-xl overflow-hidden shadow-sm ring-1 ring-black/10 shrink-0 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={party.logoSrc} alt={`${party.short} logo`} className="w-full h-full object-contain" />
          </div>
        ) : (
          <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center shadow-sm">
            <Radio size={17} className="text-white" />
          </div>
        )}
        <div>
          <p className="font-display font-bold text-sm text-primary leading-none">{party.short}</p>
          <p className="text-[10px] tracking-widest uppercase mt-0.5"
            style={party.id !== 'ok' ? { color: party.secondary, fontWeight: 700 } : undefined}>
            <span className={party.id !== 'ok' ? '' : 'text-muted'}>Situation Room</span>
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted px-3 mb-3">Main Menu</p>
        <ul className="space-y-3.5">
          {NAV_ITEMS.map(({ to, icon: Icon, label, badge }) => (
            <li key={to}>
              <NavLink to={to} end={to === `${party.basePath}/${roleId}`}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                   ${isActive ? 'bg-accent text-white shadow-sm' : 'text-secondary hover:bg-dim hover:text-primary'}`
                }>
                {({ isActive }) => (
                  <>
                    <Icon size={18} className="shrink-0" />
                    <span className="flex-1">{label}</span>
                    {badge && !isActive && (
                      <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{badge}</span>
                    )}
                    {isActive && <ChevronRight size={14} className="opacity-70" />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="px-3 pb-4 pt-3 border-t border-default space-y-1">
        <button onClick={toggleTheme}
          className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-secondary hover:bg-dim hover:text-primary transition-all duration-200">
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={() => router.push(party.basePath)}
          className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-all duration-200">
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </div>
  );
}

/* ─── More bottom sheet ───────────────────────────────────────────────────── */
function MoreSheet({ roleId, party, onClose }: { roleId: SRRoleId; party: SRParty; onClose: () => void }) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { MORE_PAGES } = navFor(roleId, party);

  function go(to: string) { router.push(to); onClose(); }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl border-t border-default"
        style={{ background: 'var(--bg-card)', animation: 'srSlideUpSheet 0.28s cubic-bezier(0.16,1,0.3,1) both' }}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-dim" />
        </div>

        <div className="px-4 pb-2 flex items-center justify-between">
          <p className="text-[11px] font-black uppercase tracking-widest text-muted">More Pages</p>
          <button onClick={onClose} className="nav-icon-btn"><X size={16} /></button>
        </div>

        <div className="grid grid-cols-2 gap-3 px-4 pb-4">
          {MORE_PAGES.map(p => {
            const Icon = p.icon;
            return (
              <button key={p.to} onClick={() => go(p.to)}
                className="flex flex-col items-start gap-2.5 p-4 rounded-2xl text-left transition-all active:scale-95"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{ background: `${p.color}18` }}>
                  <Icon size={20} style={{ color: p.color }} />
                </div>
                <div>
                  <p className="text-sm font-bold text-primary leading-snug">{p.label}</p>
                  <p className="text-[11px] text-muted mt-0.5 leading-snug">{p.sub}</p>
                </div>
                <p className="text-xs font-semibold" style={{ color: p.color }}>Open ›</p>
              </button>
            );
          })}
        </div>

        <div className="px-4 pb-4 flex items-center gap-2 border-t border-dim pt-3">
          <button onClick={() => { toggleTheme(); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-secondary border border-dim hover:bg-dim transition-colors">
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button onClick={() => { router.push(party.basePath); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-red-500 border border-red-500/20 hover:bg-red-500/5 transition-colors">
            <LogOut size={15} />
            Sign Out
          </button>
        </div>

        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>

      <style>{`
        @keyframes srSlideUpSheet {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
        @keyframes srNotifDrop {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </>
  );
}

/* ─── Layout ──────────────────────────────────────────────────────────────── */
export default function SituationRoomLayout({ roleId, partyId = 'ok', children }: { roleId: SRRoleId; partyId?: SRPartyId; children: React.ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const { time } = useClock();
  const party = getSRParty(partyId);
  const { PRIMARY_NAV } = navFor(roleId, party);
  const base = `${party.basePath}/${roleId}`;

  return (
    <div
      className="flex h-screen overflow-hidden bg-page font-sans"
      style={party.id === 'jdpc' ? ({
        '--accent': '#b4232b',
        '--accent-hi': '#d8444c',
        '--accent-rgb': '180 35 43',
        '--accent-hi-rgb': '216 68 76',
        '--accent-glow': 'rgba(180,35,43,0.15)',
      } as React.CSSProperties) : undefined}>

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-64 h-full bg-card border-r border-default shrink-0">
        <SidebarContent roleId={roleId} party={party} />
      </aside>

      {/* ── Main Area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        <TopBar roleId={roleId} party={party} />

        {/* ── Mobile Top Bar ── */}
        <header className="lg:hidden sticky top-0 flex items-center justify-between px-3 py-2 bg-card/90 backdrop-blur-md border-b border-default z-30 shrink-0 pt-safe">
          <div className="flex items-center gap-2 min-w-0">
            {party.logoSrc ? (
              <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 shadow-sm ring-1 ring-black/10 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={party.logoSrc} alt={`${party.short} logo`} className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shrink-0 shadow-sm">
                <Radio size={14} className="text-white" />
              </div>
            )}
            <span className="font-display font-bold text-sm text-primary tracking-tight truncate">
               {party.id === 'adc' ? 'ADC Situation Room' : party.id === 'jdpc' ? 'JDPC Situation Room' : 'OK Situation Room'}
            </span>
          </div>

          <div className="flex items-center gap-0.5">
            <div className="hidden xs:flex items-center gap-1 px-2 py-1 rounded-lg bg-dim text-[10px] font-semibold text-muted mr-1">
              <span className="text-primary">{time}</span>
            </div>

            <button onClick={toggleTheme} className="nav-icon-btn min-h-[40px] min-w-[40px]">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button onClick={() => router.push(`${base}/messages`)} className="nav-icon-btn relative min-h-[40px] min-w-[40px]">
              <MessageSquare size={18} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-card" />
            </button>

            <div className="flex min-h-[40px] min-w-[40px] items-center justify-center">
              <NotificationBell roleId={roleId} party={party} size={18} />
            </div>

            <button
              onClick={() => router.push(`${base}/settings`)}
              className="flex items-center ml-1 focus:outline-none min-h-[40px] min-w-[40px] justify-center active:scale-95 transition-transform">
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm ring-2 ring-card overflow-hidden"
                style={party.id === 'adc' ? { background: `linear-gradient(135deg, var(--accent) 55%, ${party.secondary})` } : undefined}>
                {party.logoSrc ? <img src={party.logoSrc} alt="" className="w-full h-full object-contain bg-white p-0.5" /> : 'OK'}
              </div>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto pb-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:pb-0 touch-scroll overscroll-contain-y">
          {children}
        </main>

        {/* ── Mobile Bottom Nav ── */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-default z-40 pb-safe">
          <div className="flex items-center justify-around px-2 py-2">
            {PRIMARY_NAV.map(({ to, icon: Icon, label, badge }) => (
              <NavLink key={to} to={to} end={to === base}
                className={({ isActive }) =>
                  `relative flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl min-w-[60px] transition-all duration-200
                   ${isActive ? 'text-accent' : 'text-muted hover:text-primary'}`
                }>
                {({ isActive }) => (
                  <>
                    <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                    <span className={`text-[10px] leading-none ${isActive ? 'font-bold' : 'font-medium'}`}>{label}</span>
                    {badge && (
                      <span className="absolute top-0 right-2 min-w-[15px] h-[15px] px-0.5 bg-red-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">{badge}</span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
            <button
              onClick={() => setMoreOpen(true)}
              className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl min-w-[60px] text-muted hover:text-primary transition-all duration-200">
              <MoreHorizontal size={20} />
              <span className="text-[10px] font-medium leading-none">More</span>
            </button>
          </div>
        </nav>

        {moreOpen && <MoreSheet roleId={roleId} party={party} onClose={() => setMoreOpen(false)} />}
      </div>
    </div>
  );
}
