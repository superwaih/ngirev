/**
 * socialAnalytics.ts
 *
 * Safe, privacy-respecting UTM handling and GA4 event helpers.
 *
 * Rules enforced:
 *  - Allowlist: only utm_source / utm_medium / utm_campaign / utm_content / utm_term
 *  - Values must match a controlled campaign vocabulary; arbitrary text is dropped
 *  - Contact-shaped, unsafe-character and overlong values are rejected
 *  - Session-scoped first-touch storage only (sessionStorage, never localStorage)
 *  - No cross-device / persistent identity claims
 *  - gtag wrapper is a safe no-op when gtag is not yet loaded
 */

// ─── Allowlist ────────────────────────────────────────────────────────────────

export const UTM_ALLOWLIST = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
] as const;

export type UtmKey = typeof UTM_ALLOWLIST[number];

export type UtmParams = Partial<Record<UtmKey, string>>;

/**
 * Controlled campaign vocabulary. Values outside this plan are discarded
 * rather than forwarded to analytics, preventing arbitrary names, contacts,
 * tokens or narrative text from being smuggled through an allowlisted key.
 */
export const UTM_VALUE_ALLOWLIST: Record<UtmKey, readonly string[]> = {
  utm_source: [
    'x', 'twitter', 'instagram', 'youtube', 'facebook', 'linkedin',
    'whatsapp', 'email', 'newsletter', 'partner', 'organic', 'direct',
  ],
  utm_medium: [
    'social', 'organic-social', 'paid-social', 'email', 'referral', 'partner', 'qr',
  ],
  utm_campaign: [
    'voter-rights', 'voter-registration', 'election-results', 'incident-guidance',
    'resource-series', 'diaspora-2027', 'secure-2027', 'osun-2026', 'ekiti-2026',
    'inec-2023',
  ],
  utm_content: [
    'footer-report', 'footer-polling-unit', 'page-share', 'rights-card',
    'register-card', 'results-card', 'resource-next', 'resource-prev',
    'incident-x', 'incident-instagram', 'incident-youtube',
  ],
  utm_term: [
    'topic-rights', 'topic-registration', 'topic-results', 'topic-incidents',
    'audience-voters', 'audience-reporters', 'audience-diaspora',
  ],
};

const SAFE_VALUE_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;
const UTM_MAX_LEN = 64;
const PII_SHAPED_VALUE = /@|\+?\d[\d\s().-]{7,}\d/i;

/**
 * Sanitise a raw UTM value:
 * Values are lower-case slugs. Unsafe characters, PII-shaped numeric/contact
 * values and overlong text are rejected instead of transformed.
 *
 * Returns null if the value is empty after sanitisation.
 */
export function sanitiseUtmValue(raw: string): string | null {
  const cleaned = raw.trim().toLowerCase();
  if (
    cleaned.length === 0
    || cleaned.length > UTM_MAX_LEN
    || !SAFE_VALUE_PATTERN.test(cleaned)
    || PII_SHAPED_VALUE.test(cleaned)
  ) {
    return null;
  }
  return cleaned;
}

function sanitiseAllowedUtmValue(key: UtmKey, raw: string): string | null {
  const safe = sanitiseUtmValue(raw);
  return safe && UTM_VALUE_ALLOWLIST[key].includes(safe) ? safe : null;
}

function validatedUtmParams(params: Partial<Record<UtmKey, unknown>>): UtmParams {
  const safe: UtmParams = {};
  for (const key of UTM_ALLOWLIST) {
    const raw = params[key];
    if (typeof raw !== 'string') continue;
    const value = sanitiseAllowedUtmValue(key, raw);
    if (value) safe[key] = value;
  }
  return safe;
}

/**
 * Extract only allowlisted, sanitised UTM params from a URLSearchParams instance
 * (or from window.location.search when running in the browser).
 */
export function extractUtmParams(search?: URLSearchParams): UtmParams {
  let params: URLSearchParams;
  try {
    params = search ?? new URLSearchParams(
      typeof window !== 'undefined' ? window.location.search : '',
    );
  } catch {
    return {};
  }

  const result: UtmParams = {};
  for (const key of UTM_ALLOWLIST) {
    const raw = params.get(key);
    if (raw != null) {
      const safe = sanitiseAllowedUtmValue(key, raw);
      if (safe) result[key] = safe;
    }
  }
  return result;
}

