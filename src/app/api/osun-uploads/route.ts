import { NextResponse } from 'next/server';
import { aggregateOsunUploads } from '@/data/osunUploads';
import { buildOsunTree } from '@/data/osunTreeServer';
import { fetchOsunDownloadLedger } from '@/data/osunLedgerServer';
import { fetchOsunRecords, osunSheetPuCodes } from '@/data/osunResultsServer';

export const runtime = 'nodejs';
// Re-aggregate at most once per minute; upstream fetches share the same cache
// window so we never hammer erad.ng even under traffic.
export const revalidate = 60;

export async function GET() {
  try {
    const [ledger, merged, tree] = await Promise.all([
      fetchOsunDownloadLedger(),
      // Same merged record set as /api/osun-results: AI-collated EC8A overlay
      // + erad verified feed (verified wins the per-PU dedupe) — so quality
      // flags reflect every sheet actually read, not just erad-verified ones.
      fetchOsunRecords().catch(() => [] as Awaited<ReturnType<typeof fetchOsunRecords>>),
      buildOsunTree(),
    ]);
    if (!ledger) {
      return NextResponse.json({ error: 'no download ledger available upstream' }, { status: 502 });
    }

    // Osun sheets only — same strict filter as /api/osun-results.
    const records = ledger.filter(r => (r.pu_code ?? '').startsWith('29-'));

    const uploads = aggregateOsunUploads(records, merged.length > 0 ? merged : undefined, tree, osunSheetPuCodes());
    return NextResponse.json({ uploads, fetchedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
