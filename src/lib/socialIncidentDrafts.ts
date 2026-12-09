/**
 * socialIncidentDrafts.ts
 *
 * Pure, deterministic social-content generator for verified election incident
 * reports.  It accepts only an admin-composed PublicIncidentSummary (no raw
 * reporter fields, phone, IDs, coordinates, exact address, PU name/code, raw
 * evidence captions/timestamps, or raw descriptions) and returns ready-to-edit
 * draft text for X, Instagram, and YouTube.
 *
 * Privacy rules enforced by the input type:
 *   – No reporter fields  (name / role / phone / id)
 *   – No exact address / PU name / PU code / coordinates
 *   – Evidence referenced only as ordinal labels ("Approved media 1") when
 *     the admin has explicitly marked each item as cleared; URLs/captions
 *     are never included in generated text.
 */

/* ─── Domain types ──────────────────────────────────────────────────────── */

/** Safe subset of a verified incident that the admin explicitly curates. */
export interface PublicIncidentSummary {
  /** Admin-written public-facing description (not the raw reporter description) */
  publicSummary: string;
  /** Category of incident – coarse enough to be public */
  category: string;
  /** Severity level */
  severity: 'low' | 'medium' | 'high';
  /** Election type, e.g. "Presidential" */
  electionType: string;
  /** Approximate location: state name only (no PU code/name/exact address) */
  state: string;
  /** LGA is optional; omit if too granular */
  lga?: string;
  /** Original 1-based positions of approved evidence items (no IDs, URLs, or captions) */
  approvedMediaOrdinals: number[];
  /** Matching resource links the admin has selected for sharing */
  resourceLinks: ResourceLink[];
}

export interface ResourceLink {
  label: string;
  url: string;
}

/** Generated draft for all three platforms */
export interface SocialDrafts {
  x: XDrafts;
  instagram: InstagramDraft;
  youtube: YouTubeDraft;
}

export interface XDrafts {
  /** Lead tweet ≤ 280 characters */
  lead: string;
  /** 2–4 follow-up tweets */
  followUps: string[];
}

export interface InstagramDraft {
  caption: string;
  /** 3–5 carousel slide text items */
  carousel: string[];
}

export interface YouTubeDraft {
  /** 15–30 s hook script */
  hook: string;
  /** 3–5 content beats */
  beats: string[];
  /** Resource links echoed back for the description */
  resourceLinks: ResourceLink[];
}

/* ─── Internal helpers ──────────────────────────────────────────────────── */

/** Severity badge words used in copy */
const SEV_WORD: Record<'low' | 'medium' | 'high', string> = {
  low: 'minor',
  medium: 'significant',
  high: 'serious',
};

/** Emoji that matches severity (deterministic) */
const SEV_EMOJI: Record<'low' | 'medium' | 'high', string> = {
  low: '🟡',
  medium: '🟠',
  high: '🔴',
};

/** Ordinal media label */
function mediaLabel(n: number): string {
  return `Approved media ${n}`;
}

/** Build a short location string without exact PU details */
function locationPhrase(state: string, lga?: string): string {
  return lga ? `${lga}, ${state}` : state;
}

/**
 * Media reference block.  If count > 0, adds a note about cleared items
 * using only ordinal labels — never URLs, IDs, or captions.
 */
function mediaBlock(ordinals: number[]): string {
  if (ordinals.length === 0) return '';
  const labels = ordinals.map(mediaLabel).join(' | ');
  return `\n\nCleared visual evidence: ${labels}`;
}

/* ─── Main generator ────────────────────────────────────────────────────── */

/**
 * generateSocialDrafts
 *
 * Pure function: same input → same output.
 * Does NOT accept raw incident-record fields.
 */
