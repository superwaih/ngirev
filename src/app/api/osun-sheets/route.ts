import { NextResponse } from 'next/server';
import { type EradDownloadRecord } from '@/data/ekitiLive';
import blankSheets from '@/data/osunBlankSheets.json';

export const runtime = 'nodejs';
// The sheet ledger only grows; refresh at most once per minute so we never
// hammer erad.ng even under traffic.
export const revalidate = 60;

/**
 * ERAD download-ledger endpoints to try, in order — same strategy as
 * /api/osun-uploads. erad.ng has not published a dedicated Osun 2026 downloads
 * endpoint yet; today its Osun "29-…" rows ride on the generic ekiti26 ledger.
 * The first URL is picked up automatically the moment a dedicated one goes live.
 */
const DOWNLOAD_URLS = [
  'https://erad.ng/api/api_get_downloads_osun26',
  'https://erad.ng/api/api_get_downloads_ekiti26',
];

async function fetchDownloadLedger(): Promise<EradDownloadRecord[] | null> {
  for (const url of DOWNLOAD_URLS) {
    try {
      const res = await fetch(url, { headers: { accept: 'application/json' }, next: { revalidate: 60 } });
      if (!res.ok) continue;
      // Unknown erad routes serve the SPA HTML with a 200 — JSON.parse guards that.
      const body = await res.json().catch(() => null);
      if (Array.isArray(body)) return body as EradDownloadRecord[];
    } catch {
      // try the next endpoint
    }
  }
  return null;
}

export async function GET() {
  try {
    const records = await fetchDownloadLedger();
    if (!records) {
      return NextResponse.json({ error: 'no download ledger available upstream' }, { status: 502 });
    }

    // pu_code ("29-02-05-006") → INEC Form EC8A image URL. Osun rows only;
    // only completed downloads with a real URL are exposed; last write wins.
    const sheets: Record<string, string> = {};
    for (const r of records) {
      const code = r.pu_code;
      const url = r.url;
      if (!code || !url) continue;
      if (!code.startsWith('29-')) continue;
      // Strict: only records explicitly marked completed are exposed.
      if (String(r.download_status ?? '').toLowerCase() !== 'completed') continue;
      if (!/^https:\/\//.test(url)) continue;
      sheets[code] = url;
    }
    // The 18 blank-form EC8A sheets never enter the ERAD download ledger
    // (they carry no collatable figures), but they ARE on IReV — merge their
    // document URLs so every affected polling unit can display its sheet for
    // verification. Ledger URLs win if one ever appears for the same code.
    for (const [code, rec] of Object.entries(blankSheets.sheets)) {
      if (!sheets[code] && /^https:\/\//.test(rec.url)) sheets[code] = rec.url;
    }
    return NextResponse.json({ sheets, fetchedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
