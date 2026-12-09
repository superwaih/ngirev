'use client';

import { useState } from 'react';
import {
  Camera, MapPin, Clock, CheckCircle2, AlertTriangle, Flag,
  Search, Filter, Grid3X3, List, ChevronDown, Eye,
  Share2, Navigation2, Satellite, Users, ShieldCheck, RefreshCw,
  Image as ImageIcon, Mic, Video, X
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────────────────────────────── */
type Category = 'all' | 'voting' | 'incident' | 'materials' | 'accreditation' | 'closing';
type StatusFilter = 'all' | 'verified' | 'flagged' | 'pending';
type ViewMode = 'grid' | 'list';

interface GpsData {
  location: string;
  address: string;
  lat: number;
  lng: number;
  timestamp: string;
  date: string;
}

interface Report {
  id: string;
  reporter: { name: string; initials: string; pu: string; ward: string; lga: string; state: string; };
  electionType: string;
  category: Exclude<Category, 'all'>;
  status: 'verified' | 'flagged' | 'pending';
  caption: string;
  comment: string;
  gps: GpsData;
  bgGradient: string;
  bgIcon: React.ElementType;
  bgColor: string;
  confirms: number; shares: number;
  timeAgo: string;
}

/* ─── Mock Reports (field evidence submitted BY eyewitnesses) ─────────────── */
const REPORTS: Report[] = [
  {
    id: 'r1',
    reporter: { name: 'Amara Okonkwo', initials: 'AO', pu: 'PU 003', ward: 'Ward 5 – Ikeja North', lga: 'Ikeja LGA', state: 'Lagos State' },
    electionType: 'Presidential',
    category: 'accreditation',
    status: 'verified',
    caption: 'Accreditation in progress at PU 003',
    comment: 'Long queue forming at 7:45 AM. INEC officials and 5 party agents all present. Process moving smoothly.',
    gps: { location: 'Ikeja, Lagos State 🇳🇬', address: 'Ikeja Central School, Lagos', lat: 6.601338, lng: 3.351603, timestamp: '07:48 AM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-amber-800 via-amber-700 to-yellow-600',
    bgIcon: Users, bgColor: '#f59e0b',
    confirms: 12, shares: 3, timeAgo: '2h ago',
  },
  {
    id: 'r2',
    reporter: { name: 'Chukwuemeka Eze', initials: 'CE', pu: 'PU 011', ward: 'Ward 3 – Diobu', lga: 'Port Harcourt LGA', state: 'Rivers State' },
    electionType: 'Gubernatorial',
    category: 'incident',
    status: 'flagged',
    caption: 'Disruption at polling unit gate — security called',
    comment: 'Minor altercation between supporters of two parties at the gate. Security personnel intervened quickly. Situation resolved by 9:15 AM.',
    gps: { location: 'Port Harcourt, Rivers State 🇳🇬', address: 'Diobu Primary School, Port Harcourt', lat: 4.815832, lng: 7.049444, timestamp: '09:12 AM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-red-900 via-red-800 to-rose-700',
    bgIcon: AlertTriangle, bgColor: '#ef4444',
    confirms: 8, shares: 9, timeAgo: '3h ago',
  },
  {
    id: 'r3',
    reporter: { name: 'Fatima Musa', initials: 'FM', pu: 'PU 001', ward: 'Ward 1 – Fagge', lga: 'Kano Municipal LGA', state: 'Kano State' },
    electionType: 'Presidential',
    category: 'voting',
    status: 'verified',
    caption: 'Voting well underway — peaceful atmosphere',
    comment: 'Steady voter turnout at PU 001. Women voting in separate queue. Approximate count: 280 voters by 11 AM.',
    gps: { location: 'Kano Municipal, Kano State 🇳🇬', address: 'Fagge Primary School, Kano', lat: 12.000433, lng: 8.520336, timestamp: '11:04 AM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-green-900 via-green-800 to-emerald-700',
    bgIcon: CheckCircle2, bgColor: '#22c55e',
    confirms: 24, shares: 5, timeAgo: '1h ago',
  },
  {
    id: 'r4',
    reporter: { name: 'Ngozi Adaeze', initials: 'NA', pu: 'PU 004', ward: 'Ward 2 – Garki', lga: 'Abuja Municipal LGA', state: 'FCT Abuja' },
    electionType: 'Senatorial',
    category: 'materials',
    status: 'verified',
    caption: 'BVAS machine operational — all materials received',
    comment: 'BVAS machine confirmed working, ballot boxes sealed, all necessary materials accounted for. PU fully ready before 8 AM.',
    gps: { location: 'Abuja Municipal, FCT 🇳🇬', address: 'Garki Area 1 Primary School, Abuja', lat: 9.057800, lng: 7.491302, timestamp: '07:58 AM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-blue-900 via-blue-800 to-indigo-700',
    bgIcon: ShieldCheck, bgColor: '#4169E1',
    confirms: 18, shares: 2, timeAgo: '4h ago',
  },
  {
    id: 'r5',
    reporter: { name: 'Adewale Bello', initials: 'AB', pu: 'PU 001', ward: 'Ward 1 – Ijaye', lga: 'Abeokuta South LGA', state: 'Ogun State' },
    electionType: 'Gubernatorial',
    category: 'voting',
    status: 'pending',
    caption: 'Voter turnout appearing lower than expected',
    comment: 'Turnout seems lower compared to 2023. Only 95 voters accredited by noon. Unclear if weather or other factors contributing.',
    gps: { location: 'Abeokuta South, Ogun State 🇳🇬', address: 'Ijaye Primary School, Abeokuta', lat: 7.160579, lng: 3.357111, timestamp: '12:17 PM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-purple-900 via-purple-800 to-violet-700',
    bgIcon: Eye, bgColor: '#a855f7',
    confirms: 6, shares: 4, timeAgo: '30m ago',
  },
  {
    id: 'r6',
    reporter: { name: 'Maryam Suleiman', initials: 'MS', pu: 'PU 002', ward: 'Ward 1 – Tudun Wada', lga: 'Kaduna North LGA', state: 'Kaduna State' },
    electionType: 'House of Representatives',
    category: 'closing',
    status: 'verified',
    caption: 'Polls closed — counting underway',
    comment: 'Polls officially closed at 5:30 PM. Ballot boxes sealed in presence of all party agents. Vote counting commencing at PU 002.',
    gps: { location: 'Kaduna North, Kaduna State 🇳🇬', address: 'Tudun Wada Secondary School, Kaduna', lat: 10.526389, lng: 7.441667, timestamp: '05:41 PM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-teal-900 via-teal-800 to-cyan-700',
    bgIcon: Clock, bgColor: '#14b8a6',
    confirms: 31, shares: 7, timeAgo: '15m ago',
  },
  {
    id: 'r7',
    reporter: { name: 'Obi Nwosu', initials: 'ON', pu: 'PU 003', ward: 'Ward 1 – Rumuola', lga: 'Obio-Akpor LGA', state: 'Rivers State' },
    electionType: 'Presidential',
    category: 'incident',
    status: 'flagged',
    caption: 'Ballot box tampering allegation — party agents dispute',
    comment: 'One party agent raised concern about ballot box integrity. INEC official addressed the concern and confirmed box seal is intact. All agents now satisfied.',
    gps: { location: 'Obio-Akpor, Rivers State 🇳🇬', address: 'Rumuola Community Hall, Port Harcourt', lat: 4.841667, lng: 7.025000, timestamp: '02:33 PM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-orange-900 via-orange-800 to-amber-700',
    bgIcon: Flag, bgColor: '#f97316',
    confirms: 15, shares: 18, timeAgo: '45m ago',
  },
  {
    id: 'r8',
    reporter: { name: 'Chidinma Obi', initials: 'CO', pu: 'PU 005', ward: 'Ward 2 – Allen Avenue', lga: 'Ikeja LGA', state: 'Lagos State' },
    electionType: 'Senatorial',
    category: 'accreditation',
    status: 'verified',
    caption: 'BVAS verification working perfectly — no rejection issues',
    comment: 'Smooth accreditation. BVAS machine verified 200+ voters without a single rejection. PVCs all valid.',
    gps: { location: 'Ikeja, Lagos State 🇳🇬', address: 'Allen Avenue Hall A, Lagos', lat: 6.613694, lng: 3.343765, timestamp: '09:55 AM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-sky-900 via-sky-800 to-blue-700',
    bgIcon: Navigation2, bgColor: '#0ea5e9',
    confirms: 20, shares: 1, timeAgo: '2h ago',
  },
];

/* ─── Category config ─────────────────────────────────────────────────── */
const CATEGORIES: { id: Category; label: string; color: string }[] = [
  { id: 'all',           label: 'All Reports', color: '#6b7280' },
  { id: 'voting',        label: 'Voting',       color: '#22c55e' },
  { id: 'accreditation', label: 'Accreditation',color: '#4169E1' },
  { id: 'incident',      label: 'Incidents',    color: '#ef4444' },
  { id: 'materials',     label: 'Materials',    color: '#f59e0b' },
  { id: 'closing',       label: 'Closing',      color: '#14b8a6' },
];

const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'all',      label: 'All' },
  { id: 'verified', label: 'Verified' },
  { id: 'flagged',  label: 'Flagged' },
  { id: 'pending',  label: 'Pending' },
];

/* ─── GPS Overlay (mimics GPS Map Camera watermark) ─────────────────────── */
function GpsOverlay({ gps }: { gps: GpsData }) {
  return (
    <div className="absolute bottom-0 left-0 right-0 flex gap-0"
      style={{ background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(2px)' }}>
      {/* Map thumbnail */}
      <div className="relative shrink-0 w-[90px] h-[90px] sm:w-[100px] sm:h-[100px] overflow-hidden"
        style={{ background: '#2c4a2e' }}>
        {/* Simulated satellite map */}
        <div className="absolute inset-0"
          style={{
            backgroundImage: `
              repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 18px),
              repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 18px)
            `,
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center flex-col gap-0.5">
          <div className="w-14 h-8 rounded-sm opacity-40" style={{ background: '#4a7c4e' }} />
          <div className="w-10 h-5 rounded-sm opacity-30" style={{ background: '#3d6b41' }} />
          <div className="w-8 h-3 rounded-sm opacity-20" style={{ background: '#2d5230' }} />
        </div>
        {/* Pin */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="w-4 h-4 rounded-full border-2 border-white flex items-center justify-center"
              style={{ background: '#ef4444' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-white" />
            </div>
            <div className="w-0.5 h-2 bg-red-500" />
          </div>
        </div>
        {/* Google label */}
        <div className="absolute bottom-1 left-1.5 text-[9px] font-bold text-white opacity-80">Google</div>
        {/* Satellite badge */}
        <div className="absolute top-1 right-1">
          <Satellite size={8} className="text-white opacity-60" />
        </div>
      </div>

      {/* GPS text data */}
      <div className="flex-1 min-w-0 px-2.5 py-2">
        {/* GPS Map Camera branding */}
        <div className="flex items-center justify-end gap-1 mb-1">
          <Camera size={9} className="text-white opacity-60" />
          <span className="text-[9px] text-white opacity-60 font-medium">GPS Map Camera</span>
        </div>
        {/* Location name */}
        <p className="text-white font-bold text-xs sm:text-[13px] leading-tight truncate">{gps.location}</p>
        {/* Address */}
        <p className="text-white/70 text-[10px] leading-snug mt-0.5 line-clamp-1">{gps.address}</p>
        {/* Coordinates */}
        <p className="text-white/60 text-[10px] mt-0.5">
          Lat {gps.lat.toFixed(6)}° Long {gps.lng.toFixed(6)}°
        </p>
        {/* Timestamp */}
        <p className="text-white/60 text-[10px] mt-0.5">{gps.date} {gps.timestamp}</p>
      </div>
    </div>
  );
}

/* ─── Photo Placeholder ────────────────────────────────────────────────── */
function PhotoPlaceholder({ report }: { report: Report }) {
  const Icon = report.bgIcon;
  return (
    <div className={`bg-gradient-to-br ${report.bgGradient} w-full h-full flex items-center justify-center relative overflow-hidden`}>
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `radial-gradient(circle, ${report.bgColor} 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
        }}
      />
      {/* Center icon */}
      <div className="relative z-10 flex flex-col items-center gap-2 opacity-25">
        <Icon size={44} className="text-white" />
        <span className="text-white text-xs font-semibold uppercase tracking-wider">Field Photo</span>
      </div>
      {/* Light leak */}
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-20"
        style={{ background: report.bgColor }} />
    </div>
  );
}

/* ─── Status Badge ─────────────────────────────────────────────────────── */
function StatusBadge({ status }: { status: Report['status'] }) {
  const cfg = {
    verified: { color: 'text-green-700 dark:text-green-400', bg: 'bg-green-500/10 border-green-500/20', icon: CheckCircle2, label: 'Verified' },
    flagged:  { color: 'text-red-600 dark:text-red-400',   bg: 'bg-red-500/10 border-red-500/20',   icon: Flag,         label: 'Flagged' },
    pending:  { color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', icon: Clock,      label: 'Pending' },
  }[status];
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.color} ${cfg.bg}`}>
      <Icon size={9} />
      {cfg.label}
    </span>
  );
}

/* ─── Category Badge ────────────────────────────────────────────────────── */
function CatBadge({ category }: { category: Report['category'] }) {
  const labels: Record<Report['category'], string> = {
    voting: 'Voting', accreditation: 'Accreditation', incident: 'Incident',
    materials: 'Materials', closing: 'Closing',
  };
  const colors: Record<Report['category'], string> = {
    voting: '#22c55e', accreditation: '#4169E1', incident: '#ef4444',
    materials: '#f59e0b', closing: '#14b8a6',
  };
  const c = colors[category];
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold"
      style={{ background: `${c}18`, color: c, border: `1px solid ${c}30` }}>
      {labels[category]}
    </span>
  );
}

/* ─── Election Badge ────────────────────────────────────────────────────── */
function ElectionBadge({ electionType }: { electionType: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
      style={{ background: 'rgba(65,105,225,0.12)', color: '#4169E1', borderColor: 'rgba(65,105,225,0.25)' }}>
      <Flag size={9} />
      {electionType}
    </span>
  );
}

/* ─── Reporter alias (identity protection) ──────────────────────────────── */
function reporterAlias(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return `Reporter #${(h % 9000) + 1000}`;
}

/* ─── Report Card (Grid) ─────────────────────────────────────────────────── */
function ReportCard({ report }: { report: Report }) {
  const [confirmed, setConfirmed] = useState(false);
  const [flagged, setFlagged]     = useState(false);

  return (
    <article className="card overflow-hidden flex flex-col group">
      {/* Photo with GPS overlay (read-only evidence) */}
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-dim shrink-0">
        <PhotoPlaceholder report={report} />
        <GpsOverlay gps={report.gps} />
        {/* Media type indicator */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-white"
          style={{ background: 'rgba(0,0,0,0.55)' }}>
          <Camera size={10} />
          Photo
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-col flex-1 p-4">
        {/* Tags row */}
        <div className="flex items-center gap-2 flex-wrap mb-2.5">
          <CatBadge category={report.category} />
          <StatusBadge status={report.status} />
          <ElectionBadge electionType={report.electionType} />
        </div>

        {/* Caption */}
        <h3 className="text-sm font-bold text-primary leading-snug mb-1.5 line-clamp-2">
          {report.caption}
        </h3>

        {/* Comment */}
        <p className="text-xs text-secondary leading-relaxed line-clamp-2 flex-1">
          {report.comment}
        </p>

        {/* Location + time */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-dim">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin size={11} className="text-muted shrink-0" />
            <span className="text-[11px] text-muted truncate">{report.reporter.pu} · {report.reporter.lga}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Clock size={10} className="text-muted" />
            <span className="text-[11px] text-muted">{report.timeAgo}</span>
          </div>
        </div>

        {/* Eyewitness author + viewer actions */}
        <div className="flex items-center gap-2 mt-3">
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-white shrink-0">
            <ShieldCheck size={13} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-primary truncate">{reporterAlias(report.reporter.name)}</p>
            <p className="text-[10px] text-muted truncate">Identity protected · {report.reporter.ward}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setConfirmed(v => !v)}
              title="Confirm this evidence"
              className={`flex items-center gap-1 text-[11px] font-semibold transition-colors ${confirmed ? 'text-accent' : 'text-muted hover:text-primary'}`}
            >
              <CheckCircle2 size={13} className={confirmed ? 'fill-accent' : ''} />
              {report.confirms + (confirmed ? 1 : 0)}
            </button>
            <button title="Share report"
              className="flex items-center gap-1 text-[11px] text-muted hover:text-primary transition-colors">
              <Share2 size={13} />
              {report.shares}
            </button>
            <button
              onClick={() => setFlagged(v => !v)}
              title="Flag inconsistency"
              className={`flex items-center gap-1 text-[11px] font-semibold transition-colors ${flagged ? 'text-red-500' : 'text-muted hover:text-primary'}`}
            >
              <Flag size={13} className={flagged ? 'fill-red-500' : ''} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ─── Report Row (List view) ────────────────────────────────────────────── */
function ReportRow({ report }: { report: Report }) {
  const [expanded, setExpanded]   = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [flagged, setFlagged]     = useState(false);

  return (
    <article className="card overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-start gap-3 sm:gap-4 p-4 text-left hover:bg-dim transition-colors"
      >
        {/* Thumbnail */}
        <div className="relative w-20 h-16 sm:w-24 sm:h-20 rounded-xl overflow-hidden shrink-0">
          <PhotoPlaceholder report={report} />
          {/* Mini GPS badge */}
          <div className="absolute bottom-0 left-0 right-0 px-1 py-0.5 flex items-center gap-0.5"
            style={{ background: 'rgba(0,0,0,0.75)' }}>
            <Navigation2 size={7} className="text-white" />
            <span className="text-white text-[8px] truncate">{report.gps.lat.toFixed(3)}°</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <CatBadge category={report.category} />
            <StatusBadge status={report.status} />
            <ElectionBadge electionType={report.electionType} />
            <span className="text-[10px] text-muted ml-auto">{report.timeAgo}</span>
          </div>
          <h3 className="text-sm font-bold text-primary leading-snug line-clamp-1 mb-0.5">{report.caption}</h3>
          <p className="text-xs text-muted line-clamp-1">{report.comment}</p>
          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center gap-1">
              <MapPin size={10} className="text-muted" />
              <span className="text-[10px] text-muted">{report.reporter.pu} · {report.reporter.lga}</span>
            </div>
          </div>
        </div>

        <ChevronDown size={16} className={`text-muted shrink-0 transition-transform mt-1 ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {/* Expanded GPS + full info */}
      {expanded && (
        <div className="border-t border-dim px-4 pb-4 pt-3 bg-dim">
          {/* Full GPS strip */}
          <div className="flex gap-3 p-3 rounded-xl mb-3"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            {/* Map thumb */}
            <div className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0"
              style={{ background: '#2c4a2e' }}>
              <div className="absolute inset-0 flex items-center justify-center flex-col gap-0.5">
                <div className="w-10 h-5 rounded opacity-40" style={{ background: '#4a7c4e' }} />
                <div className="w-7 h-3 rounded opacity-30" style={{ background: '#3d6b41' }} />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full border border-white flex items-center justify-center" style={{ background: '#ef4444' }}>
                    <div className="w-1 h-1 rounded-full bg-white" />
                  </div>
                  <div className="w-px h-1.5 bg-red-500" />
                </div>
              </div>
              <div className="absolute bottom-0.5 left-1 text-[7px] font-bold text-white opacity-70">Google</div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 mb-0.5">
                <Camera size={9} className="text-muted" />
                <span className="text-[9px] text-muted font-medium">GPS Map Camera</span>
              </div>
              <p className="text-xs font-bold text-primary leading-tight">{report.gps.location}</p>
              <p className="text-[10px] text-muted mt-0.5">{report.gps.address}</p>
              <p className="text-[10px] text-muted">Lat {report.gps.lat.toFixed(6)}° Long {report.gps.lng.toFixed(6)}°</p>
              <p className="text-[10px] text-muted">{report.gps.date} · {report.gps.timestamp}</p>
            </div>
          </div>

          {/* Full comment */}
          <p className="text-sm text-secondary leading-relaxed mb-3">{report.comment}</p>

          {/* Eyewitness author + viewer actions */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-white shrink-0"><ShieldCheck size={13} /></div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-primary">{reporterAlias(report.reporter.name)}</p>
              <p className="text-[10px] text-muted">Identity protected · {report.reporter.ward} · {report.reporter.state}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => setConfirmed(v => !v)} title="Confirm this evidence"
                className={`flex items-center gap-1 text-xs font-semibold transition-colors ${confirmed ? 'text-accent' : 'text-muted'}`}>
                <CheckCircle2 size={13} /> {report.confirms + (confirmed ? 1 : 0)}
              </button>
              <button title="Share report" className="flex items-center gap-1 text-xs text-muted hover:text-primary">
                <Share2 size={13} /> {report.shares}
              </button>
              <button onClick={() => setFlagged(v => !v)} title="Flag inconsistency"
                className={`flex items-center gap-1 text-xs font-semibold transition-colors ${flagged ? 'text-red-500' : 'text-muted hover:text-primary'}`}>
                <Flag size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export default function SubscriberReports() {
  const [statusFilter, setStatusFilter]     = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<Category>('all');
  const [viewMode, setViewMode]             = useState<ViewMode>('grid');
  const [search, setSearch]                 = useState('');
  const [sortOpen, setSortOpen]             = useState(false);

  // Location cascade filters
  const [locState, setLocState] = useState('');
  const [locLGA,   setLocLGA]   = useState('');
  const [locWard,  setLocWard]  = useState('');
  const [locPU,    setLocPU]    = useState('');

  // Derive unique location options from reports
  const allStates = [...new Set(REPORTS.map(r => r.reporter.state))].sort();
  const lgaOptions = locState
    ? [...new Set(REPORTS.filter(r => r.reporter.state === locState).map(r => r.reporter.lga))].sort()
    : [];
  const wardOptions = locLGA
    ? [...new Set(REPORTS.filter(r => r.reporter.lga === locLGA).map(r => r.reporter.ward))].sort()
    : [];
  const puOptions = locWard
    ? [...new Set(REPORTS.filter(r => r.reporter.ward === locWard).map(r => r.reporter.pu))].sort()
    : [];

  const hasLocFilter = !!(locState || locLGA || locWard || locPU);

  function clearLocFilters() { setLocState(''); setLocLGA(''); setLocWard(''); setLocPU(''); }

  const totalReports  = REPORTS.length;
  const verifiedCount = REPORTS.filter(r => r.status === 'verified').length;
  const flaggedCount  = REPORTS.filter(r => r.status === 'flagged').length;
  const pendingCount  = REPORTS.filter(r => r.status === 'pending').length;

  const filtered = REPORTS.filter(r => {
    if (statusFilter === 'verified' && r.status !== 'verified') return false;
    if (statusFilter === 'flagged'  && r.status !== 'flagged')  return false;
    if (statusFilter === 'pending'  && r.status !== 'pending')  return false;
    if (categoryFilter !== 'all'    && r.category !== categoryFilter) return false;
    if (locState && r.reporter.state !== locState) return false;
    if (locLGA   && r.reporter.lga   !== locLGA)   return false;
    if (locWard  && r.reporter.ward  !== locWard)  return false;
    if (locPU    && r.reporter.pu    !== locPU)    return false;
    if (search) {
      const q = search.toLowerCase();
      if (!r.caption.toLowerCase().includes(q) && !r.comment.toLowerCase().includes(q) && !r.reporter.lga.toLowerCase().includes(q) && !r.reporter.name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1200px] mx-auto">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-8 h-8 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
              <Eye size={15} style={{ color: 'var(--accent)' }} />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>Field Evidence</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-primary tracking-tight">Eyewitness Reports</h1>
          <p className="text-sm text-muted mt-1">Browse GPS-verified field evidence submitted by eyewitnesses — confirm, share, or flag inconsistencies</p>
        </div>

        {/* Live indicator */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl card">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-bold text-green-600 dark:text-green-400">Live Updates</span>
          <RefreshCw size={12} className="text-muted" />
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total Reports', value: totalReports, icon: ImageIcon, color: 'text-primary', accent: '#6b7280' },
          { label: 'Verified',      value: verifiedCount, icon: CheckCircle2, color: 'text-green-600 dark:text-green-400', accent: '#22c55e' },
          { label: 'Flagged',       value: flaggedCount,  icon: Flag, color: 'text-red-600 dark:text-red-400', accent: '#ef4444' },
          { label: 'Pending Review',value: pendingCount,  icon: Clock, color: 'text-amber-600 dark:text-amber-400', accent: '#f59e0b' },
        ].map(stat => (
          <div key={stat.label} className="card p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: `${stat.accent}15`, border: `1px solid ${stat.accent}25` }}>
              <stat.icon size={16} style={{ color: stat.accent }} />
            </div>
            <div>
              <p className="text-[10px] text-muted font-bold uppercase tracking-wider">{stat.label}</p>
              <p className={`text-xl font-black ${stat.color}`}>{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filter bar ── */}
      <div className="card p-3 sm:p-4 mb-4 space-y-3">
        {/* Search + view toggle + sort */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search evidence, eyewitnesses, locations…"
              className="input-field text-xs sm:text-sm py-2 pl-9 w-full"
            />
          </div>
          {/* View toggle */}
          <div className="flex rounded-lg overflow-hidden border border-dim shrink-0">
            <button onClick={() => setViewMode('grid')}
              className={`px-2.5 py-2 transition-colors ${viewMode === 'grid' ? 'bg-accent text-white' : 'text-muted hover:text-primary'}`}>
              <Grid3X3 size={15} />
            </button>
            <button onClick={() => setViewMode('list')}
              className={`px-2.5 py-2 transition-colors ${viewMode === 'list' ? 'bg-accent text-white' : 'text-muted hover:text-primary'}`}>
              <List size={15} />
            </button>
          </div>
          {/* Sort */}
          <div className="relative">
            <button onClick={() => setSortOpen(v => !v)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dim text-xs font-semibold text-secondary hover:text-primary hover:bg-dim transition-colors shrink-0">
              <Filter size={13} />
              <span className="hidden sm:inline">Sort</span>
              <ChevronDown size={12} />
            </button>
            {sortOpen && (
              <div className="absolute right-0 top-full mt-1.5 bg-card border border-default rounded-xl shadow-card z-20 w-36 py-1 text-xs">
                {['Latest First', 'By Location', 'By Category', 'Most Confirmed'].map(o => (
                  <button key={o} onClick={() => setSortOpen(false)}
                    className="w-full text-left px-3 py-2 text-secondary hover:bg-dim hover:text-primary transition-colors">
                    {o}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Status tabs */}
        <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto touch-scroll scrollbar-hide pb-2 -mb-2">
          {STATUS_TABS.map(t => (
            <button key={t.id} onClick={() => setStatusFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
                statusFilter === t.id
                  ? 'bg-accent text-white shadow-sm'
                  : 'text-muted hover:text-primary hover:bg-dim'
              }`}>
              {t.label}
              {t.id === 'flagged' && flaggedCount > 0 && (
                <span className={`ml-1.5 px-1 rounded text-[9px] ${statusFilter === t.id ? 'bg-white/20' : 'bg-red-500 text-white'}`}>
                  {flaggedCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Location cascade filters */}
        <div className="pt-1 border-t border-dim">
          <div className="flex items-center gap-2 mb-2">
            <MapPin size={12} style={{ color: 'var(--accent)' }} />
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Filter by Location</span>
            {hasLocFilter && (
              <button onClick={clearLocFilters}
                className="ml-auto flex items-center gap-1 text-[10px] font-bold text-red-500 hover:text-red-600 transition-colors">
                <X size={10} /> Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* State */}
            <div className="relative">
              <select value={locState}
                onChange={e => { setLocState(e.target.value); setLocLGA(''); setLocWard(''); setLocPU(''); }}
                className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
                <option value="">All States</option>
                {allStates.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            </div>
            {/* LGA */}
            <div className={`relative transition-opacity ${locState ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <select value={locLGA}
                onChange={e => { setLocLGA(e.target.value); setLocWard(''); setLocPU(''); }}
                className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
                <option value="">{locState ? 'All LGAs' : 'Select State first'}</option>
                {lgaOptions.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            </div>
            {/* Ward */}
            <div className={`relative transition-opacity ${locLGA ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <select value={locWard}
                onChange={e => { setLocWard(e.target.value); setLocPU(''); }}
                className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
                <option value="">{locLGA ? 'All Wards' : 'Select LGA first'}</option>
                {wardOptions.map(w => <option key={w} value={w}>{w}</option>)}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            </div>
            {/* PU */}
            <div className={`relative transition-opacity ${locWard ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <select value={locPU}
                onChange={e => setLocPU(e.target.value)}
                className="input-field text-xs py-2 pr-7 appearance-none cursor-pointer w-full">
                <option value="">{locWard ? 'All PUs' : 'Select Ward first'}</option>
                {puOptions.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            </div>
          </div>
          {/* Active location breadcrumb */}
          {hasLocFilter && (
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <MapPin size={10} style={{ color: 'var(--accent)' }} />
              {[locState, locLGA, locWard, locPU].filter(Boolean).map((v, i) => (
                <span key={i} className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ background: 'color-mix(in srgb, var(--accent) 12%, transparent)', color: 'var(--accent)' }}>
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Category chips */}
        <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto touch-scroll scrollbar-hide pb-2 -mb-2 mt-2">
          {CATEGORIES.map(c => (
            <button key={c.id} onClick={() => setCategoryFilter(c.id)}
              className="px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border whitespace-nowrap shrink-0"
              style={
                categoryFilter === c.id
                  ? { background: c.color, color: '#fff', borderColor: c.color }
                  : { background: `${c.color}12`, color: c.color, borderColor: `${c.color}30` }
              }>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Results count ── */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted">
          <span className="font-bold text-primary">{filtered.length}</span> report{filtered.length !== 1 ? 's' : ''} found
        </p>
        <div className="flex items-center gap-2 text-xs text-muted">
          <Mic size={11} />
          <Video size={11} />
          <ImageIcon size={11} className="text-accent" />
          <span>Photo reports only</span>
        </div>
      </div>

      {/* ── Feed ── */}
      {filtered.length === 0 ? (
        <div className="card p-12 flex flex-col items-center justify-center text-center">
          <Eye size={40} className="text-muted mb-4 opacity-40" />
          <p className="font-bold text-primary mb-1">No reports found</p>
          <p className="text-sm text-muted">Try adjusting your filters or search query</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(r => <ReportCard key={r.id} report={r} />)}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => <ReportRow key={r.id} report={r} />)}
        </div>
      )}

      {/* ── Supporter CTA ── */}
      <div className="mt-8 rounded-2xl border-2 border-dashed border-dim p-8 flex flex-col sm:flex-row items-center justify-between gap-4"
        style={{ background: 'color-mix(in srgb, var(--accent) 4%, transparent)' }}>
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
            <ShieldCheck size={22} style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <p className="font-display font-bold text-primary">Support verified eyewitness reporting</p>
            <p className="text-sm text-muted mt-0.5">Confirm authentic evidence, share verified reports to your network, and flag any inconsistencies you spot in the collation.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button className="btn-secondary px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap inline-flex items-center gap-2">
            <Flag size={15} /> Flag Issue
          </button>
          <button className="px-6 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap inline-flex items-center gap-2"
            style={{ background: 'var(--accent)', color: '#fff' }}>
            <Share2 size={15} /> Share Reports
          </button>
        </div>
      </div>
    </div>
  );
}