export function generateSocialDrafts(summary: PublicIncidentSummary): SocialDrafts {
  const loc = locationPhrase(summary.state, summary.lga);
  const sevWord = SEV_WORD[summary.severity];
  const sevEmoji = SEV_EMOJI[summary.severity];
  const cat = summary.category;
  const election = summary.electionType;
  const approvedMediaOrdinals = [...new Set(
    summary.approvedMediaOrdinals.filter(value => Number.isInteger(value) && value > 0),
  )].sort((a, b) => a - b);
  const approvedMediaCount = approvedMediaOrdinals.length;
  const hasMedia = approvedMediaCount > 0;

  /* ── X drafts ─────────────────────────────────────────────────────────── */

  // Lead tweet – must be ≤ 280 chars.  We build it, then enforce length.
  const xLeadRaw = `${sevEmoji} [${election}] A reviewed ${cat.toLowerCase()} report from ${loc}: ${summary.publicSummary} #NigeriaElection #ElectionWatch`;
  const xLead = xLeadRaw.length <= 280 ? xLeadRaw : xLeadRaw.slice(0, 277) + '…';

  const xFollowUps: string[] = [];

  // Follow-up 1 – location + severity context
  xFollowUps.push(
    `📍 Location: ${loc} | Severity: ${sevWord.toUpperCase()} | Election: ${election}\n\nWe're monitoring developments closely and will update as verified information becomes available.`
  );

  // Follow-up 2 – evidence note (only if media present)
  if (hasMedia) {
    const mediaList = approvedMediaOrdinals.map(mediaLabel).join(', ');
    xFollowUps.push(`📷 Cleared visual documentation available for this report (${mediaList}).`);
  } else {
    xFollowUps.push(`ℹ️ No media has been cleared for public release on this incident. Updates to follow.`);
  }

  // Follow-up 3 – call to action + first resource link if available
  const ctaLink = summary.resourceLinks[0]?.url ?? 'https://www.ngelectionpolls.org';
  const ctaLabel = summary.resourceLinks[0]?.label ?? 'NGelectionpolls';
  xFollowUps.push(
    `🔗 For live results, incident reports, and full coverage follow us at ${ctaLink}\n\n— ${ctaLabel} | #NGVotes #ElectionIntegrity`
  );

  // Follow-up 4 – transparency note (always included)
  xFollowUps.push(
    `ℹ️ This report was reviewed and approved for public release by the NGelectionpolls moderation team. Reporter identity and exact polling-unit details are not included in this draft.`
  );

  /* ── Instagram draft ──────────────────────────────────────────────────── */

  const igCaption = [
    `${sevEmoji} ${cat.toUpperCase()} INCIDENT — ${loc}`,
    '',
    summary.publicSummary,
    '',
    `Election: ${election} | Severity: ${sevWord}`,
    hasMedia ? `\n${mediaBlock(approvedMediaOrdinals).trim()}` : '',
    '',
    '──────────────────',
    'Stay informed with verified, citizen-powered election monitoring.',
    '',
    '#NigeriaElection #ElectionWatch #NGVotes #VoterRights #ElectionIntegrity #Democracy',
  ].filter(Boolean).join('\n');

  const igCarousel: string[] = [
    // Slide 1 – headline
    `${sevEmoji} ${cat} Incident\n${loc} | ${election}`,
    // Slide 2 – what happened
    `What happened:\n\n${summary.publicSummary}`,
    // Slide 3 – severity + context
    `Severity: ${sevWord.toUpperCase()}\n\nThis report has been reviewed and approved for public release by the NGelectionpolls moderation team.`,
  ];

  if (hasMedia) {
    igCarousel.push(
      `Cleared visual evidence:\n\n${approvedMediaOrdinals.map(value => `• ${mediaLabel(value)}`).join('\n')}`
    );
  }

  igCarousel.push(
    `Follow NGelectionpolls for real-time, verified election coverage.\n\n${summary.resourceLinks.map(l => l.url).join('\n') || 'www.ngelectionpolls.org'}`
  );

  /* ── YouTube hook + beats ─────────────────────────────────────────────── */

  const ytHook = `${sevEmoji} A ${sevWord} ${cat.toLowerCase()} report from ${loc} has been reviewed for public release during the ${election} election. Here is what we know.`;

  const ytBeats: string[] = [
    `WHAT HAPPENED: ${summary.publicSummary}`,
    `LOCATION & CONTEXT: The incident occurred in ${loc} during the ${election} election. Severity is rated ${sevWord}.`,
    hasMedia
      ? `EVIDENCE: ${approvedMediaCount} cleared visual item${approvedMediaCount > 1 ? 's' : ''} ${approvedMediaCount > 1 ? 'have' : 'has'} been approved for public documentation (${approvedMediaOrdinals.map(mediaLabel).join(', ')}).`
      : `EVIDENCE: No media has been cleared for public release at this time.`,
    `WHAT WE KNOW: This report has been reviewed and approved for publication by the NGelectionpolls moderation team. Reporter identity and exact location details are excluded.`,
    `NEXT STEPS: Follow the voter-rights and incident-guidance links in the description, and check NGelectionpolls for updates.`,
  ];

  const ytResources: ResourceLink[] = summary.resourceLinks.length > 0
    ? summary.resourceLinks
    : [{ label: 'NGelectionpolls — Live Results & Incidents', url: 'https://www.ngelectionpolls.org' }];

  return {
    x: { lead: xLead, followUps: xFollowUps },
    instagram: { caption: igCaption, carousel: igCarousel },
    youtube: { hook: ytHook, beats: ytBeats, resourceLinks: ytResources },
  };
}

