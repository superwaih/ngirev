import { NextResponse } from 'next/server';
import {
  ERAD_DOWNLOADS_URL, ERAD_VERIFIED_URL, aggregateEkitiUploads,
  type EradDownloadRecord, type EradRecord,
} from '@/data/ekitiLive';
import { EKITI_PU_REGISTRY } from '@/data/ekitiPuRegistry';

export const runtime = 'nodejs';
// Re-aggregate at most once per minute; the upstream fetch is cached for the
// same window so we never hammer erad.ng even under traffic.
export const revalidate = 60;

export async function GET() {
  try {
    // Download ledger (required) + verified feed for quality flags (best-effort).
    const [dlRes, verRes] = await Promise.all([
      fetch(ERAD_DOWNLOADS_URL, { headers: { accept: 'application/json' }, next: { revalidate: 60 } }),
      fetch(ERAD_VERIFIED_URL, { headers: { accept: 'application/json' }, next: { revalidate: 60 } }).catch(() => null),
    ]);
    if (!dlRes.ok) {
      return NextResponse.json({ error: `upstream responded ${dlRes.status}` }, { status: 502 });
    }
    const records = (await dlRes.json()) as EradDownloadRecord[];
    if (!Array.isArray(records)) {
      return NextResponse.json({ error: 'unexpected upstream payload' }, { status: 502 });
    }

    // Best-effort: any failure here (non-OK, malformed body, non-array) just
    // leaves quality flags on their static fallback — it must never 502 the
    // endpoint while the download ledger is healthy.
    let verified: EradRecord[] | undefined;
    if (verRes?.ok) {
      try {
        const v = await verRes.json();
        if (Array.isArray(v)) verified = v as EradRecord[];
      } catch {
        verified = undefined;
      }
    }

    const uploads = aggregateEkitiUploads(records, verified, EKITI_PU_REGISTRY);
    return NextResponse.json({ uploads, fetchedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
