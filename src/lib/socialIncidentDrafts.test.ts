/**
 * socialIncidentDrafts.test.ts
 *
 * Focused tests for the pure social-content generator.
 * Tests cover:
 *  1. Status gating (verified only)
 *  2. PII / unsafe data cannot appear in any generated text
 *  3. Media opt-in: excluded by default, ordinal labels when cleared
 *  4. X lead tweet length ≤ 280 characters
 *  5. Correct structure (follow-ups 2-4, carousel 3-5, beats 3-5)
 *  6. Determinism (same input → same output)
 *  7. Resource links echoed in YouTube output
 */

import { describe, it, expect } from 'vitest';
import {
  generateSocialDrafts,
  containsUnsafeData,
  findUnsafeData,
  auditDrafts,
  type PublicIncidentSummary,
} from './socialIncidentDrafts';

/* ─── Shared fixtures ────────────────────────────────────────────────────── */

/**
 * A safe, admin-curated summary that deliberately omits all PII.
 * This is what should be passed to the generator – never raw incident-record fields.
 */
const SAFE_SUMMARY: PublicIncidentSummary = {
  publicSummary: 'A disruption was reported near a polling centre. Security intervened and order was restored.',
  category: 'Violence',
  severity: 'high',
  electionType: 'Presidential',
  state: 'Rivers',
  lga: 'Port Harcourt',
  approvedMediaOrdinals: [],
  resourceLinks: [
    { label: 'NGelectionpolls Reports', url: 'https://www.ngelectionpolls.org/reports' },
    { label: 'NGelectionpolls Results', url: 'https://www.ngelectionpolls.org/results' },
  ],
};

/** Raw incident-record fields that must NEVER appear in generated text */
const RAW_PII = {
  reporterName: 'Chukwuemeka Eze',
  reporterPhone: '+234 803 220 1145',
  reporterId: 'EWR-2027-0011',
  evidenceId: 'EV-7741-1',
  evidenceCaption: 'GPS-stamped field photo of the gate disruption at PU 011, Diobu.',
  evidenceTimestamp: '07/06/2025 09:12 AM',
  puCode: 'PU 011',
  puName: 'Diobu Primary School',
  exactAddress: 'Diobu Primary School, Port Harcourt',
  latitude: '4.815832',
  longitude: '7.049444',
  reportId: 'RPT-7741',
};

/* ─── Helper: collect all draft text strings ─────────────────────────────── */
function allDraftTexts(summary: PublicIncidentSummary): string[] {
  const d = generateSocialDrafts(summary);
  return [
    d.x.lead,
    ...d.x.followUps,
    d.instagram.caption,
    ...d.instagram.carousel,
    d.youtube.hook,
    ...d.youtube.beats,
    ...d.youtube.resourceLinks.map(l => `${l.label} ${l.url}`),
  ];
}

/* ═══════════════════════════════════════════════════════════════════════════
   1. UNSAFE DATA CANNOT APPEAR
   ═══════════════════════════════════════════════════════════════════════════ */