/* ─── Safety-guard helpers (used in tests + component) ─────────────────── */

/** General unsafe patterns that must never appear in generated or copied text. */
const UNSAFE_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: 'GPS coordinates', pattern: /\b-?\d{1,2}\.\d{4,}\s*[,/]\s*-?\d{1,3}\.\d{4,}\b/ },
  { label: 'GPS coordinates', pattern: /\b(?:lat(?:itude)?|lon(?:gitude)?|gps)\s*[:=]?\s*-?\d{1,3}\.\d{4,}\b/i },
  { label: 'email address', pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { label: 'phone number', pattern: /\+?\d[\d\s().-]{8,}\d/ },
  { label: 'reporter ID', pattern: /\bEWR-\d{4}-[\w-]+\b/i },
  { label: 'evidence ID', pattern: /\bEV-\d{4}-[\w-]+\b/i },
  { label: 'report ID', pattern: /\bRPT-\d{4,}\b/i },
  { label: 'polling-unit code', pattern: /\bPU(?:\s+|[-#:])?\d{2,}\b/i },
  { label: 'incident timestamp', pattern: /\b\d{1,2}[/.:-]\d{1,2}[/.:-]\d{2,4}\b/ },
  { label: 'incident timestamp', pattern: /\b\d{1,2}:\d{2}\s*(?:am|pm)\b/i },
  { label: 'named reporter', pattern: /\b(?:reported|submitted|captured)\s+by\s+[\p{L}'-]+(?:\s+[\p{L}'-]+){1,3}\b/iu },
  { label: 'street address', pattern: /\b\d{1,5}\s+[\p{L}][\p{L}\s.'-]{2,}\s(?:street|st|road|rd|avenue|ave|lane|close|drive|way)\b/iu },
];

function normaliseForMatch(value: string): string {
  return value.toLocaleLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Return human-readable privacy findings for text. `blockedTerms` should be
 * projected from the selected report's private fields (reporter identity,
 * exact PU/address, evidence metadata, IDs and timestamps).
 */
export function findUnsafeData(text: string, blockedTerms: string[] = []): string[] {
  const findings = UNSAFE_PATTERNS
    .filter(({ pattern }) => pattern.test(text))
    .map(({ label }) => label);

  const normalisedText = normaliseForMatch(text);
  const containsPrivateSourceTerm = blockedTerms.some(term => {
    const normalisedTerm = normaliseForMatch(term);
    return normalisedTerm.length >= 4 && normalisedText.includes(normalisedTerm);
  });
  if (containsPrivateSourceTerm) findings.push('private report detail');

  return [...new Set(findings)];
}

/**
 * Returns true if the string contains any unsafe (PII/sensitive) pattern.
 * Used in tests and optionally in the component as a safeguard.
 */
export function containsUnsafeData(text: string, blockedTerms: string[] = []): boolean {
  return findUnsafeData(text, blockedTerms).length > 0;
}

/**
 * Validate that all generated text blobs are free of unsafe patterns.
 * Returns an array of violation descriptions (empty = clean).
 */
export function auditDrafts(drafts: SocialDrafts, blockedTerms: string[] = []): string[] {
  const violations: string[] = [];

  const check = (label: string, text: string) => {
    const findings = findUnsafeData(text, blockedTerms);
    if (findings.length > 0) violations.push(`${label}: ${findings.join(', ')}`);
  };

  check('x.lead', drafts.x.lead);
  drafts.x.followUps.forEach((t, i) => check(`x.followUps[${i}]`, t));
  check('instagram.caption', drafts.instagram.caption);
  drafts.instagram.carousel.forEach((t, i) => check(`instagram.carousel[${i}]`, t));
  check('youtube.hook', drafts.youtube.hook);
  drafts.youtube.beats.forEach((t, i) => check(`youtube.beats[${i}]`, t));

  return violations;
}
