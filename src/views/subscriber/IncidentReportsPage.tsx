'use client';

import { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle, Camera, Clock, ChevronDown, MapPin,
  CheckCircle2, Eye, XCircle, Hourglass, Flag, Navigation2,
  Satellite, ThumbsUp, MessageCircle, ExternalLink,
  RotateCcw, Grid3X3, List, Search, BookOpen, UserCheck,
  Upload, FileText, X, Paperclip, ShieldCheck, Plus, Info
} from 'lucide-react';

/* ─── Types ─────────────────────────────────────────────────────────────── */
type ReviewStatus = 'under_review' | 'verified' | 'dismissed';

interface Evidence {
  id: string; name: string; size: number; type: string; url: string; isImage: boolean;
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function fileExt(name: string) {
  const parts = name.split('.');
  return parts.length > 1 ? parts.pop()!.toUpperCase() : 'FILE';
}

interface GpsData {
  location: string; address: string;
  lat: number; lng: number; timestamp: string; date: string;
}

interface AreaIncident {
  id: string; type: string; severity: 'low' | 'medium' | 'high';
  electionType: string;
  caption: string; description: string;
  status: ReviewStatus; dismissReason?: string;
  source: string;
  timeAgo: string;
  gps: GpsData;
  bgGradient: string; bgIcon: React.ElementType; bgColor: string;
  likes: number; comments: number;
}

/* ─── Data ───────────────────────────────────────────────────────────────── */
const INCIDENT_TYPES = [
  'Collation Mismatch', 'Result Sheet Discrepancy', 'Vote Total Inconsistency',
  'Voter Intimidation', 'Ballot Stuffing', 'Late Opening of PU',
  'Violence or Disruption', 'Other',
];

/* ─── Election context options ────────────────────────────────────────────── */
const ELECTION_TYPES = [
  'Presidential Election',
  'Gubernatorial Election',
  'Senate Election',
  'House of Rep Election',
  'State House of Rep Election',
];

// 36 states of Nigeria + the FCT
const NIGERIAN_STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue',
  'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara',
  'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau',
  'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara', 'FCT (Abuja)',
];