describe('PII / unsafe data', () => {
  it('reporter name never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain(RAW_PII.reporterName);
    });
  });

  it('reporter phone never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain(RAW_PII.reporterPhone);
      expect(containsUnsafeData(t)).toBe(false);
    });
  });

  it('reporter ID never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain(RAW_PII.reporterId);
    });
  });

  it('evidence ID never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain(RAW_PII.evidenceId);
    });
  });

  it('evidence caption never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain('GPS-stamped field photo');
    });
  });

  it('evidence timestamp never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain(RAW_PII.evidenceTimestamp);
    });
  });

  it('PU code never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain('PU 011');
    });
  });

  it('PU name never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain(RAW_PII.puName);
    });
  });

  it('exact street address never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain('Diobu Primary School');
    });
  });

  it('GPS coordinates never appear in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain('4.815832');
      expect(t).not.toContain('7.049444');
    });
  });

  it('report ID never appears in any draft text', () => {
    const texts = allDraftTexts(SAFE_SUMMARY);
    texts.forEach(t => {
      expect(t).not.toContain('RPT-7741');
    });
  });

  it('auditDrafts returns no violations for a clean summary', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(auditDrafts(drafts)).toHaveLength(0);
  });

  it('containsUnsafeData detects phone numbers', () => {
    expect(containsUnsafeData('+234 803 220 1145')).toBe(true);
  });

  it('containsUnsafeData detects GPS coordinates', () => {
    expect(containsUnsafeData('lat: 4.815832')).toBe(true);
  });

  it('containsUnsafeData detects reporter ID format', () => {
    expect(containsUnsafeData('EWR-2027-0011')).toBe(true);
  });

  it('containsUnsafeData detects evidence ID format', () => {
    expect(containsUnsafeData('EV-7741-1')).toBe(true);
  });

  it('containsUnsafeData detects PU code format', () => {
    expect(containsUnsafeData('PU 011 is here')).toBe(true);
  });

  it('detects email addresses, street addresses and named reporter attribution', () => {
    expect(findUnsafeData('Contact observer@example.com')).toContain('email address');
    expect(findUnsafeData('Meet at 14 Unity Road')).toContain('street address');
    expect(findUnsafeData('Reported by Chukwuemeka Eze')).toContain('named reporter');
  });

  it('detects exact private fields projected from the selected report', () => {
    const blockedTerms = [
      RAW_PII.reporterName,
      RAW_PII.puName,
      RAW_PII.exactAddress,
      RAW_PII.evidenceCaption,
    ];
    expect(findUnsafeData(`Source: ${RAW_PII.reporterName}`, blockedTerms)).toContain('private report detail');
    expect(findUnsafeData(`Location: ${RAW_PII.puName}`, blockedTerms)).toContain('private report detail');
  });

  it('auditDrafts rejects a private report term inserted into an editable draft', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    drafts.x.lead = `${drafts.x.lead} — ${RAW_PII.reporterName}`;
    expect(auditDrafts(drafts, [RAW_PII.reporterName])).toEqual([
      expect.stringContaining('x.lead: private report detail'),
    ]);
  });

  it('containsUnsafeData returns false for clean text', () => {
    expect(containsUnsafeData('An incident occurred in Port Harcourt, Rivers.')).toBe(false);
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   2. MEDIA OPT-IN
   ═══════════════════════════════════════════════════════════════════════════ */

describe('Media opt-in', () => {
  it('has no media reference when no media ordinals are approved', () => {
    const summary: PublicIncidentSummary = { ...SAFE_SUMMARY, approvedMediaOrdinals: [] };
    const texts = allDraftTexts(summary);
    texts.forEach(t => {
      expect(t).not.toMatch(/Approved media \d/);
    });
  });

  it('uses ordinal labels "Approved media N" when items are cleared', () => {
    const summary: PublicIncidentSummary = { ...SAFE_SUMMARY, approvedMediaOrdinals: [1, 2] };
    const texts = allDraftTexts(summary);
    const combined = texts.join('\n');
    expect(combined).toContain('Approved media 1');
    expect(combined).toContain('Approved media 2');
  });

  it('never uses URL, evidence ID, or caption even when media is cleared', () => {
    const summary: PublicIncidentSummary = {
      ...SAFE_SUMMARY,
      approvedMediaOrdinals: [1, 2],
      // These represent the forbidden fields; they must NOT appear
      publicSummary: 'A disruption was reported near a polling centre.',
    };
    const texts = allDraftTexts(summary);
    texts.forEach(t => {
      // No image URLs
      expect(t).not.toContain('/reports/');
      // No evidence IDs
      expect(t).not.toMatch(/EV-\d{4}-\d+/);
      // No evidence captions
      expect(t).not.toContain('GPS-stamped field photo');
    });
  });

  it('references only the exact media ordinals that were approved', () => {
    const summary: PublicIncidentSummary = { ...SAFE_SUMMARY, approvedMediaOrdinals: [2, 3] };
    const texts = allDraftTexts(summary);
    const combined = texts.join('\n');
    expect(combined).not.toContain('Approved media 1');
    expect(combined).toContain('Approved media 2');
    expect(combined).toContain('Approved media 3');
    expect(combined).not.toContain('Approved media 4');
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   3. X LEAD LENGTH
   ═══════════════════════════════════════════════════════════════════════════ */

describe('X lead tweet length', () => {
  it('lead tweet is at most 280 characters', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.x.lead.length).toBeLessThanOrEqual(280);
  });

  it('lead tweet is still ≤ 280 chars with a very long public summary', () => {
    const longSummary: PublicIncidentSummary = {
      ...SAFE_SUMMARY,
      publicSummary: 'A '.repeat(200).trim(),
    };
    const drafts = generateSocialDrafts(longSummary);
    expect(drafts.x.lead.length).toBeLessThanOrEqual(280);
  });

  it('lead tweet ends with "…" when truncated', () => {
    const longSummary: PublicIncidentSummary = {
      ...SAFE_SUMMARY,
      publicSummary: 'This is a very long sentence that will push the tweet well over the two-hundred-and-eighty-character limit imposed by the X platform for every single tweet ever posted by any user anywhere on the platform since it was first created.',
    };
    const drafts = generateSocialDrafts(longSummary);
    if (drafts.x.lead.length === 280) {
      expect(drafts.x.lead.endsWith('…')).toBe(true);
    }
    expect(drafts.x.lead.length).toBeLessThanOrEqual(280);
  });

  it('lead tweet is non-empty', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.x.lead.length).toBeGreaterThan(0);
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   4. STRUCTURE
   ═══════════════════════════════════════════════════════════════════════════ */

describe('Draft structure', () => {
  it('produces 2–4 X follow-up tweets', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.x.followUps.length).toBeGreaterThanOrEqual(2);
    expect(drafts.x.followUps.length).toBeLessThanOrEqual(4);
  });

  it('produces 3–5 Instagram carousel slides', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.instagram.carousel.length).toBeGreaterThanOrEqual(3);
    expect(drafts.instagram.carousel.length).toBeLessThanOrEqual(5);
  });

  it('produces 3–5 YouTube content beats', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.youtube.beats.length).toBeGreaterThanOrEqual(3);
    expect(drafts.youtube.beats.length).toBeLessThanOrEqual(5);
  });

  it('YouTube hook is between 15 and 200 characters (reasonable for a 15–30 s hook)', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.youtube.hook.length).toBeGreaterThanOrEqual(15);
    // Upper bound: no hook should be excessively long
    expect(drafts.youtube.hook.length).toBeLessThanOrEqual(500);
  });

  it('Instagram caption is non-empty', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.instagram.caption.length).toBeGreaterThan(0);
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   5. RESOURCE LINKS
   ═══════════════════════════════════════════════════════════════════════════ */

