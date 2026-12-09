import { NextResponse } from 'next/server';
import { ERAD_DOWNLOADS_URL, type EradDownloadRecord } from '@/data/ekitiLive';

export const runtime = 'nodejs';
// The sheet ledger only grows; refresh at most once per minute so we never
// hammer erad.ng even under traffic.
export const revalidate = 60;

export async function GET() {
  try {
    const res = await fetch(ERAD_DOWNLOADS_URL, {
      headers: { accept: 'application/json' },
      next: { revalidate: 60 },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `upstream responded ${res.status}` }, { status: 502 });
    }
    const records = (await res.json()) as EradDownloadRecord[];
    if (!Array.isArray(records)) {
      return NextResponse.json({ error: 'unexpected upstream payload' }, { status: 502 });
    }

    // pu_code ("13-01-08-013") → INEC Form EC8A image URL. Only completed
    // downloads with a real URL are exposed; last write wins on duplicates.
    const sheets: Record<string, string> = {};
    for (const r of records) {
      const code = r.pu_code;
      const url = r.url;
      if (!code || !url) continue;
      if (r.download_status && r.download_status !== 'completed') continue;
      if (!/^https:\/\//.test(url)) continue;
      sheets[code] = url;
    }
    return NextResponse.json({ sheets, fetchedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
