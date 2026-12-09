'use client';

import { useState, useEffect } from 'react';
import NavLink from '../NavLink';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, ClipboardList, AlertTriangle, BarChart3,
  MessageSquare, Settings, LogOut,
  Flag, Share2, Sun, Moon, Shield, ChevronRight,
  Eye, MoreHorizontal, X, Bell,
  Megaphone, CheckCircle2, CheckCheck,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/* ─── Nav config ──────────────────────────────────────────────────────────── */
const NAV_ITEMS = [
  { to: '/subscriber/dashboard',        icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/subscriber/polling-units',    icon: ClipboardList,   label: 'Polling Units' },
  { to: '/subscriber/incidents',        icon: AlertTriangle,   label: 'Incident Reports' },
  { to: '/subscriber/election-results', icon: BarChart3,       label: 'Election Results' },
  { to: '/subscriber/messages',         icon: MessageSquare,   label: 'Messages' },
  { to: '/subscriber/reports',          icon: Eye,             label: 'Eyewitness Reports' },
  { to: '/subscriber/settings',         icon: Settings,        label: 'Settings' },
];

const PRIMARY_NAV = [
  { to: '/subscriber/dashboard',        icon: LayoutDashboard, label: 'Home' },
  { to: '/subscriber/polling-units',    icon: ClipboardList,   label: 'Units' },
  { to: '/subscriber/election-results', icon: BarChart3,       label: 'Results' },
  { to: '/subscriber/messages',         icon: MessageSquare,   label: 'Messages' },
];

const MORE_PAGES = [
  { to: '/subscriber/incidents', icon: AlertTriangle, label: 'Incident Reports',   sub: 'Track flagged irregularities',       color: '#ef4444' },
  { to: '/subscriber/reports',   icon: Eye,           label: 'Eyewitness Reports', sub: 'GPS-verified field evidence',        color: '#16a34a' },
  { to: '/subscriber/settings',  icon: Settings,      label: 'Settings',           sub: 'Account & notification preferences', color: '#6b7280' },
];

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

const INITIAL_NOTIFICATIONS: Notif[] = [
  { id: 'n1', type: 'verification', from: 'NGelectionpolls',   title: 'New verified result',          body: 'PU 003 presidential result has been verified and published.', time: '4m ago',  unread: true,  link: '/subscriber/election-results' },
  { id: 'n2', type: 'broadcast',    from: 'Lagos State Desk',  title: 'Collation update',             body: '18 of 20 wards in Ikeja LGA have reported results.',          time: '20m ago', unread: true,  link: '/subscriber/polling-units' },
  { id: 'n3', type: 'coordinator',  from: 'Eyewitness · Amara',title: 'New eyewitness report',        body: 'A new field report was filed at your followed PU.',           time: '1h ago',  unread: true,  link: '/subscriber/reports' },
  { id: 'n4', type: 'alert',        from: 'Integrity Watch',   title: 'Inconsistency flagged',        body: 'A collation mismatch was flagged at PU 011, Ward 5.',         time: '2h ago',  unread: false, link: '/subscriber/incidents' },
  { id: 'n5', type: 'broadcast',    from: 'NGelectionpolls',   title: 'Platform update',              body: 'Live result maps now refresh in real time.',                 time: '5h ago',  unread: false },
];

const NOTIF_STYLE: Record<NotifType, { icon: React.ElementType; color: string }> = {
  broadcast:    { icon: Megaphone,     color: '#4169E1' },
  coordinator:  { icon: MessageSquare, color: '#16a34a' },
  alert:        { icon: AlertTriangle, color: '#ef4444' },
  verification: { icon: CheckCircle2,  color: '#9333ea' },
};

/* ─── Notification bell + dropdown ────────────────────────────────────────── */
function NotificationBell({ size = 18 }: { size?: number }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>(INITIAL_NOTIFICATIONS);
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
            style={{ background: 'var(--bg-card)', animation: 'notifDrop 0.18s ease both' }}>
            {/* Header */}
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

            {/* List */}
            <div className="max-h-[360px] overflow-y-auto">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell size={24} className="mx-auto text-muted mb-2 opacity-50" />
                  <p className="text-sm text-muted">You're all caught up</p>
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

            {/* Footer */}
            <button
              onClick={() => { setOpen(false); router.push('/subscriber/messages'); }}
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
function UserBadge({ onClick, compact = false }: { onClick: () => void; compact?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-xl transition-all duration-200 hover:bg-dim ${compact ? 'px-2 py-1' : 'px-3 py-1.5'}`}>
      <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center font-bold text-white text-sm shadow-sm shrink-0">
        NA
      </div>
      {!compact && (
        <div className="text-left hidden sm:block">
          <p className="text-xs font-bold text-primary leading-none">Ngozi Adeyemi</p>
          <p className="text-[10px] text-muted mt-0.5 leading-none">Subscriber · Lagos</p>
        </div>
      )}
    </button>
  );
}

/* ─── Top bar (desktop + tablet, shown inside main content area) ──────────── */
function TopBar() {
  const { date, time } = useClock();
  const router = useRouter();

  return (
    <header className="hidden lg:flex items-center justify-between px-6 py-3 bg-card border-b border-default shrink-0 z-20">
      {/* Left: date · time */}
      <div className="flex items-center gap-1.5 text-sm text-muted">
        <span className="font-medium text-primary">{date}</span>
        <span className="text-muted">•</span>
        <span className="font-medium">{time}</span>
      </div>

      {/* Right: actions + profile */}
      <div className="flex items-center gap-1">
        {/* Messages */}
        <button
          onClick={() => router.push('/subscriber/messages')}
          className="relative nav-icon-btn"
          title="Messages">
          <MessageSquare size={18} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        {/* Notifications */}
        <NotificationBell size={18} />

        {/* Divider */}
        <div className="w-px h-6 mx-2" style={{ background: 'var(--border)' }} />

        {/* User badge + Active */}
        <div className="flex items-center gap-2">
          <UserBadge onClick={() => router.push('/subscriber/settings')} />
          <div className="hidden sm:flex items-center gap-1 bg-green-500/10 border border-green-500/20 rounded-full px-2 py-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[10px] font-bold text-green-600 dark:text-green-400 uppercase tracking-wider">Following</span>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ─── FAB item ────────────────────────────────────────────────────────────── */
interface FabOption { icon: React.ElementType; label: string; onClick: () => void; }
function FabMenuItem({ icon: Icon, label, onClick }: FabOption) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold shadow-card transition-all duration-200 active:scale-95"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text)' }}>
      <Icon size={16} style={{ color: 'var(--accent)' }} />
      {label}
    </button>
  );
}

/* ─── Desktop Sidebar content ─────────────────────────────────────────────── */
function SidebarContent() {
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-default">
        <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center shadow-sm">
          <Shield size={17} className="text-white" />
        </div>
        <div>
          <p className="font-display font-bold text-sm text-primary leading-none">NGelectionpolls</p>
          <p className="text-[10px] text-muted tracking-widest uppercase mt-0.5">Subscriber Portal</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted px-3 mb-3">Main Menu</p>
        <ul className="space-y-3.5">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <li key={to}>
              <NavLink to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
                   ${isActive ? 'bg-accent text-white shadow-sm' : 'text-secondary hover:bg-dim hover:text-primary'}`
                }>
                {({ isActive }) => (
                  <>
                    <Icon size={18} className="shrink-0" />
                    <span className="flex-1">{label}</span>
                    {isActive && <ChevronRight size={14} className="opacity-70" />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom */}
      <div className="px-3 pb-4 pt-3 border-t border-default space-y-1">
        <button onClick={toggleTheme}
          className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-secondary hover:bg-dim hover:text-primary transition-all duration-200">
          {isDark ? <Sun size={17} /> : <Moon size={17} />}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={() => router.push('/')}
          className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-all duration-200">
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </div>
  );
}

/* ─── More bottom sheet ───────────────────────────────────────────────────── */
function MoreSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();

  function go(to: string) { router.push(to); onClose(); }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl border-t border-default"
        style={{ background: 'var(--bg-card)', animation: 'slideUpSheet 0.28s cubic-bezier(0.16,1,0.3,1) both' }}>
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
          <button onClick={() => { go('/'); }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-red-500 border border-red-500/20 hover:bg-red-500/5 transition-colors">
            <LogOut size={15} />
            Sign Out
          </button>
        </div>

        <div className="h-[env(safe-area-inset-bottom,0px)]" />
      </div>

      <style>{`
        @keyframes slideUpSheet {
          from { transform: translateY(100%); }
          to   { transform: translateY(0); }
        }
      `}</style>
    </>
  );
}

/* ─── Layout ──────────────────────────────────────────────────────────────── */
export default function SubscriberLayout({ children }: { children: React.ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [fabOpen,  setFabOpen]  = useState(false);
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();
  const { time } = useClock();

  return (
    <div className="flex h-screen overflow-hidden bg-page font-sans">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex flex-col w-64 h-full bg-card border-r border-default shrink-0">
        <SidebarContent />
      </aside>

      {/* ── Main Area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Desktop Top Bar ── */}
        <TopBar />

        {/* ── Mobile Top Bar ── */}
        <header className="lg:hidden sticky top-0 flex items-center justify-between px-3 py-2 bg-card/90 backdrop-blur-md border-b border-default z-30 shrink-0 pt-safe">
          {/* Left: logo */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shrink-0 shadow-sm">
              <Shield size={14} className="text-white" />
            </div>
            <span className="font-display font-bold text-sm text-primary tracking-tight">NGelectionpolls</span>
          </div>

          {/* Right: date pill + icons + avatar */}
          <div className="flex items-center gap-0.5">
            {/* Compact date/time */}
            <div className="hidden xs:flex items-center gap-1 px-2 py-1 rounded-lg bg-dim text-[10px] font-semibold text-muted mr-1">
              <span className="text-primary">{time}</span>
            </div>

            {/* Theme */}
            <button onClick={toggleTheme} className="nav-icon-btn min-h-[40px] min-w-[40px]">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Messages */}
            <button onClick={() => router.push('/subscriber/messages')} className="nav-icon-btn relative min-h-[40px] min-w-[40px]">
              <MessageSquare size={18} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-card" />
            </button>

            {/* Notifications */}
            <div className="flex min-h-[40px] min-w-[40px] items-center justify-center">
              <NotificationBell size={18} />
            </div>

            {/* Avatar → settings */}
            <button
              onClick={() => router.push('/subscriber/settings')}
              className="flex items-center ml-1 focus:outline-none min-h-[40px] min-w-[40px] justify-center active:scale-95 transition-transform">
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-sm ring-2 ring-card">
                NA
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
            {PRIMARY_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl transition-all duration-200 min-w-[60px] min-h-[44px]
                   ${isActive ? 'text-accent' : 'text-muted hover:bg-dim/50'}`
                }>
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <Icon size={22} className={isActive ? 'transform scale-110 transition-transform' : ''} />
                    </div>
                    <span className={`text-[10px] font-medium tracking-wide ${isActive ? 'text-accent font-semibold' : 'text-muted'}`}>{label}</span>
                  </>
                )}
              </NavLink>
            ))}

            <button
              onClick={() => setMoreOpen(v => !v)}
              className={`relative flex flex-col items-center justify-center gap-1 px-1 py-1.5 rounded-xl transition-all duration-200 min-w-[60px] min-h-[44px]
                ${moreOpen ? 'text-accent' : 'text-muted hover:bg-dim/50'}`}>
              <MoreHorizontal size={22} className={moreOpen ? 'transform scale-110 transition-transform' : ''} />
              <span className={`text-[10px] font-medium tracking-wide ${moreOpen ? 'text-accent font-semibold' : 'text-muted'}`}>More</span>
            </button>
          </div>
        </nav>
      </div>

      {/* ── More bottom sheet ── */}
      {moreOpen && <MoreSheet onClose={() => setMoreOpen(false)} />}

      {/* ── Mobile FAB ── */}
      <div className="lg:hidden fixed bottom-[76px] right-4 z-50 flex flex-col items-end gap-2.5">
        {fabOpen && (
          <div className="flex flex-col items-end gap-2.5 animate-fade-in">
            <FabMenuItem icon={Flag}   label="Flag Inconsistency" onClick={() => { router.push('/subscriber/incidents'); setFabOpen(false); }} />
            <FabMenuItem icon={Share2} label="Share Result"       onClick={() => { router.push('/subscriber/election-results'); setFabOpen(false); }} />
          </div>
        )}
        <button
          onClick={() => setFabOpen(v => !v)}
          className="w-14 h-14 rounded-full text-white flex items-center justify-center transition-all duration-300 active:scale-95"
          style={{
            background: 'var(--accent)',
            boxShadow: '0 6px 24px rgba(22,163,74,0.45)',
            transform: fabOpen ? 'rotate(45deg)' : 'rotate(0deg)',
          }}>
          <Share2 size={24} />
        </button>
      </div>
    </div>
  );
}
