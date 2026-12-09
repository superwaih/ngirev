'use client';

/**
 * SocialContentGenerator
 *
 * Admin UI for generating social-media drafts from a verified incident report.
 *
 * Privacy gates enforced before generation:
 *   1. Report must be status === 'verified'
 *   2. Admin must write a public summary (replaces the raw description)
 *   3. Admin must tick an explicit PII-review confirmation checkbox
 *   4. Evidence is EXCLUDED by default; admin must manually mark each item
 *      as "cleared".  Generated text references cleared items only by ordinal
 *      label ("Approved media 1") — never by URL, caption, ID, or timestamp.
 */

import { useState, useCallback, useEffect } from 'react';
import {
  Share2, MessageSquareText, Images, Video, Copy, Check,
  AlertTriangle, ShieldCheck, Edit3, Image as ImageIcon,
  ChevronDown, ChevronUp, Info, Sparkles, Eye, EyeOff,
} from 'lucide-react';
import { SectionCard } from '@/components/super-admin/ui';
import {
  generateSocialDrafts,
  auditDrafts,
  findUnsafeData,
  type PublicIncidentSummary,
  type SocialDrafts,
  type ResourceLink,
} from '@/lib/socialIncidentDrafts';
import { SITE_URL } from '@/lib/siteConfig';

/* ─── Props ─────────────────────────────────────────────────────────────── */

export interface SocialContentReport {
  id: string;
  status: string;
  category: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  electionType: string;
  state: string;
  lga: string;
  ward: string;
  puCode: string;
  puName: string;
  address: string;
  reporter: string;
  reporterId: string;
  reporterRole: string;
  reporterPhone: string;
  reporterEmail?: string;
  capturedAt: string;
  evidence: Array<{
    id: string;
    type?: string;
    url: string;
    caption: string;
    takenAt: string;
  }>;
}