// ─── Session-scoped first-touch storage ───────────────────────────────────────

const SESSION_KEY = 'ng_ep_first_touch_utm';

/**
 * Persist UTM params for the current session (first-touch, session-scoped).
 * Only writes when the session does not already have a first-touch entry.
 * Uses sessionStorage — not localStorage — so it never persists across tabs
 * or browser restarts.
 */
export function storeFirstTouchUtm(params: UtmParams): void {
  if (typeof window === 'undefined') return;
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return; // already set
    const safe = validatedUtmParams(params);
    if (Object.keys(safe).length === 0) return;       // nothing safe to store
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(safe));
  } catch {
    // sessionStorage may be blocked (private browsing, etc.) — ignore
  }
}

/**
 * Retrieve the first-touch UTM params stored for this session.
 * Returns an empty object when nothing is stored or storage is unavailable.
 */
export function getFirstTouchUtm(): UtmParams {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    // Re-validate on read
    return validatedUtmParams(parsed as Partial<Record<UtmKey, unknown>>);
  } catch {
    return {};
  }
}

// ─── Safe gtag wrapper ────────────────────────────────────────────────────────

/**
 * Fire a GA4 event through the existing gtag snippet.
 * Silently does nothing when:
 *  - GA_ID is not configured
 *  - window.gtag is not yet defined (script not loaded)
 *  - Running server-side
 */
export function fireGaEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>,
): void {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag !== 'function') return;
  // Only include defined values
  const clean: Record<string, string | number | boolean> = {};
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) clean[k] = v;
    }
  }
  try {
    window.gtag('event', eventName, clean);
  } catch {
    // Never throw — analytics must not break the app
  }
}

// ─── Page view helper (strips raw query, attaches allowlisted UTM) ─────────────

/**
 * Fire a page_view event, keeping raw query params OUT of page_path/page_location.
 * Allowlisted UTM values are attached as dedicated event params for campaign reporting.
 */
export function firePageView(pathname: string, utmOverride?: UtmParams): void {
  const utm = utmOverride ?? getFirstTouchUtm();
  const cleanLocation = typeof window !== 'undefined'
    ? `${window.location.origin}${pathname}`
    : pathname;
  fireGaEvent('page_view', {
    page_path: pathname,           // clean path — no query string
    page_location: cleanLocation,  // explicit clean URL prevents GA reading raw location.search
    page_title: typeof document !== 'undefined' ? document.title : undefined,
    ...utm,                        // utm_source, utm_medium, etc. as flat params
  });
}

// ─── Typed event helpers ───────────────────────────────────────────────────────

export type ShareMethod = 'native' | 'clipboard';

/** share / copy event */
export function trackShare(method: ShareMethod, label?: string): void {
  fireGaEvent('share', {
    ...getFirstTouchUtm(),
    method,
    content_type: 'page',
    item_id: label ?? (typeof window !== 'undefined' ? window.location.pathname : ''),
  });
}

/** report_cta event — eyewitness report prompt */
export function trackReportCta(): void {
  fireGaEvent('report_cta', {
    ...getFirstTouchUtm(),
    destination: '/signup',
    role: 'eyewitness',
  });
}

/** polling_unit_cta event */
export function trackPollingUnitCta(): void {
  fireGaEvent('polling_unit_cta', {
    ...getFirstTouchUtm(),
    destination: '/results/inec-2023',
  });
}

/** signup_view event — fired when the signup page mounts */
export function trackSignupView(role?: string): void {
  fireGaEvent('signup_view', {
    ...getFirstTouchUtm(),
    role: role ?? 'unknown',
  });
}

/** signup_submit_intent event — fired on form submit attempt (NOT conversion/success) */
export function trackSignupSubmitIntent(role?: string): void {
  fireGaEvent('signup_submit_intent', {
    ...getFirstTouchUtm(),
    role: role ?? 'unknown',
  });
}
