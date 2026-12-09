import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  UTM_ALLOWLIST,
  sanitiseUtmValue,
  extractUtmParams,
  storeFirstTouchUtm,
  getFirstTouchUtm,
  fireGaEvent,
  firePageView,
  trackShare,
  trackReportCta,
  trackPollingUnitCta,
  trackSignupView,
  trackSignupSubmitIntent,
} from './socialAnalytics';

// ─── sanitiseUtmValue ────────────────────────────────────────────────────────

describe('sanitiseUtmValue', () => {
  it('returns null for an empty string', () => {
    expect(sanitiseUtmValue('')).toBeNull();
  });

  it('returns null for whitespace-only string', () => {
    expect(sanitiseUtmValue('   ')).toBeNull();
  });

  it('rejects unsafe characters instead of transforming them', () => {
    expect(sanitiseUtmValue('hello world!')).toBeNull();
    expect(sanitiseUtmValue('foo<script>bar')).toBeNull();
    expect(sanitiseUtmValue('utm-source-2024.q3')).toBe('utm-source-2024.q3');
  });

  it('rejects values longer than 64 characters', () => {
    const long = 'a'.repeat(200);
    expect(sanitiseUtmValue(long)).toBeNull();
  });

  it('preserves safe alphanumeric and allowed punctuation', () => {
    expect(sanitiseUtmValue('twitter-organic-2024')).toBe('twitter-organic-2024');
  });

  it('rejects contact-shaped values', () => {
    expect(sanitiseUtmValue('user@example.com')).toBeNull();
    expect(sanitiseUtmValue('08012345678')).toBeNull();
  });
});

// ─── UTM allowlist ────────────────────────────────────────────────────────────

describe('UTM allowlist', () => {
  it('contains exactly the five standard UTM keys', () => {
    expect(UTM_ALLOWLIST).toContain('utm_source');
    expect(UTM_ALLOWLIST).toContain('utm_medium');
    expect(UTM_ALLOWLIST).toContain('utm_campaign');
    expect(UTM_ALLOWLIST).toContain('utm_content');
    expect(UTM_ALLOWLIST).toContain('utm_term');
    expect(UTM_ALLOWLIST).toHaveLength(5);
  });
});

// ─── extractUtmParams ─────────────────────────────────────────────────────────

describe('extractUtmParams', () => {
  it('extracts only allowlisted keys', () => {
    const sp = new URLSearchParams(
      'utm_source=twitter&utm_medium=social&gclid=abc123&fbclid=xyz&email=user@example.com',
    );
    const result = extractUtmParams(sp);
    expect(result).toHaveProperty('utm_source', 'twitter');
    expect(result).toHaveProperty('utm_medium', 'social');
    expect(result).not.toHaveProperty('gclid');
    expect(result).not.toHaveProperty('fbclid');
    expect(result).not.toHaveProperty('email');
  });

  it('normalises allowlisted values on extraction', () => {
    const sp = new URLSearchParams('utm_campaign=VOTER-RIGHTS');
    const result = extractUtmParams(sp);
    expect(result.utm_campaign).toBe('voter-rights');
  });

  it('returns an empty object when no UTM params present', () => {
    const sp = new URLSearchParams('page=1&sort=desc');
    expect(extractUtmParams(sp)).toEqual({});
  });

  it('excludes UTM keys whose values are empty after sanitisation', () => {
    const sp = new URLSearchParams('utm_source=!!!');
    const result = extractUtmParams(sp);
    expect(result).not.toHaveProperty('utm_source');
  });

  it('rejects unknown and PII-shaped values even on allowlisted keys', () => {
    const sp = new URLSearchParams(
      'utm_source=twitter&utm_campaign=08012345678&utm_content=user@example.com&utm_term=chukwuemeka-eze',
    );
    expect(extractUtmParams(sp)).toEqual({ utm_source: 'twitter' });
  });

  it('does not include PII keys (email, phone, name)', () => {
    const sp = new URLSearchParams(
      'utm_source=email&email=user@example.com&phone=08012345678&name=Ade',
    );
    const result = extractUtmParams(sp);
    expect(result).not.toHaveProperty('email');
    expect(result).not.toHaveProperty('phone');
    expect(result).not.toHaveProperty('name');
    expect(Object.keys(result)).toEqual(['utm_source']);
  });
});

// ─── session-scoped first-touch UTM ──────────────────────────────────────────

describe('storeFirstTouchUtm / getFirstTouchUtm', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('stores and retrieves UTM params', () => {
    storeFirstTouchUtm({ utm_source: 'twitter', utm_campaign: 'election-results' });
    const stored = getFirstTouchUtm();
    expect(stored).toEqual({ utm_source: 'twitter', utm_campaign: 'election-results' });
  });

  it('does not overwrite an existing first-touch entry', () => {
    storeFirstTouchUtm({ utm_source: 'twitter' });
    storeFirstTouchUtm({ utm_source: 'instagram' });
    const stored = getFirstTouchUtm();
    expect(stored.utm_source).toBe('twitter');
  });

  it('returns empty object when nothing is stored', () => {
    expect(getFirstTouchUtm()).toEqual({});
  });

  it('does not accept extra keys (re-validates on read)', () => {
    // Manually inject a bad value into sessionStorage
    sessionStorage.setItem(
      'ng_ep_first_touch_utm',
      JSON.stringify({ utm_source: 'twitter', email: 'evil@example.com', gclid: 'abc' }),
    );
    const stored = getFirstTouchUtm();
    expect(stored).toHaveProperty('utm_source', 'twitter');
    expect(stored).not.toHaveProperty('email');
    expect(stored).not.toHaveProperty('gclid');
  });

  it('uses sessionStorage, not localStorage', () => {
    storeFirstTouchUtm({ utm_source: 'twitter' });
    expect(localStorage.getItem('ng_ep_first_touch_utm')).toBeNull();
    expect(sessionStorage.getItem('ng_ep_first_touch_utm')).not.toBeNull();
  });
});