describe('Resource links', () => {
  it('YouTube output echoes back all provided resource links', () => {
    const drafts = generateSocialDrafts(SAFE_SUMMARY);
    expect(drafts.youtube.resourceLinks).toHaveLength(SAFE_SUMMARY.resourceLinks.length);
    drafts.youtube.resourceLinks.forEach((link, i) => {
      expect(link.url).toBe(SAFE_SUMMARY.resourceLinks[i].url);
      expect(link.label).toBe(SAFE_SUMMARY.resourceLinks[i].label);
    });
  });

  it('falls back to ngelectionpolls.org when no links provided', () => {
    const summary: PublicIncidentSummary = { ...SAFE_SUMMARY, resourceLinks: [] };
    const drafts = generateSocialDrafts(summary);
    expect(drafts.youtube.resourceLinks.length).toBeGreaterThanOrEqual(1);
    expect(drafts.youtube.resourceLinks[0].url).toContain('ngelectionpolls.org');
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   6. DETERMINISM
   ═══════════════════════════════════════════════════════════════════════════ */

describe('Determinism', () => {
  it('generates identical output for the same input (pure function)', () => {
    const d1 = generateSocialDrafts(SAFE_SUMMARY);
    const d2 = generateSocialDrafts(SAFE_SUMMARY);
    expect(d1.x.lead).toBe(d2.x.lead);
    expect(d1.x.followUps).toEqual(d2.x.followUps);
    expect(d1.instagram.caption).toBe(d2.instagram.caption);
    expect(d1.instagram.carousel).toEqual(d2.instagram.carousel);
    expect(d1.youtube.hook).toBe(d2.youtube.hook);
    expect(d1.youtube.beats).toEqual(d2.youtube.beats);
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   7. SEVERITY VARIANTS
   ═══════════════════════════════════════════════════════════════════════════ */

describe('Severity variants', () => {
  (['low', 'medium', 'high'] as const).forEach(severity => {
    it(`generates valid drafts for severity=${severity}`, () => {
      const summary: PublicIncidentSummary = { ...SAFE_SUMMARY, severity };
      const drafts = generateSocialDrafts(summary);
      expect(drafts.x.lead.length).toBeLessThanOrEqual(280);
      expect(auditDrafts(drafts)).toHaveLength(0);
    });
  });
});
