'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle, AlertTriangle, Camera, CheckCircle2, ChevronDown, Clock,
  Hourglass, MapPin, RefreshCw, Send, ShieldCheck, Trash2, XCircle,
} from 'lucide-react';

const API = '/api';
const CATEGORIES = [
  { value: 'violence', label: 'Violence or disruption' },
  { value: 'intimidation', label: 'Voter intimidation' },
  { value: 'vote_buying', label: 'Vote buying' },
  { value: 'ballot_snatching', label: 'Ballot snatching' },
  { value: 'equipment_failure', label: 'Equipment failure' },
  { value: 'materials_issue', label: 'Election materials issue' },
  { value: 'official_delay', label: 'Official delay / late opening' },
  { value: 'other', label: 'Other' },
] as const;

type Severity = 'low' | 'medium' | 'high';
type IncidentStatus = 'pending' | 'approved' | 'rejected';

interface Session {
  userId: string;
  role: 'eyewitness';
  displayName: string;
}

interface PollingUnit {
  id: string;
  code?: string;
  name: string;
  ward: string;
  lga: string;
  state: string;
}

interface ActiveElection {
  id: string;
  name: string;
  type: string;
  electionDate: string;
  state: string;
  status: string;
  pollingUnits: PollingUnit[];
  isAssigned?: boolean;
}

interface CaptureResult {
  blob: Blob;
  previewUrl: string;
  meta: {
    latitude: number;
    longitude: number;
    accuracy: number;
    capturedAt: string;
    locationCapturedAt: string;
  };
}

interface Incident {
  id: string;
  category: string;
  severity: Severity;
  title: string;
  description: string;
  status: IncidentStatus;
  election: { id: string; name: string; type: string };
  pollingUnit: PollingUnit;
  capturedAt: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  evidence: Array<{
    id: string;
    url: string;
    capturedAt?: string;
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
  }>;
  reviewReason?: string | null;
  createdAt: string;
}

function ErrorBanner({ title, body }: { title: string; body: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/5 p-4">
      <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
      <div>
        <p className="text-sm font-bold text-red-600 dark:text-red-400">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-red-600/80 dark:text-red-300/80">{body}</p>
      </div>
    </div>
  );
}

function getPosition(): Promise<GeolocationPosition> {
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

function freezeAndEncodeLiveFrame(video: HTMLVideoElement): Promise<Blob> {
  const maxSize = 1600;
  const scale = Math.min(1, maxSize / Math.max(video.videoWidth, video.videoHeight));
  const width = Math.round(video.videoWidth * scale);
  const height = Math.round(video.videoHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not process the camera image.');
  context.drawImage(video, 0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      value => value ? resolve(value) : reject(new Error('The captured photo could not be encoded.')),
      'image/jpeg',
      0.86,
    );
  });
}

function revokePreview(url: string) {
  if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
}

