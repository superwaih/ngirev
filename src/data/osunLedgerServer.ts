/**
 * Server-side helper: fetch ERAD's downloaded-sheet ledger for Osun 2026.
 * Shared by /api/osun-uploads and /api/osun-pending-pus.
 *
 * Two live sources are MERGED:
 * 1. the raw download ledger (api_get_downloads_ekiti26 — despite the name it
 *    currently carries the Osun rows; api_get_downloads_osun26 is tried first
 *    and picked up automatically the moment erad publishes it), and
 * 2. erad's new Osun extraction feed (api_get_osun26_data) — one row per fully
 *    extracted EC8A sheet. It runs AHEAD of the ledger (e.g. 124 extracted vs
 *    105 ledger rows on 15 Aug 2026), so its PUs are synthesized into
 *    ledger-shaped completed rows. Ledger rows come LAST so they win the
 *    per-PU last-write dedupe in completedOsunDownloads (richer metadata).
 */
import type { EradDownloadRecord } from './ekitiLive';

const DOWNLOAD_URLS = [
  'https://erad.ng/api/api_get_downloads_osun26',
  'https://erad.ng/api/api_get_downloads_ekiti26',
];
const EXTRACTED_URL = 'https://erad.ng/api/api_get_osun26_data';

/**
 * Election-day erad serves TLS handshakes VERY slowly (~30s observed) —
 * undici's fetch gives up at its 10s connect timeout, so these requests go
 * through node:https with a generous overall deadline instead. A short
 * in-memory cache keeps the 60s polling cadence the routes already use.
 */
const REQUEST_TIMEOUT_MS = 45_000;
const CACHE_TTL_MS = 60_000;
interface CacheEntry { at: number; body: unknown[] | null; pending?: Promise<unknown[] | null> }
const cache = new Map<string, CacheEntry>();

function httpsGetText(url: string): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    import('node:https').then(https => {
      let settled = false;
      const done = (fn: () => void) => { if (!settled) { settled = true; clearTimeout(timer); fn(); } };
      const req = https.get(url, { headers: { accept: 'application/json' } }, res => {
        const chunks: Buffer[] = [];
        res.on('data', c => chunks.push(c as Buffer));
        res.on('end', () => done(() => resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString('utf8') })));
        res.on('error', e => done(() => reject(e)));
        res.on('aborted', () => done(() => reject(new Error('erad response aborted'))));
      });
      // true wall-clock deadline — covers slow TLS, slow headers AND slow body
      const timer = setTimeout(() => { done(() => reject(new Error('erad request timed out'))); req.destroy(); }, REQUEST_TIMEOUT_MS);
      req.on('error', e => done(() => reject(e)));
    }, reject);
  });
}

async function fetchJsonArrayFresh(url: string): Promise<unknown[] | null> {
  try {
    const { status, text } = await httpsGetText(url);
    if (status !== 200) return null;
    // Unknown erad routes serve the SPA HTML with a 200 — JSON.parse guards that.
    const parsed = JSON.parse(text) as unknown;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Cached fetch with last-known-good semantics: only a validated JSON array is
 * ever written over a previous success — any failure (non-200, HTML, network,
 * timeout) falls back to the prior body. Concurrent misses share one upstream
 * request instead of fanning out.
 */
export async function fetchJsonArray(url: string): Promise<unknown[] | null> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.body;
  if (hit?.pending) return hit.pending;

  const pending = fetchJsonArrayFresh(url).then(fresh => {
    const prev = cache.get(url);
    // never cache a failure over a prior success — keep serving the old body
    const body = fresh ?? prev?.body ?? null;
    cache.set(url, { at: Date.now(), body });
    return body;
  });
  cache.set(url, { at: hit?.at ?? 0, body: hit?.body ?? null, pending });
  return pending;
}

/** Extraction-feed rows reshaped as completed ledger rows. */
async function extractedAsLedgerRows(): Promise<EradDownloadRecord[]> {
  const rows = await fetchJsonArray(EXTRACTED_URL);
  if (!rows) return [];
  return rows.flatMap(raw => {
    const r = raw as Record<string, string | null | undefined>;
    const code = (r.pu_delimiter ?? '').trim();
    if (!code.startsWith('29-')) return [];
    const rec: EradDownloadRecord = {
      pu_code: code,
      downloaded: '1',
      download_status: 'completed',
    };
    if (r.created_at) rec.created_at = r.created_at;
    if (r.file_url) rec.url = r.file_url;
    return [rec];
  });
}

export async function fetchOsunDownloadLedger(): Promise<EradDownloadRecord[] | null> {
  const [extracted, ...ledgers] = await Promise.all([
    extractedAsLedgerRows(),
    ...DOWNLOAD_URLS.map(fetchJsonArray),
  ]);
  const ledger = (ledgers.find(l => l !== null) ?? null) as EradDownloadRecord[] | null;
  if (!ledger && extracted.length === 0) return null; // both sources down
  // Extracted first, ledger last — ledger wins the per-PU last-write dedupe.
  return [...extracted, ...(ledger ?? [])];
}