// ─── fireGaEvent no-op safety ────────────────────────────────────────────────

describe('fireGaEvent', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    // @ts-ignore
    delete window.gtag;
  });

  it('is a no-op when window.gtag is undefined', () => {
    // @ts-ignore
    delete window.gtag;
    expect(() => fireGaEvent('test_event')).not.toThrow();
  });

  it('is a no-op when window.gtag is not a function', () => {
    // @ts-ignore
    window.gtag = 'not-a-function';
    expect(() => fireGaEvent('test_event')).not.toThrow();
  });

  it('calls window.gtag with the event name and sanitised params', () => {
    const mockGtag = vi.fn();
    // @ts-ignore
    window.gtag = mockGtag;
    fireGaEvent('share', { method: 'clipboard', item_id: '/results' });
    expect(mockGtag).toHaveBeenCalledWith('event', 'share', {
      method: 'clipboard',
      item_id: '/results',
    });
  });

  it('omits undefined values from params', () => {
    const mockGtag = vi.fn();
    // @ts-ignore
    window.gtag = mockGtag;
    fireGaEvent('test_event', { method: 'native', extra: undefined });
    const callArgs = mockGtag.mock.calls[0][2];
    expect(callArgs).not.toHaveProperty('extra');
    expect(callArgs).toHaveProperty('method', 'native');
  });

  it('does not throw if gtag throws internally', () => {
    // @ts-ignore
    window.gtag = () => { throw new Error('gtag error'); };
    expect(() => fireGaEvent('test_event')).not.toThrow();
  });
});

// ─── firePageView — keeps query out of page_path ────────────────────────────

describe('firePageView', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    // @ts-ignore
    delete window.gtag;
  });

  it('sends clean page_path without query string', () => {
    const mockGtag = vi.fn();
    // @ts-ignore
    window.gtag = mockGtag;
    firePageView('/results');
    const params = mockGtag.mock.calls[0][2];
    expect(params.page_path).toBe('/results');
    expect(params.page_path).not.toContain('?');
    expect(params.page_location).toBe(`${window.location.origin}/results`);
    expect(params.page_location).not.toContain('?');
  });

  it('attaches UTM override as flat params', () => {
    const mockGtag = vi.fn();
    // @ts-ignore
    window.gtag = mockGtag;
    firePageView('/results', { utm_source: 'twitter', utm_campaign: 'election-results' });
    const params = mockGtag.mock.calls[0][2];
    expect(params.utm_source).toBe('twitter');
    expect(params.utm_campaign).toBe('election-results');
  });
});

// ─── Typed event helpers ──────────────────────────────────────────────────────

describe('typed event helpers', () => {
  let mockGtag: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockGtag = vi.fn();
    sessionStorage.clear();
    // @ts-ignore
    window.gtag = mockGtag;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // @ts-ignore
    delete window.gtag;
  });

  it('trackShare fires "share" event with method', () => {
    trackShare('clipboard', '/results');
    expect(mockGtag).toHaveBeenCalledWith('event', 'share', expect.objectContaining({ method: 'clipboard' }));
  });

  it('trackReportCta fires "report_cta" with eyewitness role', () => {
    trackReportCta();
    expect(mockGtag).toHaveBeenCalledWith('event', 'report_cta', expect.objectContaining({ role: 'eyewitness' }));
  });

  it('trackPollingUnitCta fires "polling_unit_cta"', () => {
    trackPollingUnitCta();
    expect(mockGtag).toHaveBeenCalledWith('event', 'polling_unit_cta', expect.objectContaining({ destination: '/results/inec-2023' }));
  });

  it('trackSignupView fires "signup_view" (NOT conversion)', () => {
    trackSignupView('eyewitness');
    expect(mockGtag).toHaveBeenCalledWith('event', 'signup_view', expect.objectContaining({ role: 'eyewitness' }));
    // Ensure no conversion/success event name
    const eventName = mockGtag.mock.calls[0][1];
    expect(eventName).not.toMatch(/conversion|success|complete/i);
  });

  it('trackSignupSubmitIntent fires "signup_submit_intent" (NOT conversion)', () => {
    storeFirstTouchUtm({ utm_source: 'x', utm_campaign: 'voter-rights' });
    trackSignupSubmitIntent('subscriber');
    expect(mockGtag).toHaveBeenCalledWith('event', 'signup_submit_intent', expect.objectContaining({
      role: 'subscriber',
      utm_source: 'x',
      utm_campaign: 'voter-rights',
    }));
    const eventName = mockGtag.mock.calls[0][1];
    expect(eventName).not.toMatch(/conversion|success|complete/i);
  });
});
