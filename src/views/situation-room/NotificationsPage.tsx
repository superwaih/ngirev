'use client';

import { useState } from 'react';
import { Bell, Search, Filter, MoreVertical, Archive, CheckCheck, CheckCircle2, AlertTriangle, Info, Clock, ArrowRight } from 'lucide-react';

type NotifSeverity = 'urgent' | 'action-required' | 'info' | 'success';

interface Notif {
  id: string;
  title: string;
  message: string;
  time: string;
  severity: NotifSeverity;
  unread: boolean;
  source: string;
}

const DEMO_NOTIFS: Notif[] = [
  { id: '1', title: 'Critical Agent Shortage', message: 'Kano state reporting less than 70% agent availability across 4 LGAs. Backup reserves must be deployed immediately.', time: '10 mins ago', severity: 'urgent', unread: true, source: 'System Alert' },
  { id: '2', title: 'SITREP Verification Needed', message: 'Rivers state coordinator has submitted the mid-day situation report. Requires National approval.', time: '25 mins ago', severity: 'action-required', unread: true, source: 'Rivers Command' },
  { id: '3', title: 'BVAS Deployment Update', message: 'INEC confirms 98% BVAS deployment success in South-West region.', time: '1 hr ago', severity: 'info', unread: false, source: 'Monitoring Desk' },
  { id: '4', title: 'Security Incident Escalated', message: 'Voter intimidation reported at PU 014, Aba North. State security forces have been notified.', time: '2 hrs ago', severity: 'urgent', unread: false, source: 'Abia Command' },
  { id: '5', title: 'All Lagos Agents Active', message: 'Lagos state command has confirmed 100% agent check-in. Excellent coverage.', time: '3 hrs ago', severity: 'success', unread: false, source: 'Lagos Command' },
  { id: '6', title: 'Pending Legal Review', message: '3 Form EC8A uploads from Delta state flagged for irregularities. Awaiting legal team review.', time: '4 hrs ago', severity: 'action-required', unread: false, source: 'Verification Desk' },
];

export default function NotificationsPage() {
  const [notifs, setNotifs] = useState(DEMO_NOTIFS);
  const [filter, setFilter] = useState<'all' | 'unread' | 'urgent' | 'action-required'>('all');

  const stats = {
    total: notifs.length,
    unread: notifs.filter(n => n.unread).length,
    urgent: notifs.filter(n => n.severity === 'urgent').length,
    action: notifs.filter(n => n.severity === 'action-required').length,
  };

  const filteredNotifs = notifs.filter(n => {
    if (filter === 'unread') return n.unread;
    if (filter === 'urgent') return n.severity === 'urgent';
    if (filter === 'action-required') return n.severity === 'action-required';
    return true;
  });

  const markAllRead = () => {
    setNotifs(notifs.map(n => ({ ...n, unread: false })));
  };

  const markRead = (id: string) => {
    setNotifs(notifs.map(n => n.id === id ? { ...n, unread: false } : n));
  };

  const deleteNotif = (id: string) => {
    setNotifs(notifs.filter(n => n.id !== id));
  };

  const getSeverityStyle = (severity: NotifSeverity) => {
    switch (severity) {
      case 'urgent': return { icon: AlertTriangle, color: 'text-rose-500', bg: 'bg-rose-500/10' };
      case 'action-required': return { icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' };
      case 'success': return { icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
      default: return { icon: Info, color: 'text-blue-500', bg: 'bg-blue-500/10' };
    }
  };

  return (
    <div className="bg-page min-h-screen">
      <main className="section-wrapper py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight flex items-center gap-3">
              Notifications <span className="bg-rose-500 text-white text-sm px-2.5 py-0.5 rounded-full">{stats.unread}</span>
            </h1>
            <p className="text-sm text-secondary mt-1.5">Manage alerts and command center updates</p>
          </div>
          <button 
            onClick={markAllRead}
            className="inline-flex items-center gap-2 rounded-xl bg-surface border border-default px-4 py-2 text-sm font-bold text-primary hover:bg-dim transition-colors self-start sm:self-auto">
            <CheckCheck size={16} className="text-muted" /> Mark all as read
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Total Alerts', val: stats.total, color: 'text-primary' },
            { label: 'Unread', val: stats.unread, color: 'text-blue-500' },
            { label: 'Urgent', val: stats.urgent, color: 'text-rose-500' },
            { label: 'Action Required', val: stats.action, color: 'text-amber-500' },
          ].map(s => (
            <div key={s.label} className="card rounded-2xl p-4 flex flex-col justify-center">
              <p className={`font-data text-2xl font-black leading-none ${s.color}`}>{s.val}</p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted mt-2">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="card rounded-2xl overflow-hidden flex flex-col">
          {/* Filters */}
          <div className="px-5 py-4 border-b border-default bg-surface flex items-center gap-2 overflow-x-auto hide-scrollbar">
            <Filter size={16} className="text-muted shrink-0 mr-2" />
            {(['all', 'unread', 'urgent', 'action-required'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  filter === f ? 'bg-primary text-page' : 'bg-dim text-secondary hover:text-primary hover:bg-default'
                }`}>
                {f === 'action-required' ? 'Action Required' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          {/* List */}
          <div className="divide-y divide-[var(--border-dim)] bg-card">
            {filteredNotifs.length === 0 ? (
              <div className="p-12 text-center text-muted">
                <Bell size={32} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">No notifications found.</p>
              </div>
            ) : (
              filteredNotifs.map(n => {
                const style = getSeverityStyle(n.severity);
                return (
                  <div key={n.id} className={`p-5 flex items-start gap-4 transition-colors hover:bg-dim/40 ${n.unread ? 'bg-blue-500/[0.02]' : ''}`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${style.bg}`}>
                      <style.icon size={18} className={style.color} />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <div className="flex items-center gap-2">
                          {n.unread && <span className="w-2 h-2 rounded-full bg-blue-500" />}
                          <p className={`text-sm font-bold ${n.unread ? 'text-primary' : 'text-secondary'}`}>{n.title}</p>
                        </div>
                        <p className="text-xs text-muted font-data whitespace-nowrap">{n.time}</p>
                      </div>
                      
                      <p className="text-sm text-secondary leading-relaxed max-w-3xl mb-3">
                        {n.message}
                      </p>

                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted bg-surface px-2 py-1 rounded border border-default">
                          Source: {n.source}
                        </span>

                        <div className="flex items-center gap-2">
                          {n.severity === 'action-required' && (
                            <button className="flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-700 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg transition-colors">
                              Take Action <ArrowRight size={12} />
                            </button>
                          )}
                          <div className="flex items-center gap-1 ml-2 border-l border-dim pl-2">
                            {n.unread && (
                              <button onClick={() => markRead(n.id)} className="p-1.5 text-muted hover:text-primary hover:bg-dim rounded-md" title="Mark as read">
                                <CheckCheck size={14} />
                              </button>
                            )}
                            <button onClick={() => deleteNotif(n.id)} className="p-1.5 text-muted hover:text-rose-500 hover:bg-rose-500/10 rounded-md" title="Delete">
                              <Archive size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
