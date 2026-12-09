'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  ClipboardList, Send, CheckCircle2, Clock, ChevronDown,
  ChevronUp, Info, Plus, AlertTriangle, AlertCircle,
  ShieldCheck, Users, CheckSquare, XCircle, FileText,
  MessageSquare, BarChart3, Eye, Lock, PhoneCall, Radio,
  Camera, Cpu, Trash2, Star, MapPin, RefreshCw,
} from 'lucide-react';
import { PARTIES as INEC_PARTIES } from '../../data/electionData';

/* ─── API base ────────────────────────────────────────────────────────────── */
const API = '/api';

/* ─── Types ────────────────────────────────────────────────────────────────── */
interface ActiveElection {
  id: string;
  type: string;
  name: string;
  electionDate: string;
  state: string;
  status: string;
  pollingUnits: PollingUnit[];
  isAssigned?: boolean;
}

interface PollingUnit {
  id: string;
  name: string;
  ward: string;
  lga: string;
  state: string;
  registeredVoters: number;
}

interface Session {
  userId: string;
  role: 'eyewitness';
  displayName: string;
}

interface CaptureResult {
  blob: Blob;
  previewUrl: string;
  meta: {
    lat: number;
    lng: number;
    accuracy: number;
    timestamp: string; // ISO UTC
  };
}

interface MySubmission {
  id: string;
  bvasIncluded: boolean;
  electionId: string;
  electionLabel: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'queried';
}

/* ─── Full INEC-registered party list (derived from shared registry) ──────── */
const ALL_PARTIES = Object.values(INEC_PARTIES).map(p => ({
  code: p.id, name: p.name, color: p.color, logo: p.logo,
}));

/* ─── Party Logo (INEC logo with colour-chip fallback) ───────────────────── */
function PUPartyLogo({ code, color, logo, size = 36 }: {
  code: string; color: string; logo?: string; size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const cls = size === 28 ? 'w-7 h-7 text-[8px]' : size === 36 ? 'w-9 h-9 text-[10px]' : 'w-8 h-8 text-[9px]';
  if (!logo || failed) {
    return (
      <div className={`${cls} rounded-lg flex items-center justify-center shrink-0 font-black text-white leading-none`}
        style={{ background: color }}>
        {code.slice(0, 3)}
      </div>
    );
  }
  return (
    <img src={logo} alt={`${code} logo`} onError={() => setFailed(true)}
      className={`${cls} rounded-lg object-contain shrink-0 bg-white border border-dim p-0.5`} />
  );
}

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function numVal(s: string): number { return parseInt(s) || 0; }

/* ─── Collation Status Panel ──────────────────────────────────────────────── */
interface CollationCheck {
  key: string; label: string; detail: string;
  status: 'ok' | 'error' | 'warning' | 'idle';
}

function StatusDot({ status }: { status: CollationCheck['status'] }) {
  const cls = {
    ok:      'bg-green-500',
    error:   'bg-red-500 animate-pulse',
    warning: 'bg-amber-500',
    idle:    'bg-dim border border-default',
  }[status];
  return <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cls}`} />;
}

function CollationPanel({ checks }: { checks: CollationCheck[] }) {
  const hasError   = checks.some(c => c.status === 'error');
  const hasWarning = checks.some(c => c.status === 'warning');
  const allOk      = checks.every(c => c.status === 'ok');

  let banner: { bg: string; border: string; icon: React.ElementType; color: string; title: string; sub: string } | null = null;
  if (hasError)   banner = { bg: 'bg-red-500/8',    border: 'border-red-500/20',   icon: XCircle,     color: '#dc2626', title: 'Collation Errors Found',    sub: 'Fix the issues below before submitting.' };
  if (hasWarning && !hasError) banner = { bg: 'bg-amber-500/8', border: 'border-amber-500/20', icon: AlertTriangle, color: '#d97706', title: 'Review Required', sub: 'Please verify the figures with the INEC official.' };
  if (allOk)      banner = { bg: 'bg-green-500/8',  border: 'border-green-500/20', icon: ShieldCheck, color: '#16a34a', title: 'Collation Looks Good',      sub: 'All checks passed. Ready to submit.' };

  return (
    <div className="card p-5 flex flex-col gap-4">
      <h2 className="font-display text-sm font-bold text-primary uppercase tracking-wide">Collation Checks</h2>

      {banner && (
        <div className={`flex items-start gap-2.5 p-3 rounded-xl border ${banner.bg} ${banner.border}`}>
          <banner.icon size={16} style={{ color: banner.color }} className="shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold" style={{ color: banner.color }}>{banner.title}</p>
            <p className="text-[11px] mt-0.5" style={{ color: banner.color, opacity: 0.8 }}>{banner.sub}</p>
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        {checks.map(c => (
          <div key={c.key} className="flex items-start gap-2.5">
            <StatusDot status={c.status} />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-primary leading-snug">{c.label}</p>
              <p className="text-[11px] text-muted leading-snug mt-0.5">{c.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Error Banner ────────────────────────────────────────────────────────── */
function ErrorBanner({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 p-4 rounded-xl border border-red-500/25 bg-red-500/6">
      <AlertCircle size={16} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold text-red-600 dark:text-red-400">{title}</p>
        <p className="text-xs text-red-600/80 dark:text-red-300/80 mt-0.5 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

/* ─── Dropdown field ──────────────────────────────────────────────────────── */
function SelectField({
  id, label, value, onChange, options, placeholder, disabled, required,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; placeholder: string;
  disabled?: boolean; required?: boolean;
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
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}

/* ─── Canvas stamp: render image → canvas ≤1600px, overlay UTC + GPS ──────── */
async function stampAndExport(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  meta: { lat: number; lng: number; accuracy: number; timestamp: string },
): Promise<{ blob: Blob; previewUrl: string }> {
  const MAX = 1600;
  let width = sourceWidth;
  let height = sourceHeight;
  if (width > MAX || height > MAX) {
    const scale = Math.min(MAX / width, MAX / height);
    width  = Math.round(width  * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width  = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, width, height);

  // Dark overlay strip at bottom
  const LINE_H = 22;
  const PADDING = 8;
  const overlayH = LINE_H * 2 + PADDING * 3;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, height - overlayH, width, overlayH);

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${LINE_H - 4}px monospace`;
  ctx.textBaseline = 'top';

  const utcLine = `UTC ${meta.timestamp}`;
  const gpsLine = `GPS ${meta.lat.toFixed(6)}, ${meta.lng.toFixed(6)} ±${Math.round(meta.accuracy)}m`;

  ctx.fillText(utcLine, PADDING, height - overlayH + PADDING);
  ctx.fillText(gpsLine, PADDING, height - overlayH + PADDING + LINE_H + 2);

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => b ? resolve(b) : reject(new Error('canvas toBlob failed')), 'image/jpeg', 0.88),
  );
  const previewUrl = URL.createObjectURL(blob);
  return { blob, previewUrl };
}