interface Props {
  report: SocialContentReport;
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export default function SocialContentGenerator({ report }: Props) {
  /* ── State ─────────────────────────────────────────────────────────────── */
  const [publicSummary, setPublicSummary] = useState('');
  const [piiConfirmed, setPiiConfirmed] = useState(false);
  const [clearedEvidence, setClearedEvidence] = useState<Set<string>>(new Set());
  const [drafts, setDrafts] = useState<SocialDrafts | null>(null);
  const [auditViolations, setAuditViolations] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'x' | 'instagram' | 'youtube'>('x');

  /* Editable draft copies */
  const [xLead, setXLead] = useState('');
  const [xFollowUps, setXFollowUps] = useState<string[]>([]);
  const [igCaption, setIgCaption] = useState('');
  const [igCarousel, setIgCarousel] = useState<string[]>([]);
  const [ytHook, setYtHook] = useState('');
  const [ytBeats, setYtBeats] = useState<string[]>([]);

  const blockedTerms = [
    report.id,
    report.reporter,
    report.reporterId,
    report.reporterRole,
    report.reporterPhone,
    report.reporterEmail ?? '',
    report.ward,
    report.puCode,
    report.puName,
    report.address,
    report.capturedAt,
    ...report.evidence.flatMap(evidence => [
      evidence.id,
      evidence.url,
      evidence.caption,
      evidence.takenAt,
    ]),
  ];
  const publicSummaryViolations = publicSummary.trim()
    ? findUnsafeData(publicSummary, blockedTerms)
    : [];

  useEffect(() => {
    setDrafts(null);
    setAuditViolations([]);
  }, [publicSummary, piiConfirmed, clearedEvidence]);

  /* ── Gate: only verified reports */
  if (report.status !== 'verified') {
    return (
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-4 flex items-start gap-3">
        <AlertTriangle size={16} className="text-amber-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">Report not yet verified</p>
          <p className="text-xs text-muted mt-0.5">Social content can only be generated for verified reports. Approve this report first.</p>
        </div>
      </div>
    );
  }

  /* ── Helpers ────────────────────────────────────────────────────────────── */
  const canGenerate = publicSummary.trim().length > 0
    && piiConfirmed
    && publicSummaryViolations.length === 0;

  function toggleEvidence(id: string) {
    setClearedEvidence(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const resourceLinks: ResourceLink[] = [
    { label: 'Know Your Rights at the Polling Unit', url: `${SITE_URL}/rights` },
    { label: 'Election Monitoring Resources', url: `${SITE_URL}/resources` },
  ];

  function handleGenerate() {
    const summaryViolations = findUnsafeData(publicSummary, blockedTerms);
    if (summaryViolations.length > 0) {
      setDrafts(null);
      setAuditViolations(summaryViolations.map(reason => `public summary: ${reason}`));
      return;
    }

    const summary: PublicIncidentSummary = {
      publicSummary: publicSummary.trim(),
      category: report.category,
      severity: report.severity,
      electionType: report.electionType,
      state: report.state,
      lga: report.lga,
      approvedMediaOrdinals: report.evidence.flatMap((evidence, index) =>
        clearedEvidence.has(evidence.id) ? [index + 1] : [],
      ),
      resourceLinks,
    };

    const generated = generateSocialDrafts(summary);
    const violations = auditDrafts(generated, blockedTerms);
    setAuditViolations(violations);

    if (violations.length === 0) {
      setDrafts(generated);
      setXLead(generated.x.lead);
      setXFollowUps([...generated.x.followUps]);
      setIgCaption(generated.instagram.caption);
      setIgCarousel([...generated.instagram.carousel]);
      setYtHook(generated.youtube.hook);
      setYtBeats([...generated.youtube.beats]);
    }
  }

  /* ── Render ─────────────────────────────────────────────────────────────── */
  return (
    <div className="flex flex-col gap-4">
      {/* ── Section header */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
          <Share2 size={15} className="text-accent" />
        </div>
        <div>
          <p className="text-sm font-bold text-primary">Generate Social Content</p>
          <p className="text-xs text-muted">Create platform-ready drafts from this verified incident.</p>
        </div>
      </div>

      {/* ── Privacy-gate notice */}
      <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 px-3.5 py-3 flex items-start gap-2.5">
        <ShieldCheck size={14} className="text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700 dark:text-blue-300 leading-snug">
          <strong>Privacy review required.</strong> You must write a new public-facing summary (the raw reporter description is never used) and confirm PII review before drafts can be generated.
          Evidence is excluded by default — each item must be manually approved below.
        </p>
      </div>

      {/* ── Step 1: Public summary */}
      <SectionCard title="Step 1 — Public summary" subtitle="Write what the public should read (not the raw reporter description)">
        <div className="flex items-start gap-1.5 mb-2">
          <Info size={13} className="text-muted shrink-0 mt-0.5" />
          <p className="text-[11px] text-muted leading-snug">
            Do not include: reporter name/role/phone/ID, exact polling-unit code or name, street address, GPS coordinates, or any identifying evidence details.
          </p>
        </div>
        <textarea
          value={publicSummary}
          onChange={e => {
            setPublicSummary(e.target.value);
            setPiiConfirmed(false);
          }}
          placeholder="e.g. A disruption was reported at a polling unit in the area. Security personnel intervened and order was restored. Voting continued after a brief pause."
          rows={4}
          className="w-full rounded-xl border border-default bg-page text-sm text-primary px-3.5 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed placeholder:text-muted"
        />
        {publicSummaryViolations.length > 0 && (
          <p className="text-xs text-red-600 dark:text-red-400 mt-1.5 flex items-start gap-1">
            <AlertTriangle size={12} className="shrink-0 mt-0.5" />
            Remove private report details before continuing: {publicSummaryViolations.join(', ')}.
          </p>
        )}
        <p className="text-[11px] text-muted mt-1.5">
          Location context available for copy: <span className="font-semibold text-primary">{report.state}{report.lga ? `, ${report.lga}` : ''}</span> · Election: <span className="font-semibold text-primary">{report.electionType}</span> · Category: <span className="font-semibold text-primary">{report.category}</span> · Severity: <span className="font-semibold text-primary">{report.severity}</span>
        </p>
      </SectionCard>

      {/* ── Step 2: Evidence opt-in */}
      <SectionCard
        title="Step 2 — Evidence clearance"
        subtitle="Media is excluded by default. Tick each item you have reviewed and cleared for public use."
      >
        {report.evidence.length === 0 ? (
          <p className="text-xs text-muted flex items-center gap-1.5"><ImageIcon size={13} /> No evidence attached to this report.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {report.evidence.map((e, i) => {
              const cleared = clearedEvidence.has(e.id);
              return (
                <label
                  key={e.id}
                  className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${cleared ? 'border-green-500/40 bg-green-500/5' : 'border-default bg-dim/20 hover:bg-dim/40'}`}
                >
                  <input
                    type="checkbox"
                    checked={cleared}
                    onChange={() => toggleEvidence(e.id)}
                    className="mt-0.5 accent-green-600 w-4 h-4 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-primary">
                      {cleared ? <span className="text-green-600 dark:text-green-400">✓ Cleared as "Approved media {i + 1}"</span> : `Item ${i + 1} — excluded`}
                    </p>
                    {/* Show only ordinal + existence, never URL, ID, caption or timestamp */}
                    <p className="text-[11px] text-muted mt-0.5">
                      {cleared
                        ? 'This item will be referenced in generated text only as an ordinal label — URL, ID, caption and timestamp are never included.'
                        : 'Check to clear this item for public reference. Once cleared, it will be labelled "Approved media ' + (i + 1) + '" in generated text.'}
                    </p>
                  </div>
                  {cleared ? (
                    <Eye size={14} className="text-green-500 shrink-0 mt-0.5" />
                  ) : (
                    <EyeOff size={14} className="text-muted shrink-0 mt-0.5" />
                  )}
                </label>
              );
            })}
            <p className="text-[11px] text-muted mt-1 flex items-center gap-1.5">
              <ShieldCheck size={12} className="text-green-500" />
              {clearedEvidence.size} of {report.evidence.length} items cleared for public reference
            </p>
          </div>
        )}
      </SectionCard>

      {/* ── Step 3: PII confirmation */}
      <div className={`rounded-xl border px-3.5 py-3 transition-colors ${piiConfirmed ? 'border-green-500/40 bg-green-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={piiConfirmed}
            onChange={e => setPiiConfirmed(e.target.checked)}
            disabled={publicSummaryViolations.length > 0}
            className="mt-0.5 accent-green-600 w-4 h-4 shrink-0"
          />
          <div>
            <p className="text-sm font-semibold text-primary">Step 3 — PII review confirmation</p>
            <p className="text-xs text-muted mt-0.5 leading-snug">
              I confirm the public summary above contains no personally identifiable information — no reporter name, phone, ID, exact polling-unit code, street address, or GPS coordinates.
              Evidence has been reviewed and only cleared items are included.
            </p>
          </div>
        </label>
      </div>

      {/* ── Generate button */}
      <button
        onClick={handleGenerate}
        disabled={!canGenerate}
        className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold bg-accent text-white transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Sparkles size={15} />
        Generate drafts
      </button>

      {/* ── Audit violations */}
      {auditViolations.length > 0 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 px-3.5 py-3">
          <p className="text-sm font-bold text-red-600 dark:text-red-400 flex items-center gap-2"><AlertTriangle size={14} /> Generation blocked — unsafe data detected</p>
          <ul className="mt-1 text-xs text-muted list-disc list-inside">
            {auditViolations.map(v => <li key={v}>{v}</li>)}
          </ul>
        </div>
      )}

      {/* ── Drafts panel */}
      {drafts && auditViolations.length === 0 && (
        <DraftsPanel
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          xLead={xLead} setXLead={setXLead}
          xFollowUps={xFollowUps} setXFollowUps={setXFollowUps}
          igCaption={igCaption} setIgCaption={setIgCaption}
          igCarousel={igCarousel} setIgCarousel={setIgCarousel}
          ytHook={ytHook} setYtHook={setYtHook}
          ytBeats={ytBeats} setYtBeats={setYtBeats}
          resourceLinks={drafts.youtube.resourceLinks}
          blockedTerms={blockedTerms}
        />
      )}
    </div>
  );
}

/* ─── Drafts panel ──────────────────────────────────────────────────────── */

interface DraftsPanelProps {
  activeTab: 'x' | 'instagram' | 'youtube';
  setActiveTab: (t: 'x' | 'instagram' | 'youtube') => void;
  xLead: string; setXLead: (v: string) => void;
  xFollowUps: string[]; setXFollowUps: (v: string[]) => void;
  igCaption: string; setIgCaption: (v: string) => void;
  igCarousel: string[]; setIgCarousel: (v: string[]) => void;
  ytHook: string; setYtHook: (v: string) => void;
  ytBeats: string[]; setYtBeats: (v: string[]) => void;
  resourceLinks: ResourceLink[];
  blockedTerms: string[];
}

const PLATFORM_TABS: { key: 'x' | 'instagram' | 'youtube'; label: string; icon: React.ElementType }[] = [
  { key: 'x', label: 'X (Twitter)', icon: MessageSquareText },
  { key: 'instagram', label: 'Instagram', icon: Images },
  { key: 'youtube', label: 'YouTube', icon: Video },
];

function DraftsPanel({
  activeTab, setActiveTab,
  xLead, setXLead,
  xFollowUps, setXFollowUps,
  igCaption, setIgCaption,
  igCarousel, setIgCarousel,
  ytHook, setYtHook,
  ytBeats, setYtBeats,
  resourceLinks,
  blockedTerms,
}: DraftsPanelProps) {
  return (
    <SectionCard title="Generated drafts" subtitle="All fields are editable before publishing.">
      {/* Platform tabs */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-dim mb-4 w-fit max-w-full overflow-x-auto">
        {PLATFORM_TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${activeTab === t.key ? 'bg-card text-accent shadow-sm' : 'text-muted hover:text-secondary'}`}
          >
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'x' && (
        <XTab
          lead={xLead} setLead={setXLead}
          followUps={xFollowUps} setFollowUps={setXFollowUps}
          blockedTerms={blockedTerms}
        />
      )}
      {activeTab === 'instagram' && (
        <InstagramTab
          caption={igCaption} setCaption={setIgCaption}
          carousel={igCarousel} setCarousel={setIgCarousel}
          blockedTerms={blockedTerms}
        />
      )}
      {activeTab === 'youtube' && (
        <YouTubeTab
          hook={ytHook} setHook={setYtHook}
          beats={ytBeats} setBeats={setYtBeats}
          resourceLinks={resourceLinks}
          blockedTerms={blockedTerms}
        />
      )}
    </SectionCard>
  );
}

/* ─── X tab ─────────────────────────────────────────────────────────────── */

function XTab({ lead, setLead, followUps, setFollowUps, blockedTerms }: {
  lead: string; setLead: (v: string) => void;
  followUps: string[]; setFollowUps: (v: string[]) => void;
  blockedTerms: string[];
}) {
  const overLimit = lead.length > 280;

  return (
    <div className="flex flex-col gap-4">
      {/* Lead tweet */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="social-x-lead" className="text-[11px] font-bold uppercase tracking-widest text-muted flex items-center gap-1.5">
            <MessageSquareText size={12} className="text-[#1DA1F2]" /> Lead tweet
          </label>
          <span className={`text-[11px] font-data font-semibold ${overLimit ? 'text-red-500' : 'text-muted'}`}>
            {lead.length}/280
          </span>
        </div>
        <textarea
          id="social-x-lead"
          value={lead}
          onChange={e => setLead(e.target.value)}
          rows={3}
          className={`w-full rounded-xl border bg-page text-sm text-primary px-3.5 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed ${overLimit ? 'border-red-500/50' : 'border-default'}`}
        />
        {overLimit && (
          <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertTriangle size={11} /> Lead tweet exceeds 280 characters.</p>
        )}
        <CopyButton text={lead} blockedTerms={blockedTerms} />
      </div>

      {/* Follow-up threads */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2 flex items-center gap-1.5">
          <Edit3 size={12} /> Follow-up tweets ({followUps.length})
        </p>
        <div className="flex flex-col gap-3">
          {followUps.map((fu, i) => (
            <div key={i} className="rounded-xl border border-default bg-dim/20 p-3">
              <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1.5">Thread {i + 2}</p>
              <textarea
                value={fu}
                onChange={e => {
                  const next = [...followUps];
                  next[i] = e.target.value;
                  setFollowUps(next);
                }}
                rows={3}
                className="w-full rounded-lg border border-default bg-page text-sm text-primary px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed"
              />
              <CopyButton text={fu} blockedTerms={blockedTerms} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Instagram tab ──────────────────────────────────────────────────────── */

function InstagramTab({ caption, setCaption, carousel, setCarousel, blockedTerms }: {
  caption: string; setCaption: (v: string) => void;
  carousel: string[]; setCarousel: (v: string[]) => void;
  blockedTerms: string[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Caption */}
      <div>
        <label htmlFor="social-instagram-caption" className="text-[11px] font-bold uppercase tracking-widest text-muted flex items-center gap-1.5 mb-1.5">
          <Images size={12} className="text-pink-500" /> Caption
        </label>
        <textarea
          id="social-instagram-caption"
          value={caption}
          onChange={e => setCaption(e.target.value)}
          rows={8}
          className="w-full rounded-xl border border-default bg-page text-sm text-primary px-3.5 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed"
        />
        <CopyButton text={caption} blockedTerms={blockedTerms} />
      </div>

      {/* Carousel slides */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2 flex items-center gap-1.5">
          <ImageIcon size={12} /> Carousel slides ({carousel.length})
        </p>
        <div className="flex flex-col gap-2.5">
          {carousel.map((slide, i) => (
            <div key={i} className="rounded-xl border border-default bg-dim/20 p-3">
              <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1.5">Slide {i + 1}</p>
              <textarea
                value={slide}
                onChange={e => {
                  const next = [...carousel];
                  next[i] = e.target.value;
                  setCarousel(next);
                }}
                rows={3}
                className="w-full rounded-lg border border-default bg-page text-sm text-primary px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed"
              />
              <CopyButton text={slide} blockedTerms={blockedTerms} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── YouTube tab ────────────────────────────────────────────────────────── */

function YouTubeTab({ hook, setHook, beats, setBeats, resourceLinks, blockedTerms }: {
  hook: string; setHook: (v: string) => void;
  beats: string[]; setBeats: (v: string[]) => void;
  resourceLinks: ResourceLink[];
  blockedTerms: string[];
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Hook */}
      <div>
        <label htmlFor="social-youtube-hook" className="text-[11px] font-bold uppercase tracking-widest text-muted flex items-center gap-1.5 mb-1.5">
          <Video size={12} className="text-red-500" /> Hook (15–30 s)
        </label>
        <textarea
          id="social-youtube-hook"
          value={hook}
          onChange={e => setHook(e.target.value)}
          rows={3}
          className="w-full rounded-xl border border-default bg-page text-sm text-primary px-3.5 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed"
        />
        <CopyButton text={hook} blockedTerms={blockedTerms} />
      </div>

      {/* Beats */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2 flex items-center gap-1.5">
          <Edit3 size={12} /> Content beats ({beats.length})
        </p>
        <div className="flex flex-col gap-2.5">
          {beats.map((beat, i) => (
            <div key={i} className="rounded-xl border border-default bg-dim/20 p-3">
              <p className="text-[10px] font-bold text-muted uppercase tracking-widest mb-1.5">Beat {i + 1}</p>
              <textarea
                value={beat}
                onChange={e => {
                  const next = [...beats];
                  next[i] = e.target.value;
                  setBeats(next);
                }}
                rows={2}
                className="w-full rounded-lg border border-default bg-page text-sm text-primary px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-accent/30 leading-relaxed"
              />
              <CopyButton text={beat} blockedTerms={blockedTerms} />
            </div>
          ))}
        </div>
      </div>

      {/* Resource links */}
      {resourceLinks.length > 0 && (
        <div className="rounded-xl border border-default bg-dim/20 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-muted mb-2 flex items-center gap-1.5">
            <Share2 size={12} /> Description resource links
          </p>
          <ul className="flex flex-col gap-1.5">
            {resourceLinks.map((l, i) => (
              <li key={i} className="text-xs text-secondary leading-snug">
                <span className="font-semibold text-primary">{l.label}:</span>{' '}
                <span className="font-data text-accent break-all">{l.url}</span>
              </li>
            ))}
          </ul>
          <CopyButton
            text={resourceLinks.map(l => `${l.label}: ${l.url}`).join('\n')}
            label="Copy all links"
            blockedTerms={blockedTerms}
          />
        </div>
      )}
    </div>
  );
}

/* ─── Copy button ────────────────────────────────────────────────────────── */

function CopyButton({
  text,
  label = 'Copy',
  blockedTerms,
}: {
  text: string;
  label?: string;
  blockedTerms: string[];
}) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'blocked'>('idle');

  const handleCopy = useCallback(async () => {
    if (findUnsafeData(text, blockedTerms).length > 0) {
      setCopyState('blocked');
      setTimeout(() => setCopyState('idle'), 3000);
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(text);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      // Fallback for environments without clipboard API (e.g. some iframes)
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 2000);
    }
  }, [blockedTerms, text]);

  return (
    <button
      onClick={handleCopy}
      className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-lg px-2.5 py-1.5 border transition-colors ${
        copyState === 'copied'
          ? 'border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400'
          : copyState === 'blocked'
            ? 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400'
            : 'border-default text-muted hover:text-primary hover:bg-dim'
      }`}
    >
      {copyState === 'copied'
        ? <><Check size={11} /> Copied!</>
        : copyState === 'blocked'
          ? <><AlertTriangle size={11} /> Remove private details</>
          : <><Copy size={11} /> {label}</>}
    </button>
  );
}
