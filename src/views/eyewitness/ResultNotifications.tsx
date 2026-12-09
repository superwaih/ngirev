'use client';

import { useState, useEffect } from 'react';
import {
  Bell, CheckCircle2, AlertTriangle, Megaphone, MessageSquare,
  CheckCheck, RefreshCw, Loader2,
} from 'lucide-react';

/* ─── Types ───────────────────────────────────────────────────────────────── */
export type ApiNotifType = 'broadcast' | 'coordinator' | 'alert' | 'verification';

export interface ApiNotification {
  id: string;
  type: ApiNotifType;
  from: string;
  title: string;
  body: string;
  time: string;
  unread: boolean;
  link?: string;
}

type FetchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; items: ApiNotification[] };

const TYPE_STYLE: Record<ApiNotifType, { icon: React.ElementType; color: string }> = {
  broadcast:    { icon: Megaphone,     color: '#4169E1' },
  coordinator:  { icon: MessageSquare, color: '#16a34a' },
  alert:        { icon: AlertTriangle, color: '#ef4444' },
  verification: { icon: CheckCircle2,  color: '#9333ea' },
};

/* ─── ResultNotifications panel ──────────────────────────────────────────── */
export default function ResultNotifications() {
  const [state, setState] = useState<FetchState>({ status: 'idle' });
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  async function load() {
    setState({ status: 'loading' });
    try {
      const res = await fetch('/api/trusted-results/notifications', {
        credentials: 'include',
      });
      if (res.status === 401) {
        throw new Error('Sign in with an approved eyewitness account to view notifications.');
      }
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(text || `HTTP ${res.status}`);
      }
      const data = await res.json();
      /* Accept { notifications: [...] } or [...] directly */
      const raw: unknown[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.notifications)
        ? data.notifications
        : [];
      setState({ status: 'ok', items: raw as ApiNotification[] });
    } catch (err) {
      setState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Failed to load notifications',
      });
    }
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function markAllRead() {
    if (state.status !== 'ok') return;
    const unreadIds = state.items.filter(n => n.unread && !readIds.has(n.id)).map(n => n.id);
    if (unreadIds.length === 0) return;
    const res = await fetch('/api/trusted-results/notifications', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: unreadIds }),
    });
    if (res.ok) setReadIds(new Set(state.items.map(n => n.id)));
  }

  /* ── Loading ── */
  if (state.status === 'idle' || state.status === 'loading') {
    return (
      <div className="card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={16} className="text-accent" />
          <h3 className="font-display text-base font-bold text-primary">Result Notifications</h3>
        </div>
        <div className="flex items-center justify-center py-6 gap-2 text-muted">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm">Loading notifications…</span>
        </div>
      </div>
    );
  }

  /* ── Error ── */
  if (state.status === 'error') {
    return (
      <div className="card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={16} className="text-accent" />
          <h3 className="font-display text-base font-bold text-primary">Result Notifications</h3>
        </div>
        <div className="rounded-xl bg-red-500/8 border border-red-500/20 p-4 text-center">
          <AlertTriangle size={20} className="mx-auto text-red-500 mb-2" />
          <p className="text-sm text-red-600 dark:text-red-400 font-semibold">Could not load notifications</p>
          <p className="text-xs text-muted mt-1 break-all">{state.message}</p>
          <button
            onClick={() => load()}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline">
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      </div>
    );
  }

  /* ── OK ── */
  const { items } = state;
  const unreadCount = items.filter(n => !readIds.has(n.id) && n.unread).length;

  return (
    <div className="card rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-default">
        <div className="flex items-center gap-2">
          <Bell size={15} className="text-accent" />
          <h3 className="font-display text-base font-bold text-primary">Result Notifications</h3>
          {unreadCount > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-accent/15 text-accent">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline">
            <CheckCheck size={12} /> Mark all read
          </button>
        )}
      </div>

      {/* Empty */}
      {items.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <Bell size={22} className="mx-auto text-muted mb-2 opacity-40" />
          <p className="text-sm text-muted">No notifications yet</p>
          <p className="text-xs text-muted mt-1">Result and report updates will appear here</p>
        </div>
      ) : (
        <div className="divide-y divide-dim max-h-72 overflow-y-auto">
          {items.map(n => {
            const { icon: Icon, color } = TYPE_STYLE[n.type] ?? TYPE_STYLE.broadcast;
            const isUnread = !readIds.has(n.id) && n.unread;
            return (
              <div
                key={n.id}
                className={`flex items-start gap-3 px-5 py-3.5 transition-colors ${isUnread ? 'bg-accent/4' : ''}`}>
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: `${color}18` }}>
                  <Icon size={14} style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wide truncate" style={{ color }}>
                      {n.from}
                    </p>
                    {isUnread && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
                  </div>
                  <p className="text-sm font-semibold text-primary leading-snug mt-0.5 truncate">{n.title}</p>
                  <p className="text-xs text-muted leading-snug mt-0.5 line-clamp-2">{n.body}</p>
                  <p className="text-[10px] text-muted mt-1">{n.time}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
