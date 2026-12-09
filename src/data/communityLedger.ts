'use client';

/*
 * Community ledger — a small, client-side (localStorage) aggregate that links
 * real subscriber activity to the public Donations page.
 *
 * The public /donations figures come from the deterministic /api/donations-coverage
 * endpoint. On top of those baseline projections we layer the *actual* activity a
 * user generates in this browser:
 *   • money donated / reporters adopted from the subscriber dashboard
 *   • eyewitness reporters that finish onboarding
 *
 * Everything here is SSR-safe (guards `window`) and emits a change event so any
 * open page (e.g. the Donations page) can live-update without a manual refresh.
 */

export const DONATIONS_KEY = 'ng-donations';
export const DONATED_TOTAL_KEY = 'ng-donated-total';
export const ADOPTED_KEY = 'ng-adopted-reporters';
export const BULK_SPONSOR_KEY = 'ng-bulk-sponsorships';
export const ONBOARDED_KEY = 'ng-onboarded-reporters';
export const COMMUNITY_EVENT = 'ng-community-updated';

/** An area-level bulk sponsorship (state / LGA / ward / polling unit). */
export interface BulkSponsorshipRecord {
  id: string;
  /** Hierarchical area key, e.g. `st:12|lg:03|wd:07` — used to mark areas as sponsored. */
  areaKey: string;
  level: string;
  name: string;
  location: string;
  reporters: number;
  amount: number;
  method: string;
  /* Receipt details — admin-only (receipt delivery); never displayed publicly. */
  donorName?: string;
  donorEmail?: string;
  donorLocation?: string;
  diaspora?: boolean;
  anonymous?: boolean;
  date: string;
  ts: number;
}

/** One completed adoption payment (a batch of adopted reporters paid together). */
export interface AdoptionPayment {
  id: string;          // receipt reference
  reporters: number;
  amount: number;
  method: string;
  donorName?: string;
  donorEmail?: string;
  donorLocation?: string;
  diaspora?: boolean;
  anonymous?: boolean;
  date: string;
  ts: number;
}