const AREA_INCIDENTS: AreaIncident[] = [
  {
    id: 'FLG-0041', type: 'Collation Mismatch', severity: 'medium',
    electionType: 'Gubernatorial',
    caption: 'PU 011 figures differ from ward collation sheet',
    description: 'The PDP score announced at PU 011 (142 votes) does not match the figure recorded on the Ward 5 collation sheet (124 votes). Flagged for the moderation team to cross-check against the EC8A result sheet.',
    status: 'under_review',
    source: 'Flagged by you',
    timeAgo: '1h ago',
    gps: { location: 'Ikeja, Lagos State 🇳🇬', address: 'St. Mary Primary School, PU 011, Ikeja', lat: 6.601338, lng: 3.351603, timestamp: '03:18 PM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-red-900 via-red-800 to-rose-700', bgIcon: Flag, bgColor: '#ef4444',
    likes: 0, comments: 0,
  },
  {
    id: 'INC-0037', type: 'Violence or Disruption', severity: 'medium',
    electionType: 'Presidential',
    caption: 'Party agent altercation at PU 003 gate — resolved',
    description: 'Minor altercation between APC and LP supporters at the polling unit gate. Security personnel intervened promptly. Situation fully resolved by 9:25 AM. Reported by an eyewitness reporter and confirmed by moderators.',
    status: 'verified',
    source: 'Eyewitness reporter',
    timeAgo: '3h ago',
    gps: { location: 'Ikeja, Lagos State 🇳🇬', address: 'Ikeja Central School, PU 003, Lagos', lat: 6.601338, lng: 3.351603, timestamp: '08:47 AM GMT+01:00', date: 'Saturday, 07/06/2025' },
    bgGradient: 'from-orange-900 via-orange-800 to-amber-700', bgIcon: AlertTriangle, bgColor: '#f97316',
    likes: 8, comments: 3,
  },
  {
    id: 'FLG-0031', type: 'Vote Total Inconsistency', severity: 'low',
    electionType: 'Senatorial',
    caption: 'Announced total exceeds accredited voters at PU 007',
    description: 'Total votes announced at PU 007 (318) appears higher than the accredited voter count shown on the BVAS summary (296). Flagged so moderators can request the EC8A sheet for verification.',
    status: 'dismissed',
    dismissReason: 'After review of the EC8A result sheet, the accredited figure was 322 — the earlier BVAS summary was a partial count. No inconsistency confirmed. Re-flag if you have the official sheet showing otherwise.',
    source: 'Flagged by you',
    timeAgo: '1 day ago',
    gps: { location: 'Ikeja, Lagos State 🇳🇬', address: 'Community Town Hall, PU 007, Ikeja', lat: 6.601338, lng: 3.351603, timestamp: '04:06 PM GMT+01:00', date: 'Friday, 06/06/2025' },
    bgGradient: 'from-slate-800 via-slate-700 to-zinc-600', bgIcon: Flag, bgColor: '#6b7280',
    likes: 0, comments: 1,
  },
  {
    id: 'INC-0028', type: 'Late Opening of PU', severity: 'low',
    electionType: 'House of Representatives',
    caption: 'PU 015 opened 45 minutes behind schedule',
    description: 'Materials did not arrive with the initial batch. INEC supervisor was notified and a runner dispatched. Voting commenced at 8:45 AM, 45 minutes behind schedule. Reported by an eyewitness and verified by moderators.',
    status: 'verified',
    source: 'Eyewitness reporter',
    timeAgo: '3 days ago',
    gps: { location: 'Ikeja, Lagos State 🇳🇬', address: 'Grammar School Annex, PU 015, Ikeja', lat: 6.601338, lng: 3.351603, timestamp: '07:52 AM GMT+01:00', date: 'Wednesday, 04/06/2025' },
    bgGradient: 'from-yellow-900 via-yellow-800 to-amber-700', bgIcon: Clock, bgColor: '#eab308',
    likes: 5, comments: 2,
  },
];

/* ─── Status Config ─────────────────────────────────────────────────────── */
const STATUS_CFG: Record<ReviewStatus, {
  label: string; sublabel: string; icon: React.ElementType;
  color: string; bg: string; border: string;
}> = {
  under_review: {
    label: 'Under Review', sublabel: 'Awaiting moderator review',
    icon: Hourglass, color: '#d97706',
    bg: 'bg-amber-500/10', border: 'border-amber-500/20',
  },
  verified: {
    label: 'Verified', sublabel: 'Confirmed & published',
    icon: CheckCircle2, color: '#16a34a',
    bg: 'bg-green-500/10', border: 'border-green-500/20',
  },
  dismissed: {
    label: 'Dismissed', sublabel: 'See reason below',
    icon: XCircle, color: '#dc2626',
    bg: 'bg-red-500/10', border: 'border-red-500/20',
  },
};

const SEVERITY_CFG = {
  low:    { label: 'Low',    color: '#3b82f6', bg: 'bg-blue-500/10' },
  medium: { label: 'Medium', color: '#f59e0b', bg: 'bg-amber-500/10' },
  high:   { label: 'High',   color: '#ef4444', bg: 'bg-red-500/10' },
};

/* ─── GPS Overlay (read-only evidence) ───────────────────────────────────── */
function GpsOverlay({ gps }: { gps: GpsData }) {
  return (
    <div className="absolute bottom-0 left-0 right-0 flex gap-0"
      style={{ background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(2px)' }}>
      {/* Map thumbnail */}
      <div className="relative shrink-0 w-[90px] h-[90px] overflow-hidden" style={{ background: '#2c4a2e' }}>
        <div className="absolute inset-0" style={{
          backgroundImage: `repeating-linear-gradient(0deg,rgba(255,255,255,0.04) 0,rgba(255,255,255,0.04) 1px,transparent 1px,transparent 18px),repeating-linear-gradient(90deg,rgba(255,255,255,0.04) 0,rgba(255,255,255,0.04) 1px,transparent 1px,transparent 18px)`,
        }} />
        <div className="absolute inset-0 flex items-center justify-center flex-col gap-0.5">
          <div className="w-14 h-8 rounded-sm opacity-40" style={{ background: '#4a7c4e' }} />
          <div className="w-10 h-5 rounded-sm opacity-30" style={{ background: '#3d6b41' }} />
          <div className="w-8 h-3 rounded-sm opacity-20" style={{ background: '#2d5230' }} />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center">
            <div className="w-4 h-4 rounded-full border-2 border-white flex items-center justify-center" style={{ background: '#ef4444' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-white" />
            </div>
            <div className="w-0.5 h-2 bg-red-500" />
          </div>
        </div>
        <div className="absolute bottom-1 left-1.5 text-[9px] font-bold text-white opacity-80">Google</div>
        <div className="absolute top-1 right-1"><Satellite size={8} className="text-white opacity-60" /></div>
      </div>
      {/* GPS text */}
      <div className="flex-1 min-w-0 px-2.5 py-2">
        <div className="flex items-center justify-end gap-1 mb-1">
          <Camera size={9} className="text-white opacity-60" />
          <span className="text-[9px] text-white opacity-60 font-medium">GPS Map Camera</span>
        </div>
        <p className="text-white font-bold text-xs sm:text-[13px] leading-tight truncate">{gps.location}</p>
        <p className="text-white/70 text-[10px] leading-snug mt-0.5 line-clamp-1">{gps.address}</p>
        <p className="text-white/60 text-[10px] mt-0.5">Lat {gps.lat.toFixed(6)}° Long {gps.lng.toFixed(6)}°</p>
        <p className="text-white/60 text-[10px] mt-0.5">{gps.date} {gps.timestamp}</p>
      </div>
    </div>
  );
}

/* ─── Photo Placeholder (read-only thumbnail) ────────────────────────────── */
function PhotoPlaceholder({ item }: { item: AreaIncident }) {
  const Icon = item.bgIcon;
  return (
    <div className={`bg-gradient-to-br ${item.bgGradient} w-full h-full flex items-center justify-center relative overflow-hidden`}>
      <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `radial-gradient(circle, ${item.bgColor} 1px, transparent 1px)`, backgroundSize: '20px 20px' }} />
      <div className="relative z-10 flex flex-col items-center gap-2 opacity-25">
        <Icon size={44} className="text-white" />
        <span className="text-white text-xs font-semibold uppercase tracking-wider">Field Evidence</span>
      </div>
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl opacity-20" style={{ background: item.bgColor }} />
    </div>
  );
}

/* ─── Incident Card (Grid) ───────────────────────────────────────────────── */
function ElectionBadge({ electionType }: { electionType: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
      style={{ background: 'rgba(65,105,225,0.12)', color: '#4169E1', borderColor: 'rgba(65,105,225,0.25)' }}>
      <Flag size={9} />
      {electionType}
    </span>
  );
}

function IncidentCard({ item }: { item: AreaIncident }) {
  const statusCfg = STATUS_CFG[item.status];
  const sevCfg    = SEVERITY_CFG[item.severity];
  const StatusIcon = statusCfg.icon;

  return (
    <article className="card overflow-hidden flex flex-col">
      {/* Evidence (read-only) */}
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-dim shrink-0">
        <PhotoPlaceholder item={item} />
        <GpsOverlay gps={item.gps} />
        {/* Evidence badge */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-white" style={{ background: 'rgba(0,0,0,0.55)' }}>
          <Camera size={10} /> Evidence
        </div>
        {/* Severity badge */}
        <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded-lg text-[10px] font-bold"
          style={{ background: `${sevCfg.color}cc`, color: '#fff' }}>
          {sevCfg.label}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4">
        {/* Status + ID row */}
        <div className="flex items-center gap-2 flex-wrap mb-2.5">
          <span className="text-[10px] font-bold text-muted font-mono">{item.id}</span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.border}`}
            style={{ color: statusCfg.color }}>
            <StatusIcon size={9} /> {statusCfg.label}
          </span>
          <ElectionBadge electionType={item.electionType} />
        </div>

        {/* Type + Caption */}
        <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: item.bgColor }}>{item.type}</p>
        <h3 className="text-sm font-bold text-primary leading-snug mb-1.5 line-clamp-2">{item.caption}</h3>
        <p className="text-xs text-secondary leading-relaxed line-clamp-2 flex-1">{item.description}</p>

        {/* Dismissed notice */}
        {item.status === 'dismissed' && item.dismissReason && (
          <div className="mt-3 p-2.5 rounded-lg border border-red-500/20 bg-red-500/5">
            <p className="text-[10px] font-bold text-red-600 dark:text-red-400 mb-0.5 flex items-center gap-1">
              <XCircle size={9} /> Dismissed
            </p>
            <p className="text-[11px] text-red-600/80 dark:text-red-300/80 leading-snug">{item.dismissReason}</p>
          </div>
        )}

        {/* Verified: link to public page */}
        {item.status === 'verified' && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold text-green-600 dark:text-green-400">
            <CheckCircle2 size={11} />
            Published to Eyewitness Reports
            <ExternalLink size={10} />
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-dim">
          <div className="flex items-center gap-1.5 min-w-0">
            <Eye size={11} className="text-muted shrink-0" />
            <span className="text-[11px] text-muted truncate">{item.source}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <Clock size={10} className="text-muted" />
            <span className="text-[11px] text-muted">{item.timeAgo}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ─── Incident Row (List) ────────────────────────────────────────────────── */
function IncidentRow({ item }: { item: AreaIncident }) {
  const [expanded, setExpanded] = useState(false);
  const statusCfg = STATUS_CFG[item.status];
  const sevCfg    = SEVERITY_CFG[item.severity];
  const StatusIcon = statusCfg.icon;

  return (
    <article className="card overflow-hidden">
      <button onClick={() => setExpanded(v => !v)}
        className="w-full min-h-[40px] flex items-start gap-3 sm:gap-4 p-3 sm:p-4 text-left hover:bg-dim transition-colors">
        {/* Thumbnail (read-only) */}
        <div className="relative w-20 h-16 sm:w-24 sm:h-20 rounded-xl overflow-hidden shrink-0">
          <PhotoPlaceholder item={item} />
          <div className="absolute bottom-0 left-0 right-0 px-1 py-0.5 flex items-center gap-0.5" style={{ background: 'rgba(0,0,0,0.75)' }}>
            <Navigation2 size={7} className="text-white" />
            <span className="text-white text-[8px] truncate">{item.gps.lat.toFixed(3)}°</span>
          </div>
        </div>
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[10px] font-bold text-muted font-mono">{item.id}</span>
            <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.border}`} style={{ color: statusCfg.color }}>
              <StatusIcon size={8} /> {statusCfg.label}
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: `${sevCfg.color}18`, color: sevCfg.color }}>{sevCfg.label}</span>
            <ElectionBadge electionType={item.electionType} />
            <span className="text-[10px] text-muted ml-auto">{item.timeAgo}</span>
          </div>
          <h3 className="text-sm font-bold text-primary leading-snug line-clamp-1 mb-0.5">{item.caption}</h3>
          <p className="text-xs text-muted line-clamp-1">{item.description}</p>
          <p className="text-[10px] text-muted mt-1 flex items-center gap-1"><MapPin size={9} /> {item.gps.address}</p>
        </div>
        <ChevronDown size={16} className={`text-muted shrink-0 transition-transform mt-1 ${expanded ? 'rotate-180' : ''}`} />
      </button>

      {expanded && (
        <div className="border-t border-dim px-3 sm:px-4 pb-4 pt-3 bg-dim">
          {/* GPS strip (read-only) */}
          <div className="flex gap-3 p-3 rounded-xl mb-3" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0" style={{ background: '#2c4a2e' }}>
              <div className="absolute inset-0 flex items-center justify-center flex-col gap-0.5">
                <div className="w-10 h-5 rounded opacity-40" style={{ background: '#4a7c4e' }} />
                <div className="w-7 h-3 rounded opacity-30" style={{ background: '#3d6b41' }} />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 rounded-full border border-white flex items-center justify-center" style={{ background: '#ef4444' }}><div className="w-1 h-1 rounded-full bg-white" /></div>
                  <div className="w-px h-1.5 bg-red-500" />
                </div>
              </div>
              <div className="absolute bottom-0.5 left-1 text-[7px] font-bold text-white opacity-70">Google</div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 mb-0.5"><Camera size={9} className="text-muted" /><span className="text-[9px] text-muted font-medium">GPS Map Camera</span></div>
              <p className="text-xs font-bold text-primary leading-tight">{item.gps.location}</p>
              <p className="text-[10px] text-muted mt-0.5">{item.gps.address}</p>
              <p className="text-[10px] text-muted">Lat {item.gps.lat.toFixed(6)}° Long {item.gps.lng.toFixed(6)}°</p>
              <p className="text-[10px] text-muted">{item.gps.date} · {item.gps.timestamp}</p>
            </div>
          </div>

          {/* Full description */}
          <p className="text-sm text-secondary leading-relaxed mb-3">{item.description}</p>

          {/* Dismissed notice */}
          {item.status === 'dismissed' && item.dismissReason && (
            <div className="mb-3 p-3 rounded-xl border border-red-500/20 bg-red-500/5">
              <p className="text-xs font-bold text-red-600 dark:text-red-400 mb-1 flex items-center gap-1.5"><XCircle size={11} /> Dismissed</p>
              <p className="text-xs text-red-600/80 dark:text-red-300/80 leading-relaxed">{item.dismissReason}</p>
              <button className="mt-2.5 flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400 hover:underline">
                <RotateCcw size={11} /> Re-flag with reference
              </button>
            </div>
          )}
          {item.status === 'verified' && (
            <div className="mb-3 flex items-center gap-2 p-2.5 rounded-xl bg-green-500/5 border border-green-500/20">
              <CheckCircle2 size={14} className="text-green-600 dark:text-green-400 shrink-0" />
              <p className="text-xs font-semibold text-green-600 dark:text-green-400">Published to Eyewitness Reports — visible to the public</p>
              <ExternalLink size={11} className="text-green-600 shrink-0" />
            </div>
          )}

          {/* Like/comment (only for verified) */}
          {item.status === 'verified' && (
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1"><ThumbsUp size={12} /> {item.likes} confirmations</span>
              <span className="flex items-center gap-1"><MessageCircle size={12} /> {item.comments} comments</span>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/* ─── Dropdown field (native select styled to match input-field) ──────────── */
function SelectField({
  id, label, value, onChange, options, placeholder, disabled, required,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  options: string[]; placeholder: string; disabled?: boolean; required?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="reg-label">{label}{required ? ' *' : ''}</label>
      <div className="relative">
        <select
          id={id} value={value} disabled={disabled} required={required}
          onChange={e => onChange(e.target.value)}
          className={`input-field appearance-none pr-9 ${disabled ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'} ${!value ? 'text-muted' : ''}`}>
          <option value="" disabled>{placeholder}</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────────────────────── */
export default function SubscriberIncidentReports() {
  const [activeTab, setActiveTab]     = useState<'flag' | 'list'>('list');
  const [incidentType, setIncidentType] = useState('');
  const [description, setDescription]  = useState('');
  const [severity, setSeverity]         = useState('medium');
  const [submitted, setSubmitted]       = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [viewMode, setViewMode]         = useState<'grid' | 'list'>('grid');
  const [search, setSearch]             = useState('');
  const [evidence, setEvidence]         = useState<Evidence[]>([]);

  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef   = useRef<HTMLInputElement>(null);
  const evidenceRef = useRef<Evidence[]>([]);
  useEffect(() => { evidenceRef.current = evidence; }, [evidence]);
  /* Revoke any object URLs when the page unmounts */
  useEffect(() => () => { evidenceRef.current.forEach(e => URL.revokeObjectURL(e.url)); }, []);

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const next: Evidence[] = Array.from(files).map(f => ({
      id: `${f.name}-${f.size}-${f.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
      name: f.name, size: f.size, type: f.type,
      url: URL.createObjectURL(f),
      isImage: f.type.startsWith('image/'),
    }));
    setEvidence(prev => [...prev, ...next]);
  }

  function removeEvidence(id: string) {
    setEvidence(prev => {
      const target = prev.find(e => e.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter(e => e.id !== id);
    });
  }

  function clearEvidence() {
    evidence.forEach(e => URL.revokeObjectURL(e.url));
    setEvidence([]);
  }

  // Election context — must be chosen before any inconsistency details are entered
  const [electionType, setElectionType] = useState('');
  const [coverage, setCoverage]         = useState('');
  const isPresidential  = electionType === 'Presidential Election';
  const coverageOptions = isPresidential ? ['National'] : NIGERIAN_STATES;
  const gateOpen        = !!electionType && !!coverage;
  const gateCls         = gateOpen ? '' : 'opacity-50 select-none';

  function handleElectionTypeChange(v: string) {
    setElectionType(v);
    // Presidential is always National; every other tier requires a specific state
    setCoverage(v === 'Presidential Election' ? 'National' : '');
  }

  function handleSubmit(e: React.FormEvent) { e.preventDefault(); if (!gateOpen) return; setSubmitted(true); }

  const filtered = AREA_INCIDENTS.filter(i => {
    if (statusFilter !== 'all' && i.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!i.caption.toLowerCase().includes(q) && !i.type.toLowerCase().includes(q) && !i.description.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const reviewCount    = AREA_INCIDENTS.filter(i => i.status === 'under_review').length;
  const verifiedCount  = AREA_INCIDENTS.filter(i => i.status === 'verified').length;
  const dismissedCount = AREA_INCIDENTS.filter(i => i.status === 'dismissed').length;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[1000px] mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle size={20} className="text-amber-500" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary">Incident Reports</h1>
          </div>
          <p className="text-sm text-muted">Review flagged irregularities across Ikeja Ward 5 and flag collation inconsistencies</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl border border-default bg-dim w-fit mb-6">
        {[
          { key: 'list',   label: `Area Incidents (${AREA_INCIDENTS.length})` },
          { key: 'flag', label: 'Flag Inconsistency' },
        ].map(t => (
          <button key={t.key} onClick={() => { setActiveTab(t.key as 'flag' | 'list'); setSubmitted(false); clearEvidence(); }}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${activeTab === t.key ? 'bg-card text-primary shadow-sm' : 'text-muted hover:text-primary'}`}>
            {t.label}
            {t.key === 'list' && reviewCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-500 text-white">{reviewCount}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Flag Inconsistency Form ── */}
      {activeTab === 'flag' && (
        submitted ? (
          <div className="card p-10 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 size={32} className="text-green-500" />
            </div>
            <h2 className="font-display text-xl font-bold text-primary mb-2">Flag Submitted</h2>
            <p className="text-sm text-muted mb-2">
              Your report has been logged{evidence.length > 0 ? ` with ${evidence.length} evidence file${evidence.length !== 1 ? 's' : ''}` : ''} and forwarded to the admin team for review.
            </p>
            <p className="text-xs text-muted mb-1">It will be published for public consumption only after the admin team approves it.</p>
            <p className="text-xs font-bold text-muted mb-6">Reference: FLG-0042 · {new Date().toLocaleTimeString()}</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={() => { clearEvidence(); setSubmitted(false); }} className="btn-secondary">Flag Another</button>
              <button onClick={() => { clearEvidence(); setActiveTab('list'); }} className="btn-primary">View Area Incidents →</button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-5">
            <div className="lg:col-span-3 flex flex-col gap-5">
              <div className="card p-5">
                <h2 className="font-display text-sm font-bold text-primary mb-4 uppercase tracking-wide">Inconsistency Details</h2>

                {/* Election context — must be selected before any other details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SelectField
                    id="flag-election-type" label="Election Type" required
                    value={electionType} onChange={handleElectionTypeChange}
                    options={ELECTION_TYPES} placeholder="Select election type" />
                  <SelectField
                    id="flag-election-coverage" label="Election Coverage" required
                    value={coverage} onChange={setCoverage}
                    options={coverageOptions}
                    disabled={!electionType || isPresidential}
                    placeholder={!electionType ? 'Select election type first' : isPresidential ? 'National' : 'Select state'} />
                </div>

                {!gateOpen && (
                  <div className="flex items-start gap-2.5 mt-4 p-3 rounded-xl border border-amber-500/25 bg-amber-500/8">
                    <Info size={14} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed">
                      Choose the <strong>Election Type</strong> and <strong>Election Coverage</strong> above to unlock the inconsistency details.
                    </p>
                  </div>
                )}

                <fieldset disabled={!gateOpen} className={`mt-4 pt-4 border-t border-dim min-w-0 ${gateCls}`}>
                <div className="space-y-4">
                  <div>
                    <label className="reg-label">Inconsistency Type *</label>
                    <div className="relative">
                      <select value={incidentType} onChange={e => setIncidentType(e.target.value)} className="input-field appearance-none pr-8" required>
                        <option value="">Select inconsistency type…</option>
                        {INCIDENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                    </div>
                  </div>
                  <div>
                    <label className="reg-label">Severity Level</label>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(['low', 'medium', 'high'] as const).map(s => (
                        <button key={s} type="button" onClick={() => setSeverity(s)}
                          className={`py-2 rounded-xl text-xs font-bold border-2 capitalize transition-all duration-150 ${
                            severity === s
                              ? s === 'low'    ? 'border-blue-500 bg-blue-500/10 text-blue-600'
                              : s === 'medium' ? 'border-amber-500 bg-amber-500/10 text-amber-600'
                              :                  'border-red-500 bg-red-500/10 text-red-600'
                              : 'border-default text-muted hover:bg-dim'
                          }`}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="reg-label">Description *</label>
                    <textarea rows={5} value={description} onChange={e => setDescription(e.target.value)}
                      placeholder="Describe the mismatch — which PU or ward, the figures that don't match, and the source you compared against…"
                      className="input-field resize-none" required />
                    <p className="text-xs text-muted mt-1 text-right">{description.length}/500</p>
                  </div>
                  <div>
                    <label className="reg-label">Followed Area</label>
                    <div className="input-field flex items-center gap-2 text-muted cursor-default">
                      <MapPin size={14} style={{ color: 'var(--accent)' }} />
                      <span className="text-sm">Ikeja Ward 5 · Ikeja LGA, Lagos State</span>
                    </div>
                  </div>
                </div>
                </fieldset>
              </div>

              <fieldset disabled={!gateOpen} className={`flex flex-col gap-5 min-w-0 border-0 p-0 m-0 ${gateCls}`}>
              <div className="card p-5">
                <h2 className="font-display text-sm font-bold text-primary mb-1 uppercase tracking-wide">Evidence &amp; Documents</h2>
                <p className="text-xs text-muted mb-4 leading-relaxed">
                  Capture or attach photos and documents from your polling unit. Every file is reviewed and approved by the
                  admin team before it is published for public consumption.
                </p>

                {/* Hidden inputs */}
                <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden"
                  onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
                <input ref={fileRef} type="file" accept="image/*,.pdf,.doc,.docx" multiple className="hidden"
                  onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />

                {/* Capture / Attach buttons */}
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <button type="button" onClick={() => cameraRef.current?.click()}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-default text-sm font-bold text-secondary hover:bg-dim hover:border-accent/40 transition-all">
                    <Camera size={16} style={{ color: 'var(--accent)' }} /> Capture Photo
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-default text-sm font-bold text-secondary hover:bg-dim hover:border-accent/40 transition-all">
                    <Paperclip size={16} style={{ color: 'var(--accent)' }} /> Attach File
                  </button>
                </div>

                {evidence.length === 0 ? (
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="upload-dropzone upload-dropzone-empty p-6 text-center w-full block">
                    <Upload size={24} style={{ color: 'var(--text-3)' }} className="mx-auto mb-2" />
                    <p className="text-sm font-medium text-muted">No evidence attached yet</p>
                    <p className="text-xs text-muted mt-1">Photos (JPG, PNG) or documents (PDF, DOC) — tap to browse or use Capture Photo</p>
                  </button>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-2.5">
                      {evidence.map(ev => (
                        <div key={ev.id} className="relative rounded-xl border border-default overflow-hidden bg-dim">
                          {ev.isImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={ev.url} alt={ev.name} className="w-full h-20 object-cover" />
                          ) : (
                            <div className="w-full h-20 flex flex-col items-center justify-center gap-1">
                              <FileText size={22} style={{ color: 'var(--accent)' }} />
                              <span className="text-[9px] font-bold text-muted">{fileExt(ev.name)}</span>
                            </div>
                          )}
                          <div className="px-1.5 py-1">
                            <p className="text-[10px] font-semibold text-primary truncate leading-tight">{ev.name}</p>
                            <p className="text-[9px] text-muted">{formatBytes(ev.size)}</p>
                          </div>
                          <button type="button" onClick={() => removeEvidence(ev.id)}
                            aria-label={`Remove ${ev.name}`}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full grid place-items-center bg-black/65 text-white hover:bg-red-500 transition-colors">
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                      <button type="button" onClick={() => fileRef.current?.click()}
                        className="rounded-xl border-2 border-dashed border-default h-[calc(5rem+1.75rem)] flex flex-col items-center justify-center gap-1 text-muted hover:bg-dim hover:border-accent/40 transition-all">
                        <Plus size={18} />
                        <span className="text-[10px] font-bold">Add more</span>
                      </button>
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] text-muted mt-3">
                      <ShieldCheck size={13} style={{ color: 'var(--accent)' }} className="shrink-0" />
                      {evidence.length} file{evidence.length !== 1 ? 's' : ''} attached · pending admin approval before public release
                    </p>
                  </>
                )}
              </div>
              <button type="submit" disabled={!gateOpen}
                className={`btn-primary w-full py-3.5 justify-center text-base ${!gateOpen ? 'opacity-40 cursor-not-allowed' : ''}`}>
                <Flag size={17} /> Submit Flag
              </button>
              </fieldset>
            </div>
            <div className="lg:col-span-2">
              <div className="card p-5 sticky top-6">
                <h2 className="font-display text-sm font-bold text-primary mb-4 uppercase tracking-wide">Flagging Tips</h2>
                <ul className="space-y-3.5">
                  {[
                    ['Be specific',       'Name the exact PU or ward and the figures that don\'t add up.'],
                    ['Compare sources',   'State what you compared — published result vs collation sheet.'],
                    ['Stay factual',      'Flag what you can verify — avoid speculation about intent.'],
                    ['Link the record',   'Referencing the source result makes a flag easier to confirm.'],
                    ['Let moderators check','High-impact mismatches are escalated for cross-checking.'],
                  ].map(([title, body]) => (
                    <li key={title} className="flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Eye size={11} style={{ color: 'var(--accent)' }} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-primary">{title}</p>
                        <p className="text-xs text-muted mt-0.5 leading-relaxed">{body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 pt-4 border-t border-dim">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-3">Review Process</p>
                  {[
                    { icon: Flag,         label: 'You flag',           sub: 'Inconsistency logged with reference', color: '#6b7280' },
                    { icon: BookOpen,     label: 'Moderators review',  sub: 'Team cross-checks the figures',      color: '#f59e0b' },
                    { icon: UserCheck,    label: 'Verified or dismissed', sub: 'You get notified either way',     color: '#4169E1' },
                    { icon: CheckCircle2, label: 'Published publicly', sub: 'Appears on Eyewitness Reports',      color: '#22c55e' },
                  ].map((step, i) => (
                    <div key={i} className="flex items-center gap-2.5 mb-2.5 last:mb-0">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white text-[9px] font-black" style={{ background: step.color }}>
                        {i + 1}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-primary">{step.label}</p>
                        <p className="text-[10px] text-muted">{step.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </form>
        )
      )}

      {/* ── Area Incidents List ── */}
      {activeTab === 'list' && (
        <div>
          {/* Status summary */}
          <div className="grid grid-cols-3 gap-3 mb-5">
            {[
              { status: 'under_review' as ReviewStatus, count: reviewCount,    label: 'Under Review', icon: Hourglass,    color: '#d97706' },
              { status: 'verified'     as ReviewStatus, count: verifiedCount,  label: 'Verified',     icon: CheckCircle2, color: '#16a34a' },
              { status: 'dismissed'    as ReviewStatus, count: dismissedCount, label: 'Dismissed',    icon: XCircle,      color: '#dc2626' },
            ].map(s => (
              <button key={s.status}
                onClick={() => setStatusFilter(prev => prev === s.status ? 'all' : s.status)}
                className="card p-3 flex items-center gap-2.5 transition-all"
                style={statusFilter === s.status ? { borderColor: s.color, background: `${s.color}08` } : {}}>
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${s.color}15` }}>
                  <s.icon size={15} style={{ color: s.color }} />
                </div>
                <div>
                  <p className="text-[10px] text-muted font-bold uppercase tracking-wider">{s.label}</p>
                  <p className="text-xl font-black" style={{ color: s.color }}>{s.count}</p>
                </div>
              </button>
            ))}
          </div>

          {/* Toolbar */}
          <div className="card p-3 mb-4 flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search area incidents…" className="input-field text-xs py-2 pl-8 w-full" />
            </div>
            <div className="flex rounded-lg overflow-hidden border border-dim shrink-0">
              <button onClick={() => setViewMode('grid')} className={`px-2.5 py-2 transition-colors ${viewMode === 'grid' ? 'bg-accent text-white' : 'text-muted hover:text-primary'}`}>
                <Grid3X3 size={14} />
              </button>
              <button onClick={() => setViewMode('list')} className={`px-2.5 py-2 transition-colors ${viewMode === 'list' ? 'bg-accent text-white' : 'text-muted hover:text-primary'}`}>
                <List size={14} />
              </button>
            </div>
          </div>

          {/* Filter pills */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {[
              { v: 'all',          l: 'All Incidents' },
              { v: 'under_review', l: 'Under Review' },
              { v: 'verified',     l: 'Verified' },
              { v: 'dismissed',    l: 'Dismissed' },
            ].map(({ v, l }) => (
              <button key={v} onClick={() => setStatusFilter(v as 'all' | ReviewStatus)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${statusFilter === v ? 'bg-accent text-white border-accent' : 'border-default text-secondary hover:bg-dim'}`}>
                {l}
              </button>
            ))}
            <span className="ml-auto text-xs text-muted">{filtered.length} incident{filtered.length !== 1 ? 's' : ''}</span>
          </div>

          {/* Cards */}
          {filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <AlertTriangle size={36} className="text-muted mx-auto mb-3 opacity-40" />
              <p className="font-bold text-primary mb-1">No incidents found</p>
              <p className="text-sm text-muted">Try a different filter or search term</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filtered.map(i => <IncidentCard key={i.id} item={i} />)}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(i => <IncidentRow key={i.id} item={i} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
