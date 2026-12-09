/**
 * GET /api/osun-results
 * Proxies ERAD's verified polling-unit feed and returns ONLY Osun records.
 * The Osun 2026 results page polls this route; the moment Osun sheets start
 * appearing on the verified feed they flow straight into the drill-down.
 * Until then it returns an empty list — 0% reported, every PU pending.
 */
import { NextResponse } from 'next/server';
import { fetchOsunRecords } from '@/data/osunResultsServer';

export const runtime = 'nodejs';
export const revalidate = 60;

export async function GET() {
  try {
    // Collated overlay first; verified records override per-PU via last-write dedupe.
    const records = await fetchOsunRecords();
    return NextResponse.json({ records, fetchedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: 'fetch failed' }, { status: 502 });
  }
}