/** All bulk sponsorships recorded in this browser, newest first. */
export function getLocalBulkSponsorships(): BulkSponsorshipRecord[] {
  if (typeof window === 'undefined') return [];
  return [...readJSON<BulkSponsorshipRecord[]>(BULK_SPONSOR_KEY, [])].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

/** Adoption payments recorded in this browser, grouped by receipt reference, newest first. */
export function getLocalAdoptionPayments(): AdoptionPayment[] {
  if (typeof window === 'undefined') return [];
  const records = readJSON<Array<{
    amount?: number; date?: string; ts?: number; receiptRef?: string; method?: string;
    donorName?: string; donorEmail?: string; donorLocation?: string; diaspora?: boolean; anonymous?: boolean;
  }>>(ADOPTED_KEY, []);
  const groups = new Map<string, AdoptionPayment>();
  for (const r of records) {
    /* Legacy records (before receipt details) have no receiptRef — skip them;
       they predate receipt collection so there is nothing to deliver. */
    if (!r.receiptRef) continue;
    const g = groups.get(r.receiptRef);
    if (g) {
      g.reporters += 1;
      g.amount += Number(r.amount) || 0;
    } else {
      groups.set(r.receiptRef, {
        id: r.receiptRef,
        reporters: 1,
        amount: Number(r.amount) || 0,
        method: r.method || 'card',
        donorName: r.donorName, donorEmail: r.donorEmail, donorLocation: r.donorLocation, diaspora: r.diaspora, anonymous: r.anonymous,
        date: r.date || '', ts: r.ts || 0,
      });
    }
  }
  return [...groups.values()].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

export interface OnboardedReporter {
  id: string;
  name?: string;
  state?: string;
  ts: number;
}

export interface DonationRecord {
  id: string;
  amount: number;
  method: string;
  allocation?: string;
  message?: string;
  anonymous?: boolean;   // donor opted out of public display
  recurring?: boolean;   // monthly giving
  /* Receipt details — admin-only (receipt delivery); never displayed publicly. */
  donorName?: string;
  donorEmail?: string;
  donorLocation?: string; // Nigerian state (local) or country of residence (diaspora)
  diaspora?: boolean;
  date: string;
  ts: number;
}

/** All platform donations recorded in this browser, newest first. */
export function getLocalPlatformDonations(): DonationRecord[] {
  if (typeof window === 'undefined') return [];
  return [...readJSON<DonationRecord[]>(DONATIONS_KEY, [])].sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

export interface CommunityContributions {
  /** Total ₦ contributed from this browser (platform donations + reporter adoptions). */
  donatedTotal: number;
  /** Count of contribution events — used to bump the public donor count. */
  contributions: number;
  /** Eyewitness reporters successfully onboarded from this browser. */
  reportersOnboarded: number;
}

const EMPTY: CommunityContributions = { donatedTotal: 0, contributions: 0, reportersOnboarded: 0 };

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Aggregate this browser's real donation + onboarding activity. */
export function getCommunityContributions(): CommunityContributions {
  if (typeof window === 'undefined') return EMPTY;

  const donations = readJSON<Array<{ amount?: number }>>(DONATIONS_KEY, []);
  const adoptions = readJSON<Array<{ amount?: number }>>(ADOPTED_KEY, []);
  const bulk = readJSON<Array<{ amount?: number }>>(BULK_SPONSOR_KEY, []);
  const onboarded = readJSON<OnboardedReporter[]>(ONBOARDED_KEY, []);

  const donationsSum = donations.reduce((s, d) => s + (Number(d?.amount) || 0), 0);
  const adoptionsSum = adoptions.reduce((s, a) => s + (Number(a?.amount) || 0), 0);
  const bulkSum = bulk.reduce((s, b) => s + (Number(b?.amount) || 0), 0);

  // Legacy single-total key mirrors the structured donations list; only fall
  // back to it when there are no structured records, to avoid double-counting.
  let legacy = 0;
  try {
    const raw = window.localStorage.getItem(DONATED_TOTAL_KEY);
    legacy = raw ? Number(raw) || 0 : 0;
  } catch {
    legacy = 0;
  }

  const donatedTotal = (donations.length ? donationsSum : legacy) + adoptionsSum + bulkSum;
  const contributions = donations.length + adoptions.length + bulk.length;

  return { donatedTotal, contributions, reportersOnboarded: onboarded.length };
}

/** Most recent platform donations from this browser, newest first (up to `limit`). */
export function getRecentDonations(limit = 10): DonationRecord[] {
  if (typeof window === 'undefined') return [];
  const list = readJSON<DonationRecord[]>(DONATIONS_KEY, []);
  return [...list].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, limit);
}

/** Record a completed platform donation (shape matches the subscriber history list) and notify listeners. */
export function recordDonation(info: {
  amount: number; method?: string; allocation?: string; message?: string;
  anonymous?: boolean; recurring?: boolean;
  donorName?: string; donorEmail?: string; donorLocation?: string; diaspora?: boolean;
}): void {
  if (typeof window === 'undefined') return;
  if (!(Number(info.amount) > 0)) return;
  const list = readJSON<DonationRecord[]>(DONATIONS_KEY, []);
  list.unshift({
    id: 'DN-' + Date.now().toString().slice(-8),
    amount: Math.round(Number(info.amount)),
    method: info.method || 'card',
    allocation: info.allocation,
    message: info.message,
    anonymous: info.anonymous || undefined,
    recurring: info.recurring || undefined,
    donorName: info.donorName?.trim() || undefined,
    donorEmail: info.donorEmail?.trim() || undefined,
    donorLocation: info.donorLocation?.trim() || undefined,
    diaspora: info.diaspora || undefined,
    date: new Date().toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }),
    ts: Date.now(),
  });
  try {
    window.localStorage.setItem(DONATIONS_KEY, JSON.stringify(list));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
  emitCommunityChange();
}

/** Record a successfully onboarded eyewitness reporter and notify listeners. */
export function recordReporterOnboarded(info: { id?: string; name?: string; state?: string } = {}): void {
  if (typeof window === 'undefined') return;
  const list = readJSON<OnboardedReporter[]>(ONBOARDED_KEY, []);
  list.unshift({
    id: info.id || 'EW-' + Date.now().toString().slice(-8),
    name: info.name,
    state: info.state,
    ts: Date.now(),
  });
  try {
    window.localStorage.setItem(ONBOARDED_KEY, JSON.stringify(list));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
  emitCommunityChange();
}

/** Fire the in-tab change event (localStorage `storage` events only fire cross-tab). */
export function emitCommunityChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(COMMUNITY_EVENT));
}

/** Subscribe to ledger changes (same tab, cross-tab, and on tab refocus). Returns an unsubscribe fn. */
export function onCommunityChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => cb();
  window.addEventListener(COMMUNITY_EVENT, handler);
  window.addEventListener('storage', handler);
  window.addEventListener('focus', handler);
  document.addEventListener('visibilitychange', handler);
  return () => {
    window.removeEventListener(COMMUNITY_EVENT, handler);
    window.removeEventListener('storage', handler);
    window.removeEventListener('focus', handler);
    document.removeEventListener('visibilitychange', handler);
  };
}