function CameraCapture({
  capture,
  disabled,
  onCapture,
  onRemove,
}: {
  capture: CaptureResult | null;
  disabled: boolean;
  onCapture: (capture: CaptureResult) => void;
  onRemove: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }, []);

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  useEffect(() => {
    if (!cameraOpen || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    void videoRef.current.play().catch(() => {
      setError('The live camera preview could not start. Close it and try again.');
    });
  }, [cameraOpen]);

  async function openCamera() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Direct camera capture is not supported by this browser or connection.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError('A rear-facing camera is required. Allow camera permission and use a device with a rear camera, then try again.');
    }
  }

  async function retakePhoto() {
    await openCamera();
    if (streamRef.current) onRemove();
  }

  async function takePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setError('The camera is still starting. Wait a moment, then use the shutter again.');
      return;
    }
    setBusy(true);
    setError(null);
    const shutterAtMs = Date.now();
    try {
      // Freeze the camera frame synchronously before requesting location so both
      // values are temporally bound to this explicit shutter action.
      const jpegPromise = freezeAndEncodeLiveFrame(video);
      const positionPromise = getPosition();
      stopCamera();

      let position: GeolocationPosition;
      try {
        [, position] = await Promise.all([jpegPromise, positionPromise]);
      } catch (reason: unknown) {
        const code = typeof reason === 'object' && reason && 'code' in reason
          ? Number((reason as { code: unknown }).code) : 0;
        if (code === 1) throw new Error('Location access was denied. Allow precise location permission and try again.');
        if (code === 2) throw new Error('Your GPS location is unavailable. Enable location services and try again.');
        if (code === 3) throw new Error('The GPS request timed out. Move to an open area and try again.');
        throw new Error('A GPS location is required. Enable location services and try again.');
      }
      const locationTimestamp = Number(position.timestamp);
      if (!Number.isFinite(locationTimestamp) || Math.abs(locationTimestamp - shutterAtMs) > 15_000) {
        throw new Error('Location time could not be matched to this shutter press. Retake the photo with GPS enabled.');
      }
      const meta = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        capturedAt: new Date(shutterAtMs).toISOString(),
        locationCapturedAt: new Date(locationTimestamp).toISOString(),
      };
      const blob = await jpegPromise;
      onCapture({ blob, previewUrl: URL.createObjectURL(blob), meta });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Photo capture failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border-2 border-dashed border-default">
      {capture ? (
        <div>
          <img src={capture.previewUrl} alt="Captured incident evidence" className="max-h-80 w-full object-contain bg-black" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dim bg-dim px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-green-600">Device GPS captured with photo</p>
              <p className="truncate font-mono text-[10px] text-muted">
                {capture.meta.latitude.toFixed(6)}, {capture.meta.longitude.toFixed(6)} ±{Math.round(capture.meta.accuracy)}m
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary py-1.5 text-xs" onClick={() => void retakePhoto()} disabled={disabled}>Retake</button>
              <button type="button" aria-label="Remove captured photo" className="rounded-lg p-2 text-red-500 hover:bg-red-500/10" onClick={onRemove}>
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        </div>
      ) : cameraOpen ? (
        <div className="p-3">
          <video
            ref={videoRef}
            data-testid="camera-preview"
            autoPlay
            muted
            playsInline
            aria-label="Live rear camera preview"
            className="max-h-[420px] w-full rounded-lg bg-black object-cover"
          />
          <div className="mt-3 flex gap-2">
            <button type="button" data-testid="camera-shutter" className="btn-primary flex-1" disabled={busy} onClick={() => void takePhoto()}>
              <Camera size={15} /> {busy ? 'Verifying GPS…' : 'Take photo'}
            </button>
            <button type="button" className="btn-secondary" disabled={busy} onClick={stopCamera}>Cancel</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          data-testid="capture-photo"
          disabled={disabled}
          onClick={() => void openCamera()}
          className="flex w-full items-center gap-3 p-5 text-left disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Camera size={20} /></span>
          <span>
            <span className="block text-sm font-bold text-primary">Capture required photo</span>
            <span className="mt-0.5 block text-xs text-muted">Opens your camera; precise GPS is collected when you press the shutter.</span>
          </span>
        </button>
      )}
      {error && <div className="px-4 pb-4"><ErrorBanner title="Evidence capture unavailable" body={error} /></div>}
    </div>
  );
}

const STATUS_STYLE = {
  pending: { label: 'Pending review', icon: Hourglass, className: 'text-amber-600 bg-amber-500/10 border-amber-500/20' },
  approved: { label: 'Approved', icon: CheckCircle2, className: 'text-green-600 bg-green-500/10 border-green-500/20' },
  rejected: { label: 'Rejected', icon: XCircle, className: 'text-red-600 bg-red-500/10 border-red-500/20' },
};