/* ─── Get geolocation ──────────────────────────────────────────────────────── */
function getGeoPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  });
}

/* ─── Camera Capture Button ────────────────────────────────────────────────── */
// Web browsers cannot cryptographically attest physical camera provenance.
// This UI therefore exposes only a live getUserMedia stream (never a file/gallery
// picker), while the server still treats the captured bytes as untrusted and
// independently validates image decoding, size, assignment, GPS, and timestamp.
interface CaptureBtnProps {
  id: 'ec8a' | 'bvas';
  label: string;
  icon: React.ElementType;
  iconColor: string;
  capture: CaptureResult | null;
  onCapture: (id: 'ec8a' | 'bvas', result: CaptureResult) => void;
  onClear: (id: 'ec8a' | 'bvas') => void;
  disabled?: boolean;
  required: boolean;
}

function CaptureButton({ id, label, icon: Icon, iconColor, capture, onCapture, onClear, disabled, required }: CaptureBtnProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  function stopCamera() {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {
        setCaptureError('Camera preview could not start. Please try again.');
      });
    }
  }, [cameraOpen]);

  async function startCamera() {
    setCaptureError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCaptureError('Direct camera capture is not supported by this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setCaptureError('Camera access was denied or unavailable. Please allow camera permission and try again.');
    }
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCaptureError('Camera is still starting. Please wait a moment and try again.');
      return;
    }

    setCapturing(true);
    setCaptureError(null);

    try {
      // Require geolocation
      let position: GeolocationPosition;
      try {
        position = await getGeoPosition();
      } catch (geoErr: unknown) {
        const code = typeof geoErr === 'object' && geoErr !== null && 'code' in geoErr
          ? Number((geoErr as { code: unknown }).code) : 0;
        const msg = code
          ? (code === 1
            ? 'Location access was denied. Please allow location permission and try again.'
            : code === 2
              ? 'Location unavailable. Please ensure GPS is enabled.'
              : 'Location request timed out. Please try again.')
          : 'Could not obtain your location. Please enable GPS and try again.';
        setCaptureError(msg);
        setCapturing(false);
        return;
      }

      const meta = {
        lat:       position.coords.latitude,
        lng:       position.coords.longitude,
        accuracy:  position.coords.accuracy,
        timestamp: new Date().toISOString(),
      };

      const { blob, previewUrl } = await stampAndExport(
        video,
        video.videoWidth,
        video.videoHeight,
        meta,
      );
      onCapture(id, { blob, previewUrl, meta });
      stopCamera();
    } catch (err: unknown) {
      setCaptureError(err instanceof Error ? err.message : 'Photo processing failed. Please try again.');
    } finally {
      setCapturing(false);
    }
  }

  return (
    <div className={`rounded-xl border-2 transition-all duration-200 overflow-hidden ${
      capture
        ? 'border-green-500/30 bg-green-500/4'
        : 'border-dashed border-default hover:border-accent/40 hover:bg-accent/3'
    }`}>
      {capture ? (
        /* ── Captured state ── */
        <div className="flex flex-col gap-0">
          {/* Preview image */}
          <div className="relative w-full overflow-hidden rounded-t-xl" style={{ maxHeight: 200 }}>
            <img
              src={capture.previewUrl}
              alt={`${label} captured photo`}
              className="w-full object-cover"
              style={{ maxHeight: 200 }}
            />
          </div>
          {/* Meta strip */}
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-dim">
            <div className="flex items-center gap-2 min-w-0">
              <MapPin size={11} className="text-green-600 shrink-0" />
              <p className="text-[10px] text-muted truncate font-mono">
                {capture.meta.lat.toFixed(5)}, {capture.meta.lng.toFixed(5)} ±{Math.round(capture.meta.accuracy)}m
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => void startCamera()}
                disabled={disabled || capturing}
                className="px-2 py-1 rounded-lg text-[10px] font-bold text-muted hover:text-primary hover:bg-default transition-colors"
              >
                Retake
              </button>
              <button
                type="button"
                onClick={() => onClear(id)}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors"
                aria-label={`Remove ${label} photo`}
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-4 py-2 border-t border-dim">
            <Icon size={13} style={{ color: iconColor }} />
            <p className="text-[11px] font-bold text-primary">{label}</p>
            <span className="ml-auto text-[9px] font-black px-1.5 py-0.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20">
              ✓ Captured
            </span>
          </div>
        </div>
      ) : cameraOpen ? (
        <div className="p-3">
          <video
            ref={videoRef}
            data-testid={`camera-preview-${id}`}
            playsInline
            muted
            autoPlay
            aria-label={`${label} live camera preview`}
            className="w-full max-h-64 rounded-lg bg-black object-cover"
          />
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              data-testid={`take-photo-${id}`}
              onClick={() => void capturePhoto()}
              disabled={capturing}
              className="flex-1 py-2.5 rounded-lg bg-accent text-white text-xs font-bold disabled:opacity-60"
            >
              {capturing ? 'Capturing with GPS…' : 'Take photo'}
            </button>
            <button
              type="button"
              onClick={stopCamera}
              disabled={capturing}
              className="px-4 py-2.5 rounded-lg bg-dim text-xs font-bold text-muted disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        /* ── Empty / capture prompt ── */
        <button
          type="button"
          onClick={() => void startCamera()}
          disabled={disabled || capturing}
          data-testid={`capture-btn-${id}`}
          className="w-full flex items-center gap-3 px-4 py-3.5 text-left disabled:opacity-60"
        >
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border-2 border-dashed border-default">
            {capturing
              ? <RefreshCw size={16} className="text-accent animate-spin" />
              : <Icon size={17} className="text-muted" />
            }
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <p className="text-xs font-semibold text-primary">{label}</p>
              <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                {required ? 'Required' : 'Optional'}
              </span>
            </div>
            <p className="text-[11px] text-muted leading-snug">
              {capturing
                ? 'Obtaining GPS location…'
                : 'Tap to take photo with rear camera — GPS location required'}
            </p>
          </div>
          <div className="shrink-0 w-8 h-8 rounded-lg bg-dim flex items-center justify-center">
            <Camera size={14} className="text-muted" />
          </div>
        </button>
      )}

      {/* Camera / GPS error */}
      {captureError && (
        <div className="px-4 pb-3">
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/8 border border-red-500/20">
            <AlertCircle size={13} className="text-red-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-red-600 dark:text-red-400 leading-snug">{captureError}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Main ───────────────────────────────────────────────────────────────── */
export default function PUResultsPage() {
  /* ── Server session bootstrap ───────────────────────────────────────── */
  const [session, setSession]       = useState<Session | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionRefresh, setSessionRefresh] = useState(0);
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInLoading, setSignInLoading] = useState(false);

  /* ── Active elections from server ─────────────────────────────────── */
  const [elections, setElections]       = useState<ActiveElection[]>([]);
  const [electionsLoading, setElectionsLoading] = useState(false);
  const [electionsError, setElectionsError]     = useState<string | null>(null);

  /* ── Selected election + polling unit ─────────────────────────────── */
  const [selectedElectionId, setSelectedElectionId] = useState('');

  /* ── Computed: active election and polling unit ────────────────────── */
  const activeElection = elections.find(e => e.id === selectedElectionId) ?? null;
  const pollingUnit    = activeElection?.pollingUnits[0] ?? null;
  const REGISTERED     = pollingUnit?.registeredVoters ?? 0;

  /* ── Gate: both election AND polling unit required ─────────────────── */
  const gateOpen = !!activeElection && !!pollingUnit;
  const gateCls  = gateOpen ? '' : 'opacity-50 select-none';

  /* ── Vote form state ────────────────────────────────────────────────── */
  const [accredited,  setAccredited]  = useState('');
  const [validVotes,  setValidVotes]  = useState('');
  const [rejected,    setRejected]    = useState('');
  const [votes, setVotes] = useState<Record<string, string>>(
    Object.fromEntries(ALL_PARTIES.map(p => [p.code, '']))
  );
  const [activePartyCodes, setActivePartyCodes] = useState<string[]>(
    ['APC', 'PDP', 'LP', 'NNPP', 'APGA']
  );
  const [showPartyPicker, setShowPartyPicker] = useState(false);
  const [comment,   setComment]   = useState('');
  const [escalated, setEscalated] = useState<string[]>([]);

  /* ── Camera captures ────────────────────────────────────────────────── */
  const [ec8aCapture, setEc8aCapture] = useState<CaptureResult | null>(null);
  const [bvasCapture, setBvasCapture] = useState<CaptureResult | null>(null);

  /* ── Submission state ───────────────────────────────────────────────── */
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);

  /* ── My submissions ─────────────────────────────────────────────────── */
  const [mySubmissions, setMySubmissions]     = useState<MySubmission[]>([]);
  const [showPrev,      setShowPrev]          = useState(false);
  const [mySubsLoading, setMySubsLoading]     = useState(false);

  /* ── Restore an existing authenticated eyewitness session on mount ─── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setSessionLoading(true);
      setSessionError(null);
      try {
        const res = await fetch(`${API}/trusted-results/session`, { credentials: 'include' });
        if (res.status === 401) {
          if (!cancelled) setSession(null);
          return;
        }
        if (!res.ok) throw new Error(`Session error ${res.status}`);
        const data: Session = await res.json();
        if (data.role !== 'eyewitness') throw new Error('An eyewitness account is required.');
        if (!cancelled) setSession(data);
      } catch (err: unknown) {
        if (!cancelled) setSessionError(
          err instanceof Error ? err.message : 'Failed to establish eyewitness session.'
        );
      } finally {
        if (!cancelled) setSessionLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [sessionRefresh]);

  async function signInEyewitness(demo = false) {
    setSignInLoading(true);
    setSessionError(null);
    try {
      const res = await fetch(`${API}/trusted-results/session`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          demo
            ? { role: 'eyewitness', demo: true }
            : { role: 'eyewitness', email: signInEmail, password: signInPassword },
        ),
      });
      const data = await res.json().catch(() => ({})) as Partial<Session> & { error?: string };
      if (!res.ok) throw new Error(data.error ?? `Sign-in failed (${res.status})`);
      if (data.role !== 'eyewitness' || !data.userId || !data.displayName) {
        throw new Error('The server returned an invalid eyewitness session.');
      }
      setSession(data as Session);
      setSignInPassword('');
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : 'Eyewitness sign-in failed.');
    } finally {
      setSignInLoading(false);
    }
  }

  /* ── Load active elections once session is established ────────────── */
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      setElectionsLoading(true);
      setElectionsError(null);
      try {
        const res = await fetch(`${API}/trusted-results/elections?status=active`, {
          credentials: 'include',
        });
        if (!res.ok) throw new Error(`Elections fetch error ${res.status}`);
        const json = await res.json() as ActiveElection[] | { elections?: ActiveElection[] };
        const data = (Array.isArray(json) ? json : (json.elections ?? []))
          .filter(election => election.status === 'active');
        if (!cancelled) {
          setElections(data);
        }
      } catch (err: unknown) {
        if (!cancelled) setElectionsError(
          err instanceof Error ? err.message : 'Failed to fetch active elections.'
        );
      } finally {
        if (!cancelled) setElectionsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [session]);

  /* ── Fetch my submissions when accordion is opened ─────────────────── */
  const fetchMySubmissions = useCallback(async () => {
    if (!session) return;
    setMySubsLoading(true);
    try {
      const res = await fetch(`${API}/trusted-results/submissions?mine=1`, {
        credentials: 'include',
      });
      if (res.ok) {
        const json = await res.json() as { submissions?: Array<Record<string, unknown>> };
        setMySubmissions((json.submissions ?? []).map(row => ({
          id: String(row.id),
          bvasIncluded: (() => {
            const raw = row.evidence_types;
            const types = Array.isArray(raw)
              ? raw
              : typeof raw === 'string'
                ? (() => { try { return JSON.parse(raw) as unknown[]; } catch { return [raw]; } })()
                : [];
            return types.some(type => String(type).toUpperCase() === 'BVAS');
          })(),
          electionId: String(row.election_id),
          electionLabel: String(row.election_name ?? row.election_id),
          submittedAt: String(row.created_at ?? ''),
          status: row.status === 'rejected' ? 'queried'
            : row.status === 'approved' ? 'approved' : 'pending',
        })));
      }
    } catch { /* silent — not critical */ }
    finally { setMySubsLoading(false); }
  }, [session]);

  useEffect(() => {
    if (showPrev) fetchMySubmissions();
  }, [showPrev, fetchMySubmissions]);

  /* ── Derived numbers ──────────────────────────────────────────────── */
  const numAccredited = numVal(accredited);
  const numValidVotes = numVal(validVotes);
  const numRejected   = numVal(rejected);
  const activeParties = ALL_PARTIES.filter(p => activePartyCodes.includes(p.code));
  const unaddedParties = ALL_PARTIES.filter(p => !activePartyCodes.includes(p.code));
  const partyTotal    = activePartyCodes.reduce((s, code) => s + numVal(votes[code]), 0);

  function addParty(code: string) {
    setActivePartyCodes(prev => [...prev, code]);
    setShowPartyPicker(false);
  }
  function removeParty(code: string) {
    setActivePartyCodes(prev => prev.filter(c => c !== code));
    setVotes(v => ({ ...v, [code]: '' }));
  }
  const totalBallots = numValidVotes + numRejected;

  /* ── Validation ───────────────────────────────────────────────────── */
  const accreditedExceedsRegistered = numAccredited > 0 && REGISTERED > 0 && numAccredited > REGISTERED;
  const ballotsExceedAccredited     = numAccredited > 0 && totalBallots > numAccredited;
  const collationMismatch           = numValidVotes > 0 && partyTotal !== numValidVotes;
  const hasBlockingError            = accreditedExceedsRegistered || ballotsExceedAccredited || collationMismatch;

  /* ── EC8A structural validity ────────────────────────────────────── */
  const ec8aStructurallyValid = numAccredited > 0 && numValidVotes > 0 && !hasBlockingError;

  function escalate(to: string) {
    setEscalated(prev => prev.includes(to) ? prev : [...prev, to]);
  }

  /* ── Collation checks ─────────────────────────────────────────────── */
  const checks: CollationCheck[] = useMemo(() => {
    const filled = {
      accredited: numAccredited > 0,
      valid:      numValidVotes > 0,
      parties:    partyTotal > 0,
    };
    return [
      {
        key: 'registered',
        label: 'Accredited ≤ Registered Voters',
        detail: filled.accredited
          ? accreditedExceedsRegistered
            ? `⚠ Accredited (${numAccredited}) exceeds the ${REGISTERED} registered voters on roll — Over Voting`
            : `✓ Accredited (${numAccredited}) is within registered voters (${REGISTERED})`
          : REGISTERED > 0
            ? `System registered voters: ${REGISTERED} — enter accredited count`
            : 'Registered voters will load from your assigned polling unit',
        status: !filled.accredited ? 'idle' : accreditedExceedsRegistered ? 'error' : 'ok',
      },
      {
        key: 'overvoting',
        label: 'Ballots Used ≤ Accredited Voters',
        detail: filled.accredited && filled.valid
          ? ballotsExceedAccredited
            ? `⚠ Total ballots (${totalBallots}) exceeds accredited (${numAccredited}) — Over Voting`
            : `✓ Total ballots (${totalBallots}) ≤ accredited (${numAccredited})`
          : 'Enter accredited voters and vote totals',
        status: !filled.accredited || !filled.valid ? 'idle' : ballotsExceedAccredited ? 'error' : 'ok',
      },
      {
        key: 'collation',
        label: 'Valid Votes = Party Distribution',
        detail: filled.valid && filled.parties
          ? collationMismatch
            ? `⚠ Party total (${partyTotal}) ≠ Valid votes (${numValidVotes}). Gap: ${Math.abs(partyTotal - numValidVotes)}`
            : `✓ Party total (${partyTotal}) matches valid votes declared`
          : 'Enter valid votes and party breakdown',
        status: !filled.valid || !filled.parties ? 'idle' : collationMismatch ? 'error' : 'ok',
      },
      {
        key: 'ballotcount',
        label: 'Ballot Arithmetic',
        detail: filled.valid
          ? `Valid (${numValidVotes}) + Rejected (${numRejected}) = ${totalBallots} total ballots`
          : 'Enter valid votes and rejected ballots',
        status: !filled.valid ? 'idle' : 'ok',
      },
    ];
  }, [numAccredited, numValidVotes, numRejected, partyTotal, totalBallots,
      accreditedExceedsRegistered, ballotsExceedAccredited, collationMismatch, REGISTERED]);

  /* ── Handle camera captures / clears ─────────────────────────────── */
  function handleCapture(id: 'ec8a' | 'bvas', result: CaptureResult) {
    if (id === 'ec8a') {
      if (ec8aCapture) URL.revokeObjectURL(ec8aCapture.previewUrl);
      setEc8aCapture(result); setSubmitError(null);
    } else {
      if (bvasCapture) URL.revokeObjectURL(bvasCapture.previewUrl);
      setBvasCapture(result); setSubmitError(null);
    }
  }
  function handleClear(id: 'ec8a' | 'bvas') {
    if (id === 'ec8a') {
      if (ec8aCapture) URL.revokeObjectURL(ec8aCapture.previewUrl);
      setEc8aCapture(null); setSubmitError(null);
    } else {
      if (bvasCapture) URL.revokeObjectURL(bvasCapture.previewUrl);
      setBvasCapture(null); setSubmitError(null);
    }
  }

  /* ── Submit one result report with all captured evidence ──────────── */
  async function submitReport() {
    if (!ec8aCapture || !ec8aStructurallyValid || !activeElection || !pollingUnit) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const form = new FormData();
      form.append('electionId',   activeElection.id);
      form.append('pollingUnitId', pollingUnit.id);
      form.append('accreditedVoters', String(numAccredited));
      form.append('votesCast',    String(numValidVotes + numRejected));
      form.append('validVotes',   String(numValidVotes));
      form.append('rejectedVotes', String(numRejected));
      form.append('partyVotes',   JSON.stringify(
        Object.fromEntries(activePartyCodes.map(c => [c, numVal(votes[c])]))
      ));
      form.append('latitude',     String(ec8aCapture.meta.lat));
      form.append('longitude',    String(ec8aCapture.meta.lng));
      form.append('accuracy',     String(ec8aCapture.meta.accuracy));
      form.append('capturedAt',   ec8aCapture.meta.timestamp);
      form.append('ec8aPhoto',    ec8aCapture.blob, 'ec8a.jpg');
      if (bvasCapture) {
        form.append('bvasLatitude',   String(bvasCapture.meta.lat));
        form.append('bvasLongitude',  String(bvasCapture.meta.lng));
        form.append('bvasAccuracy',   String(bvasCapture.meta.accuracy));
        form.append('bvasCapturedAt', bvasCapture.meta.timestamp);
        form.append('bvasPhoto',      bvasCapture.blob, 'bvas.jpg');
      }

      const res = await fetch(`${API}/trusted-results/submissions`, {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? `Server error ${res.status}`);
      }
      const data: { id: string } = await res.json();
      setReportId(data.id);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Result report submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  /* ── Loading states ────────────────────────────────────────────────── */
  if (sessionLoading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-12 max-w-[900px] mx-auto text-center">
        <RefreshCw size={28} className="mx-auto text-accent animate-spin mb-3" />
        <p className="text-sm text-muted">Checking eyewitness session…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-12 max-w-[900px] mx-auto">
        <div className="card p-6 sm:p-8 max-w-md mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center mb-5">
            <ShieldCheck size={24} className="text-accent" />
          </div>
          <h1 className="font-display text-xl font-bold text-primary">Eyewitness sign in</h1>
          <p className="text-sm text-muted mt-2 leading-relaxed">
            Use the approved reporter account issued by an administrator. Your identity determines
            which election and polling unit you can access.
          </p>
          {sessionError && (
            <div className="mt-4">
              <ErrorBanner title="Sign-in failed" body={sessionError} />
            </div>
          )}
          <form
            className="mt-5 space-y-4"
            onSubmit={event => {
              event.preventDefault();
              void signInEyewitness(false);
            }}
          >
            <div>
              <label className="reg-label" htmlFor="eyewitness-email">Email</label>
              <input
                id="eyewitness-email"
                type="email"
                autoComplete="username"
                required
                value={signInEmail}
                onChange={event => setSignInEmail(event.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="reg-label" htmlFor="eyewitness-password">Password</label>
              <input
                id="eyewitness-password"
                type="password"
                autoComplete="current-password"
                minLength={12}
                required
                value={signInPassword}
                onChange={event => setSignInPassword(event.target.value)}
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={signInLoading}>
              {signInLoading ? 'Signing in…' : 'Sign in securely'}
            </button>
          </form>
          {process.env.NODE_ENV === 'development' && (
            <button
              type="button"
              className="btn-secondary w-full mt-3"
              disabled={signInLoading}
              onClick={() => void signInEyewitness(true)}
            >
              Use development demo
            </button>
          )}
          <button
            type="button"
            className="mt-4 text-xs font-semibold text-muted hover:text-primary"
            onClick={() => {
              setSessionError(null);
              setSessionLoading(true);
              setSessionRefresh(value => value + 1);
            }}
          >
            Check existing session again
          </button>
        </div>
      </div>
    );
  }

  /* ── No active elections gate ──────────────────────────────────────── */
  if (!electionsLoading && !electionsError && elections.length === 0) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-10 max-w-[900px] mx-auto">
        <div className="card p-8 text-center max-w-md mx-auto" data-testid="no-active-elections">
          <div className="w-14 h-14 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={26} className="text-amber-600" />
          </div>
          <h2 className="font-display text-lg font-bold text-primary mb-2">No Active Elections</h2>
          <p className="text-sm text-muted leading-relaxed">
            There are currently no active elections open for eyewitness result submission.
            Check back when an election is in progress.
          </p>
        </div>
      </div>
    );
  }

  /* ── Report submitted success screen ──────────────────────────────── */
  if (reportId) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-[900px] mx-auto">
        <div className="card p-10 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={32} style={{ color: 'var(--accent)' }} />
          </div>
          <h2 className="font-display text-xl font-bold text-primary mb-2">Result Report Submitted!</h2>
          <p className="text-sm text-muted mb-5 leading-relaxed">
            Your EC8A figures and all evidence provided will be reviewed together in one report.
          </p>

          <div className="text-left mb-5 space-y-2 p-4 rounded-xl bg-dim border border-dim text-xs">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-2">Result report ID</p>
            <div className="flex items-center justify-between">
              <span className="text-muted">Report</span>
              <span className="font-mono font-bold text-primary">{reportId}</span>
            </div>
          </div>

          <div className="text-left mb-6 space-y-2.5 p-4 rounded-xl bg-dim border border-dim">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-3">What happens next</p>
            {[
              { icon: Clock,       color: '#f59e0b', label: 'Under admin review',  sub: 'LGA coordinator verifies your figures' },
              { icon: ShieldCheck, color: '#4169E1', label: 'Approved or queried', sub: 'You will be notified of the outcome' },
              { icon: Eye,         color: '#16a34a', label: 'Published publicly',  sub: 'Added to ward, LGA & state aggregates' },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl flex items-center justify-center text-white text-[10px] font-black shrink-0" style={{ background: s.color }}>
                  {i + 1}
                </div>
                <div>
                  <p className="text-xs font-bold text-primary">{s.label}</p>
                  <p className="text-[11px] text-muted">{s.sub}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => {
                setReportId(null);
                setEc8aCapture(null); setBvasCapture(null);
                setAccredited(''); setValidVotes(''); setRejected('');
                setVotes(Object.fromEntries(ALL_PARTIES.map(p => [p.code, ''])));
                setComment('');
              }}
              className="btn-secondary"
            >
              Submit Another
            </button>
            <button onClick={() => { setShowPrev(true); }} className="btn-primary">View Submissions →</button>
          </div>
        </div>
      </div>
    );
  }

  /* ── Main Form ──────────────────────────────────────────────────────── */
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 pb-24 sm:pb-8 max-w-[900px] mx-auto">

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <ClipboardList size={20} style={{ color: 'var(--accent)' }} />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-primary">My PU Results</h1>
        </div>
        <p className="text-sm text-muted">
          {pollingUnit
            ? `Submit for ${pollingUnit.name} · ${pollingUnit.ward}`
            : 'Submit the final ballot count for your assigned polling unit'}
        </p>
      </div>

      {/* Admin review notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl border mb-5"
        style={{ background: 'color-mix(in srgb, #4169E1 6%, transparent)', borderColor: 'color-mix(in srgb, #4169E1 20%, transparent)' }}>
        <ShieldCheck size={16} style={{ color: '#4169E1' }} className="shrink-0 mt-0.5" />
        <p className="text-sm" style={{ color: 'var(--text-2)' }}>
          <strong>All submitted results go through admin review and approval</strong> before being published publicly or included in Ward, LGA, and State-level result aggregates.
        </p>
      </div>

      {/* Elections error */}
      {electionsError && (
        <div className="mb-4">
          <ErrorBanner title="Could not load elections" body={electionsError} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* ── Left: Main form ── */}
        <div className="lg:col-span-3 flex flex-col gap-5">

          {/* EC8A notice */}
          <div className="flex items-start gap-3 rounded-xl p-4 border"
            style={{ background: 'var(--accent-glow)', borderColor: 'color-mix(in srgb, var(--accent) 25%, transparent)' }}>
            <Info size={16} style={{ color: 'var(--accent)' }} className="shrink-0 mt-0.5" />
            <p className="text-sm" style={{ color: 'var(--text-2)' }}>
              Enter the exact figures from the official INEC result sheet (Form EC8A).
              All figures must match the signed form exactly.
            </p>
          </div>

          {/* ── Election Selection ── */}
          <div className="card p-5">
            <h2 className="font-display text-sm font-bold text-primary mb-4 uppercase tracking-wide flex items-center gap-2">
              <Users size={14} style={{ color: 'var(--accent)' }} /> Election Context
            </h2>

            {electionsLoading ? (
              <div className="flex items-center gap-2 py-2 text-sm text-muted">
                <RefreshCw size={14} className="animate-spin" /> Loading active elections…
              </div>
            ) : (
              <SelectField
                id="election-id"
                label="Active Election"
                required
                value={selectedElectionId}
                onChange={setSelectedElectionId}
                 options={elections.map(e => ({
                   value: e.id,
                   label: e.pollingUnits.length > 0
                     ? e.name
                     : `${e.name} — Awaiting PU assignment`,
                 }))}
                placeholder="Select active election"
              />
            )}

            {/* Server-provided polling unit */}
            {pollingUnit && (
              <div className="mt-4 p-3 rounded-xl bg-dim border border-dim">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted mb-2">Your Assigned Polling Unit</p>
                <div className="flex items-start gap-2">
                  <Lock size={11} className="text-muted shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-primary">{pollingUnit.name}</p>
                    <p className="text-[11px] text-muted">{pollingUnit.ward} · {pollingUnit.lga} · {pollingUnit.state}</p>
                  </div>
                </div>
              </div>
            )}

            {!gateOpen && (
              <div className="flex items-start gap-2.5 mt-4 p-3 rounded-xl border border-amber-500/25 bg-amber-500/8">
                <Info size={14} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed" data-testid="gate-message">
                  {!selectedElectionId
                    ? 'Select an active election above to unlock the result-entry fields.'
                    : 'A polling unit must be assigned to your account before you can submit results.'}
                </p>
              </div>
            )}
          </div>

          {/* Gated result-entry sections */}
          <fieldset disabled={!gateOpen} className={`flex flex-col gap-5 min-w-0 border-0 p-0 m-0 ${gateCls}`}>

            {/* ── Voter Figures ── */}
            <div className="card p-5">
              <h2 className="font-display text-sm font-bold text-primary mb-4 uppercase tracking-wide flex items-center gap-2">
                <Users size={14} style={{ color: 'var(--accent)' }} /> Voter Figures
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Registered voters — system-loaded, read only */}
                <div>
                  <label className="reg-label flex items-center gap-1.5">
                    Total Registered Voters
                    <Lock size={10} className="text-muted" />
                  </label>
                  <div className="input-field flex items-center justify-between cursor-default select-none"
                    style={{ background: 'var(--bg-dim, var(--bg))', opacity: 0.85 }}>
                    <span className="font-bold text-primary text-base">
                      {REGISTERED > 0 ? REGISTERED.toLocaleString('en-NG') : '—'}
                    </span>
                    <span className="text-[10px] text-muted font-semibold uppercase tracking-wide">System</span>
                  </div>
                  <p className="text-[10px] text-muted mt-1">Auto-loaded from INEC voters register</p>
                </div>
                <div>
                  <label className="reg-label">Total Accredited Voters *</label>
                  <input type="number" min="0"
                    value={accredited} onChange={e => setAccredited(e.target.value)}
                    placeholder="e.g. 450"
                    className={`input-field ${accreditedExceedsRegistered ? 'border-red-500 ring-1 ring-red-500/30' : ''}`}
                    required />
                  <p className="text-[10px] text-muted mt-1">BVAS-verified on election day</p>
                </div>
              </div>

              {accreditedExceedsRegistered && (
                <div className="mt-4 rounded-xl border border-red-500/25 bg-red-500/6 overflow-hidden">
                  <div className="flex items-start gap-3 p-4">
                    <AlertCircle size={16} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-red-600 dark:text-red-400">⚠ Over Voting — Accredited Exceeds Registered</p>
                      <p className="text-xs text-red-600/80 dark:text-red-300/80 mt-0.5 leading-relaxed">
                        {numAccredited} accredited voters exceeds the {REGISTERED} registered voters on the electoral roll for this PU — a difference of <strong>{numAccredited - REGISTERED}</strong>. This is impossible and constitutes an over voting issue. Do not submit until this is corrected on Form EC8A.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-red-500/15 px-4 py-3 bg-red-500/4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-2">Escalate this issue</p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { key: 'ward',  label: 'Notify Ward Coordinator',  icon: Radio },
                        { key: 'lga',   label: 'Notify LGA Coordinator',   icon: PhoneCall },
                        { key: 'inec',  label: 'Alert INEC Official on Ground', icon: ShieldCheck },
                      ].map(({ key, label, icon: Icon }) => (
                        <button key={key} type="button" onClick={() => escalate(key)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                            escalated.includes(key)
                              ? 'bg-red-600 text-white border-red-600'
                              : 'border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10'
                          }`}>
                          <Icon size={11} />
                          {escalated.includes(key) ? '✓ Sent' : label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Ballot Summary ── */}
            <div className="card p-5">
              <h2 className="font-display text-sm font-bold text-primary mb-4 uppercase tracking-wide flex items-center gap-2">
                <CheckSquare size={14} style={{ color: 'var(--accent)' }} /> Ballot Summary
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="reg-label">Total Valid Votes</label>
                  <input type="number" min="0"
                    value={validVotes} onChange={e => setValidVotes(e.target.value)}
                    placeholder="e.g. 430" className="input-field" required />
                  <p className="text-[10px] text-muted mt-1">From EC8A — must equal party total</p>
                </div>
                <div>
                  <label className="reg-label">Rejected Ballots</label>
                  <input type="number" min="0"
                    value={rejected} onChange={e => setRejected(e.target.value)}
                    placeholder="e.g. 5" className="input-field" required />
                  <p className="text-[10px] text-muted mt-1">Spoilt / invalid ballots</p>
                </div>
              </div>

              {(numValidVotes > 0 || numRejected > 0) && (
                <div className="mt-4 p-3 rounded-xl bg-dim text-xs font-mono grid grid-cols-3 text-center gap-2">
                  <div>
                    <p className="text-muted mb-0.5">Valid</p>
                    <p className="font-bold text-primary text-sm">{numValidVotes}</p>
                  </div>
                  <div>
                    <p className="text-muted mb-0.5">Rejected</p>
                    <p className="font-bold text-primary text-sm">{numRejected}</p>
                  </div>
                  <div className={`rounded-lg px-2 py-1 ${ballotsExceedAccredited ? 'bg-red-500/10' : 'bg-green-500/8'}`}>
                    <p className="text-muted mb-0.5">Total Ballots</p>
                    <p className={`font-bold text-sm ${ballotsExceedAccredited ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>{totalBallots}</p>
                  </div>
                </div>
              )}

              {ballotsExceedAccredited && (
                <div className="mt-4 rounded-xl border border-red-500/25 bg-red-500/6 overflow-hidden">
                  <div className="flex items-start gap-3 p-4">
                    <AlertCircle size={16} className="text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-red-600 dark:text-red-400">⚠ Over Voting — More Ballots Than Accredited Voters</p>
                      <p className="text-xs text-red-600/80 dark:text-red-300/80 mt-0.5 leading-relaxed">
                        Total ballots used ({totalBallots}) exceeds total accredited voters ({numAccredited}) by <strong>{totalBallots - numAccredited}</strong>. This is a serious collation error. The INEC presiding officer must correct Form EC8A before this result can be submitted.
                      </p>
                    </div>
                  </div>
                  <div className="border-t border-red-500/15 px-4 py-3 bg-red-500/4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-2">Escalate this issue</p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { key: 'ward-b',  label: 'Notify Ward Coordinator',       icon: Radio },
                        { key: 'lga-b',   label: 'Notify LGA Coordinator',        icon: PhoneCall },
                        { key: 'inec-b',  label: 'Alert INEC Official on Ground', icon: ShieldCheck },
                      ].map(({ key, label, icon: Icon }) => (
                        <button key={key} type="button" onClick={() => escalate(key)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                            escalated.includes(key)
                              ? 'bg-red-600 text-white border-red-600'
                              : 'border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10'
                          }`}>
                          <Icon size={11} />
                          {escalated.includes(key) ? '✓ Sent' : label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* ── Party Vote Count ── */}
            <div className="card p-5">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-sm font-bold text-primary uppercase tracking-wide flex items-center gap-2">
                  <BarChart3 size={14} style={{ color: 'var(--accent)' }} /> Party Vote Count
                </h2>
                <span className="text-[10px] text-muted font-semibold">{activeParties.length} parties</span>
              </div>

              <div className="space-y-2.5">
                {activeParties.map(p => (
                  <div key={p.code} className="flex items-center gap-2.5">
                    <PUPartyLogo code={p.code} color={p.color} logo={p.logo} size={36} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold text-primary truncate">{p.name}</p>
                      {numValidVotes > 0 && numVal(votes[p.code]) > 0 && (
                        <p className="text-[10px] text-muted">
                          {((numVal(votes[p.code]) / numValidVotes) * 100).toFixed(1)}% of valid votes
                        </p>
                      )}
                    </div>
                    <input type="number" min="0"
                      value={votes[p.code]}
                      onChange={e => setVotes(v => ({ ...v, [p.code]: e.target.value }))}
                      placeholder="0"
                      className="input-field w-24 text-right shrink-0" />
                    <button type="button" onClick={() => removeParty(p.code)}
                      title={`Remove ${p.code}`}
                      className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-muted hover:text-red-500 hover:bg-red-500/10 transition-colors">
                      <XCircle size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-3 relative">
                {unaddedParties.length > 0 && (
                  <button type="button"
                    onClick={() => setShowPartyPicker(v => !v)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-dim text-xs font-semibold text-muted hover:text-primary hover:border-default hover:bg-dim transition-all duration-200">
                    <Plus size={13} />
                    Add political party
                    <ChevronDown size={12} className={`transition-transform duration-200 ${showPartyPicker ? 'rotate-180' : ''}`} />
                  </button>
                )}

                {showPartyPicker && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-20 card border border-default shadow-lg rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    {unaddedParties.map(p => (
                      <button key={p.code} type="button"
                        onClick={() => addParty(p.code)}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-dim transition-colors border-b border-dim last:border-b-0">
                        <PUPartyLogo code={p.code} color={p.color} logo={p.logo} size={28} />
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-bold text-primary">{p.code}</p>
                          <p className="text-[10px] text-muted truncate">{p.name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className={`mt-4 pt-3 border-t flex justify-between items-center text-sm ${collationMismatch ? 'border-red-500/20' : 'border-default'}`}>
                <span className="text-muted font-medium">Party Total</span>
                <span className={`font-bold text-lg ${collationMismatch ? 'text-red-600 dark:text-red-400' : numValidVotes > 0 && partyTotal === numValidVotes ? 'text-green-600 dark:text-green-400' : 'text-primary'}`}>
                  {partyTotal}
                </span>
              </div>

              {collationMismatch && (
                <div className="mt-3">
                  <ErrorBanner
                    title="Collation Error — Party total doesn't match Valid Votes"
                    body={`The sum of party votes (${partyTotal}) does not equal the Total Valid Votes declared (${numValidVotes}). Difference: ${Math.abs(partyTotal - numValidVotes)}. Check the EC8A form and correct the figures before submitting. Contact the INEC presiding officer if the form itself has an error.`}
                  />
                </div>
              )}
            </div>

            {/* ── Observer Comment ── */}
            <div className="card p-5">
              <h2 className="font-display text-sm font-bold text-primary mb-1.5 uppercase tracking-wide flex items-center gap-2">
                <MessageSquare size={14} style={{ color: 'var(--accent)' }} /> Observer Comment
              </h2>
              <p className="text-xs text-muted mb-4">Briefly describe the overall conduct of the election at this polling unit — turnout, atmosphere, any notable events.</p>
              <textarea rows={4}
                value={comment} onChange={e => setComment(e.target.value.slice(0, 500))}
                placeholder="e.g. Voting was peaceful and orderly. Accreditation began on time at 8:30 AM. BVAS functioned without issues. All party agents were present throughout…"
                className="input-field resize-none leading-relaxed" />
              <div className="flex items-center justify-between mt-1.5">
                <p className="text-[10px] text-muted">This comment will be reviewed alongside the results</p>
                <p className="text-[10px] text-muted">{comment.length}/500</p>
              </div>
            </div>

            {/* ── Evidence Capture ── */}
            <div className="card p-5">
              <div className="flex items-start justify-between gap-3 mb-1">
                <h2 className="font-display text-sm font-bold text-primary uppercase tracking-wide flex items-center gap-2">
                  <Camera size={14} style={{ color: 'var(--accent)' }} /> Evidence Capture
                </h2>
                <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  ec8aCapture
                    ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                    : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                }`}>
                  {ec8aCapture ? 'Required evidence captured' : 'EC8A required'}
                </span>
              </div>
              <p className="text-xs text-muted mb-4 leading-relaxed">
                EC8A evidence is required. BVAS evidence is optional. Any evidence provided is reviewed together in one result report.
              </p>

              <div className="space-y-3">
                {/* EC8A capture */}
                <CaptureButton
                  id="ec8a"
                  label="Capture EC8A Result Form"
                  icon={FileText}
                  iconColor="#16a34a"
                  capture={ec8aCapture}
                  onCapture={handleCapture}
                  onClear={handleClear}
                  required
                />

                {/* BVAS capture */}
                <CaptureButton
                  id="bvas"
                  label="Capture BVAS Machine"
                  icon={Cpu}
                  iconColor="#4169E1"
                  capture={bvasCapture}
                  onCapture={handleCapture}
                  onClear={handleClear}
                  required={false}
                />
              </div>

              {/* Tips */}
              <div className="mt-4 pt-3 border-t border-dim space-y-1.5">
                {[
                  { icon: Star,   color: '#16a34a', text: 'EC8A form: ensure all figures and signatures are clearly visible' },
                  { icon: Cpu,    color: '#4169E1', text: 'BVAS machine: capture the serial number label, not just the screen' },
                  { icon: Camera, color: '#6b7280', text: 'Photos are taken with your rear camera — no gallery uploads' },
                  { icon: MapPin, color: '#dc2626', text: 'GPS location is required — it is embedded in the photo overlay' },
                ].map(t => (
                  <div key={t.text} className="flex items-start gap-2">
                    <t.icon size={11} style={{ color: t.color }} className="shrink-0 mt-0.5" />
                    <p className="text-[11px] text-muted leading-snug">{t.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Submit one result report ── */}
            <div className="card p-5 flex flex-col gap-3">
              <h2 className="font-display text-sm font-bold text-primary uppercase tracking-wide flex items-center gap-2">
                <FileText size={14} style={{ color: '#16a34a' }} /> Submit Result Report
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Valid figures and an EC8A photo are required. BVAS evidence is optional and will be reviewed with the EC8A in this report when included.
              </p>
              {submitError && (
                <ErrorBanner title="Result Report Submission Failed" body={submitError} />
              )}
                  <button
                    type="button"
                    onClick={submitReport}
                    disabled={submitting || !ec8aCapture || !ec8aStructurallyValid || !gateOpen}
                    className={`btn-primary w-full py-3 justify-center transition-opacity ${
                      (submitting || !ec8aCapture || !ec8aStructurallyValid || !gateOpen)
                        ? 'opacity-40 cursor-not-allowed'
                        : ''
                    }`}
                  >
                    {submitting
                      ? <><RefreshCw size={15} className="animate-spin" /> Submitting report…</>
                      : <><Send size={15} /> Submit Result for Review</>
                    }
                  </button>
                  {!ec8aCapture && gateOpen && (
                    <p className="text-[11px] text-amber-600 text-center">Capture the EC8A photo above first.</p>
                  )}
                  {ec8aCapture && !ec8aStructurallyValid && gateOpen && (
                    <p className="text-[11px] text-amber-600 text-center">Fix collation errors above before submitting.</p>
                  )}
            </div>

          </fieldset>{/* end gated sections */}
        </div>

        {/* ── Right: Summary sidebar ── */}
        <div className="lg:col-span-2 flex flex-col gap-5">

          {/* Live Summary */}
          <div className="card p-5">
            <h2 className="font-display text-sm font-bold text-primary mb-4 uppercase tracking-wide">Live Summary</h2>

            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { label: 'Registered', value: REGISTERED > 0 ? REGISTERED : '—', sub: 'on roll' },
                { label: 'Accredited', value: numAccredited || '—', sub: 'BVAS verified' },
                { label: 'Valid Votes', value: numValidVotes || '—', sub: 'from EC8A', highlight: true },
                { label: 'Rejected',   value: numRejected, sub: 'spoilt ballots' },
              ].map(s => (
                <div key={s.label} className={`rounded-xl p-2.5 text-center ${s.highlight ? 'bg-accent/8 border border-accent/15' : 'bg-dim'}`}>
                  <p className="text-[10px] text-muted font-bold uppercase tracking-wide">{s.label}</p>
                  <p className={`text-xl font-black mt-0.5 ${s.highlight ? 'text-accent' : 'text-primary'}`}>{s.value}</p>
                  <p className="text-[10px] text-muted">{s.sub}</p>
                </div>
              ))}
            </div>

            {(() => {
              const withVotes = activeParties.filter(p => numVal(votes[p.code]) >= 1);
              if (withVotes.length === 0) {
                return (
                  <p className="text-center text-xs text-muted py-3">
                    Enter party votes above to see the breakdown
                  </p>
                );
              }
              return (
                <div className="space-y-3">
                  {withVotes.map(p => {
                    const v = numVal(votes[p.code]);
                    const pct = numValidVotes > 0 ? ((v / numValidVotes) * 100) : 0;
                    return (
                      <div key={p.code}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-primary">{p.code}</span>
                          <span className="text-muted">{v.toLocaleString('en-NG')} · {pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-dim overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: p.color }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            <div className={`mt-4 pt-3 border-t flex justify-between text-sm ${collationMismatch ? 'border-red-500/20' : 'border-default'}`}>
              <span className="text-muted font-medium">Party Total</span>
              <span className={`font-bold ${collationMismatch ? 'text-red-500' : 'text-primary'}`}>
                {partyTotal} {numValidVotes > 0 ? `/ ${numValidVotes}` : ''}
              </span>
            </div>
          </div>

          {/* Collation checks panel */}
          <CollationPanel checks={checks} />

          {/* My submissions accordion */}
          <div className="card overflow-hidden">
            <button type="button" onClick={() => setShowPrev(v => !v)}
              className="flex items-center justify-between w-full px-5 py-4 text-left hover:bg-dim transition-colors">
              <span className="font-display text-sm font-bold text-primary">My Submissions</span>
              {showPrev ? <ChevronUp size={16} className="text-muted" /> : <ChevronDown size={16} className="text-muted" />}
            </button>
            {showPrev && (
              <div className="divide-y divide-dim border-t border-default">
                {mySubsLoading ? (
                  <div className="px-5 py-4 flex items-center gap-2 text-sm text-muted">
                    <RefreshCw size={13} className="animate-spin" /> Loading…
                  </div>
                ) : mySubmissions.length === 0 ? (
                  <div className="px-5 py-4 text-sm text-muted">No submissions yet.</div>
                ) : mySubmissions.map(s => (
                  <div key={s.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-muted font-mono">{s.id}</p>
                        <p className="text-sm font-semibold text-primary mt-0.5">{s.electionLabel}</p>
                        <p className="text-xs text-muted mt-0.5 flex items-center gap-1">
                          <Clock size={10} /> {new Date(s.submittedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 border ${
                          s.status === 'approved'
                            ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                            : s.status === 'queried'
                              ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                              : 'bg-dim text-muted border-default'
                        }`}>
                          {s.status.charAt(0).toUpperCase() + s.status.slice(1)}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wide text-muted">
                          Result report · BVAS {s.bvasIncluded ? 'included' : 'not included'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