function IncidentCard({ incident }: { incident: Incident }) {
  const status = STATUS_STYLE[incident.status] ?? STATUS_STYLE.pending;
  const StatusIcon = status.icon;
  const category = CATEGORIES.find(item => item.value === incident.category)?.label ?? incident.category;
  const evidence = incident.evidence[0];
  return (
    <article className="card overflow-hidden">
      {evidence?.url && (
        <img
          src={evidence.url}
          alt={`Evidence for ${incident.title}`}
          className="max-h-[460px] w-full bg-black object-contain"
        />
      )}
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-bold text-muted">{incident.id}</span>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold ${status.className}`}>
            <StatusIcon size={10} /> {status.label}
          </span>
          <span className="rounded-full bg-dim px-2 py-1 text-[10px] font-bold capitalize text-secondary">{incident.severity}</span>
        </div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-accent">{category}</p>
        <h3 className="mt-1 text-base font-bold text-primary">{incident.title}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-secondary">{incident.description}</p>
        {incident.status === 'rejected' && incident.reviewReason && (
          <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/5 p-3">
            <p className="text-xs font-bold text-red-600">Rejection reason</p>
            <p className="mt-1 text-xs text-red-600/80 dark:text-red-300/80">{incident.reviewReason}</p>
          </div>
        )}
        <div className="mt-4 grid gap-2 border-t border-dim pt-4 text-xs text-muted sm:grid-cols-2">
          <p className="flex items-start gap-1.5"><ShieldCheck size={13} className="mt-0.5 shrink-0" />{incident.election.name} · {incident.election.type}</p>
          <p className="flex items-start gap-1.5"><MapPin size={13} className="mt-0.5 shrink-0" />{incident.pollingUnit.code ? `${incident.pollingUnit.code} · ` : ''}{incident.pollingUnit.name}, {incident.pollingUnit.ward}, {incident.pollingUnit.lga}, {incident.pollingUnit.state}</p>
          <p className="flex items-center gap-1.5"><Clock size={13} />Captured {new Date(incident.capturedAt).toLocaleString()}</p>
          {incident.latitude != null && incident.longitude != null && (
            <p className="font-mono text-[11px]">
              GPS {incident.latitude.toFixed(6)}, {incident.longitude.toFixed(6)}
              {incident.accuracy != null ? ` ±${Math.round(incident.accuracy)}m` : ''}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function IncidentReportsPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [sessionRefresh, setSessionRefresh] = useState(0);
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [signInLoading, setSignInLoading] = useState(false);

  const [elections, setElections] = useState<ActiveElection[]>([]);
  const [electionsLoading, setElectionsLoading] = useState(false);
  const [electionsError, setElectionsError] = useState<string | null>(null);
  const [selectedElectionId, setSelectedElectionId] = useState('');
  const [activeTab, setActiveTab] = useState<'report' | 'mine'>('report');

  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [capture, setCapture] = useState<CaptureResult | null>(null);
  const captureRef = useRef<CaptureResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const selectedElection = elections.find(item => item.id === selectedElectionId) ?? null;
  const pollingUnit = selectedElection?.pollingUnits[0] ?? null;
  const gateOpen = !!selectedElection && !!pollingUnit;
  const validText = title.trim().length >= 5 && title.trim().length <= 120
    && description.trim().length >= 10 && description.trim().length <= 2000;
  const canSubmit = gateOpen && !!category && validText && !!capture && !submitting;

  useEffect(() => {
    captureRef.current = capture;
  }, [capture]);

  useEffect(() => () => {
    if (captureRef.current) revokePreview(captureRef.current.previewUrl);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setSessionLoading(true);
      setSessionError(null);
      try {
        const response = await fetch(`${API}/trusted-results/session`, { credentials: 'include' });
        if (response.status === 401) {
          if (!cancelled) setSession(null);
          return;
        }
        const data = await response.json().catch(() => ({})) as Partial<Session> & { error?: string };
        if (!response.ok) throw new Error(data.error ?? `Session error ${response.status}`);
        if (data.role !== 'eyewitness' || !data.userId || !data.displayName) {
          throw new Error('An eyewitness account is required.');
        }
        if (!cancelled) setSession(data as Session);
      } catch (reason) {
        if (!cancelled) setSessionError(reason instanceof Error ? reason.message : 'Failed to establish eyewitness session.');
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
      const response = await fetch(`${API}/trusted-results/session`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(demo
          ? { role: 'eyewitness', demo: true }
          : { role: 'eyewitness', email: signInEmail, password: signInPassword }),
      });
      const data = await response.json().catch(() => ({})) as Partial<Session> & { error?: string };
      if (!response.ok) throw new Error(data.error ?? `Sign-in failed (${response.status})`);
      if (data.role !== 'eyewitness' || !data.userId || !data.displayName) {
        throw new Error('The server returned an invalid eyewitness session.');
      }
      setSession(data as Session);
      setSignInPassword('');
    } catch (reason) {
      setSessionError(reason instanceof Error ? reason.message : 'Eyewitness sign-in failed.');
    } finally {
      setSignInLoading(false);
    }
  }

  const fetchReports = useCallback(async (showLoading = false) => {
    if (!session) return;
    if (showLoading) setReportsLoading(true);
    try {
      const response = await fetch(`${API}/trusted-results/incidents?mine=1`, { credentials: 'include' });
      const json = await response.json().catch(() => ({})) as { incidents?: Incident[]; error?: string };
      if (!response.ok) throw new Error(json.error ?? `Reports fetch error ${response.status}`);
      setIncidents((json.incidents ?? []).map(item => ({
        ...item,
        status: item.status === 'approved' || item.status === 'rejected' ? item.status : 'pending',
      })));
      setReportsError(null);
    } catch (reason) {
      setReportsError(reason instanceof Error ? reason.message : 'Failed to fetch your reports.');
    } finally {
      if (showLoading) setReportsLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    setElectionsLoading(true);
    setElectionsError(null);
    void fetch(`${API}/trusted-results/elections?status=active`, { credentials: 'include' })
      .then(async response => {
        const json = await response.json().catch(() => ({})) as { elections?: ActiveElection[]; error?: string };
        if (!response.ok) throw new Error(json.error ?? `Elections fetch error ${response.status}`);
        if (!cancelled) setElections((json.elections ?? []).filter(item => item.status === 'active'));
      })
      .catch(reason => {
        if (!cancelled) setElectionsError(reason instanceof Error ? reason.message : 'Failed to fetch active elections.');
      })
      .finally(() => {
        if (!cancelled) setElectionsLoading(false);
      });
    void fetchReports(true);
    const poll = window.setInterval(() => void fetchReports(false), 12000);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [session, fetchReports]);

  function replaceCapture(next: CaptureResult | null) {
    if (capture) revokePreview(capture.previewUrl);
    setCapture(next);
    setSubmitError(null);
  }

  function clearForm() {
    setCategory('');
    setSeverity('medium');
    setTitle('');
    setDescription('');
    replaceCapture(null);
    setSubmittedId(null);
  }

  async function submitReport(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit || !selectedElection || !pollingUnit || !capture) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const form = new FormData();
      form.append('electionId', selectedElection.id);
      form.append('pollingUnitId', pollingUnit.id);
      form.append('category', category);
      form.append('severity', severity);
      form.append('title', title.trim());
      form.append('description', description.trim());
      form.append('capturedAt', capture.meta.capturedAt);
      form.append('locationCapturedAt', capture.meta.locationCapturedAt);
      form.append('latitude', String(capture.meta.latitude));
      form.append('longitude', String(capture.meta.longitude));
      form.append('accuracy', String(capture.meta.accuracy));
      form.append('photo', capture.blob, `incident-${Date.now()}.jpg`);
      const response = await fetch(`${API}/trusted-results/incidents`, {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      const json = await response.json().catch(() => ({})) as { id?: string; error?: string };
      if (!response.ok) throw new Error(json.error ?? `Submission failed (${response.status})`);
      if (!json.id) throw new Error('The server did not return an incident reference.');
      setSubmittedId(json.id);
      await fetchReports(false);
    } catch (reason) {
      setSubmitError(reason instanceof Error ? reason.message : 'Incident submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (sessionLoading) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-12 text-center">
        <RefreshCw size={28} className="mx-auto mb-3 animate-spin text-accent" />
        <p className="text-sm text-muted">Checking eyewitness session…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-12">
        <div className="card mx-auto max-w-md p-6 sm:p-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10"><ShieldCheck size={24} className="text-accent" /></div>
          <h1 className="font-display text-xl font-bold text-primary">Eyewitness sign in</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">Use your approved reporter account. Your assignment determines which polling unit can be reported.</p>
          {sessionError && <div className="mt-4"><ErrorBanner title="Sign-in failed" body={sessionError} /></div>}
          <form className="mt-5 space-y-4" onSubmit={event => { event.preventDefault(); void signInEyewitness(); }}>
            <div>
              <label className="reg-label" htmlFor="incident-email">Email</label>
              <input id="incident-email" type="email" autoComplete="username" required className="input-field" value={signInEmail} onChange={event => setSignInEmail(event.target.value)} />
            </div>
            <div>
              <label className="reg-label" htmlFor="incident-password">Password</label>
              <input id="incident-password" type="password" autoComplete="current-password" minLength={12} required className="input-field" value={signInPassword} onChange={event => setSignInPassword(event.target.value)} />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={signInLoading}>{signInLoading ? 'Signing in…' : 'Sign in securely'}</button>
          </form>
          {process.env.NODE_ENV === 'development' && (
            <button type="button" className="btn-secondary mt-3 w-full" disabled={signInLoading} onClick={() => void signInEyewitness(true)}>Use development demo</button>
          )}
          <button type="button" className="mt-4 text-xs font-semibold text-muted hover:text-primary" onClick={() => { setSessionError(null); setSessionLoading(true); setSessionRefresh(value => value + 1); }}>Check existing session again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="mb-1 flex items-center gap-2">
          <AlertTriangle size={21} className="text-amber-500" />
          <h1 className="font-display text-2xl font-bold text-primary sm:text-3xl">Incident Reports</h1>
        </div>
        <p className="text-sm text-muted">Capture evidence with device GPS and track reports from your assigned polling unit.</p>
      </div>

      <div className="mb-6 flex w-fit gap-1 rounded-xl border border-default bg-dim p-1">
        <button type="button" onClick={() => setActiveTab('report')} className={`rounded-lg px-5 py-2 text-sm font-semibold ${activeTab === 'report' ? 'bg-card text-primary shadow-sm' : 'text-muted'}`}>New Report</button>
        <button type="button" onClick={() => setActiveTab('mine')} className={`rounded-lg px-5 py-2 text-sm font-semibold ${activeTab === 'mine' ? 'bg-card text-primary shadow-sm' : 'text-muted'}`}>My Reports ({incidents.length})</button>
      </div>

      {activeTab === 'report' ? (
        submittedId ? (
          <div className="card mx-auto max-w-md p-8 text-center">
            <CheckCircle2 size={42} className="mx-auto mb-4 text-green-500" />
            <h2 className="font-display text-xl font-bold text-primary">Report submitted</h2>
            <p className="mt-2 text-sm text-muted">Your report with captured device GPS is awaiting review.</p>
            <p className="mt-3 font-mono text-xs font-bold text-primary">Reference: {submittedId}</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" className="btn-secondary" onClick={clearForm}>File another</button>
              <button type="button" className="btn-primary" onClick={() => setActiveTab('mine')}>View My Reports</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitReport} className="grid grid-cols-1 gap-5 lg:grid-cols-5">
            <div className="space-y-5 lg:col-span-3">
              <div className="card p-5">
                <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wide text-primary">Election assignment</h2>
                <label htmlFor="incident-election" className="reg-label">Active election *</label>
                <div className="relative">
                  <select id="incident-election" className="input-field appearance-none pr-9" required value={selectedElectionId} onChange={event => setSelectedElectionId(event.target.value)} disabled={electionsLoading}>
                    <option value="">{electionsLoading ? 'Loading active elections…' : 'Select an active election'}</option>
                    {elections.map(election => (
                      <option key={election.id} value={election.id}>
                        {election.name} · {election.type}{election.pollingUnits[0] ? ` · ${election.pollingUnits[0].name}` : ' · Awaiting PU assignment'}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
                </div>
                {electionsError && <div className="mt-3"><ErrorBanner title="Active elections unavailable" body={electionsError} /></div>}
                {!electionsLoading && !electionsError && elections.length === 0 && <p className="mt-3 text-xs text-muted">There are no active elections right now.</p>}
                {selectedElection && !pollingUnit && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-300">
                    <Clock size={14} className="mt-0.5 shrink-0" />
                    <p><strong>Awaiting polling-unit assignment.</strong> You can view this active election, but reporting remains locked until an administrator assigns your PU.</p>
                  </div>
                )}
                {pollingUnit && (
                  <div className="mt-4 rounded-xl border border-green-500/20 bg-green-500/5 p-3 text-xs text-green-700 dark:text-green-300">
                    <p className="font-bold">Assigned polling unit</p>
                    <p className="mt-1">{pollingUnit.code ? `${pollingUnit.code} · ` : ''}{pollingUnit.name} · {pollingUnit.ward}, {pollingUnit.lga}, {pollingUnit.state}</p>
                  </div>
                )}
              </div>

              <fieldset disabled={!gateOpen} className={`card space-y-4 p-5 ${gateOpen ? '' : 'select-none opacity-50'}`}>
                <h2 className="font-display text-sm font-bold uppercase tracking-wide text-primary">Incident details</h2>
                <div>
                  <label className="reg-label" htmlFor="incident-category">Incident category *</label>
                  <select id="incident-category" required className="input-field" value={category} onChange={event => setCategory(event.target.value)}>
                    <option value="">Select a category</option>
                    {CATEGORIES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </div>
                <div>
                  <span className="reg-label">Severity *</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['low', 'medium', 'high'] as const).map(value => (
                      <button key={value} type="button" onClick={() => setSeverity(value)} aria-pressed={severity === value} className={`rounded-xl border px-3 py-2 text-xs font-bold capitalize ${severity === value ? 'border-accent bg-accent/10 text-accent' : 'border-default text-muted'}`}>{value}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="reg-label" htmlFor="incident-title">Concise title *</label>
                  <input id="incident-title" className="input-field" required minLength={5} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} placeholder="Briefly state what happened" />
                  <p className="mt-1 text-right text-[10px] text-muted">{title.length}/120</p>
                </div>
                <div>
                  <label className="reg-label" htmlFor="incident-description">Detailed description *</label>
                  <textarea id="incident-description" className="input-field min-h-32 resize-y" required minLength={10} maxLength={2000} value={description} onChange={event => setDescription(event.target.value)} placeholder="Describe what you directly observed, including the sequence of events." />
                  <p className="mt-1 text-right text-[10px] text-muted">{description.length}/2000</p>
                </div>
              </fieldset>
            </div>

            <div className="space-y-5 lg:col-span-2">
              <div className="card p-5">
                <h2 className="mb-2 font-display text-sm font-bold uppercase tracking-wide text-primary">Photo evidence *</h2>
                <p className="mb-4 text-xs leading-relaxed text-muted">Take one live photo. Device GPS and capture time are sent with the image; the server applies the authoritative stored-image stamp.</p>
                <CameraCapture capture={capture} disabled={!gateOpen} onCapture={value => replaceCapture(value)} onRemove={() => replaceCapture(null)} />
              </div>
              {submitError && <ErrorBanner title="Report not submitted" body={submitError} />}
              <button type="submit" className="btn-primary flex w-full items-center justify-center gap-2" disabled={!canSubmit}>
                {submitting ? <RefreshCw size={16} className="animate-spin" /> : <Send size={16} />}
                {submitting ? 'Submitting…' : 'Submit incident report'}
              </button>
              {!gateOpen && <p className="text-center text-[11px] text-muted">Select an assigned active election to unlock reporting.</p>}
            </div>
          </form>
        )
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-primary">My Reports</h2>
              <p className="text-xs text-muted">Updates automatically while this page is open.</p>
            </div>
            <button type="button" className="btn-secondary flex items-center gap-1.5 text-xs" disabled={reportsLoading} onClick={() => void fetchReports(true)}>
              <RefreshCw size={13} className={reportsLoading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
          {reportsError && (
            <div className="mb-4">
              <ErrorBanner title="Reports unavailable" body={reportsError} />
              <button type="button" className="btn-secondary mt-3 text-xs" onClick={() => void fetchReports(true)}>Try again</button>
            </div>
          )}
          {reportsLoading && incidents.length === 0 ? (
            <div className="card p-10 text-center"><RefreshCw size={24} className="mx-auto mb-3 animate-spin text-accent" /><p className="text-sm text-muted">Loading your reports…</p></div>
          ) : !reportsError && incidents.length === 0 ? (
            <div className="card p-10 text-center"><Camera size={28} className="mx-auto mb-3 text-muted" /><p className="font-bold text-primary">No incident reports yet</p><p className="mt-1 text-sm text-muted">Reports with captured device GPS will appear here.</p></div>
          ) : (
            <div className="grid grid-cols-1 gap-5">{incidents.map(incident => <IncidentCard key={incident.id} incident={incident} />)}</div>
          )}
        </section>
      )}
    </div>
  );
}