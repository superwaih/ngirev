/**
 * GET /api/osun-pending-pus — every Osun polling unit still awaiting a result
 * sheet download from INEC IReV (real registry minus completed ledger rows).
 *
 * Fetched lazily by the upload-monitoring tab when the user opens the
 * "Pending Download" modal, so the ~3.7k-row list never rides along with the
 * 60-second uploads poll.
 */
import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { buildOsunTree } from '@/data/osunTreeServer';
import { fetchOsunDownloadLedger } from '@/data/osunLedgerServer';
import { fetchOsunRecords, osunSheetPuCodes } from '@/data/osunResultsServer';
import { completedOsunDownloads, computeOsunPendingPUs, type OsunPuRegistry } from '@/data/osunUploads';

export const runtime = 'nodejs';
export const revalidate = 60;

let registryCache: OsunPuRegistry | null = null;
async function registry(): Promise<OsunPuRegistry> {
  if (!registryCache) {
    const p = path.join(process.cwd(), 'src', 'data', 'pus', '29.json');
    registryCache = JSON.parse(await fs.readFile(p, 'utf8')) as OsunPuRegistry;
  }
  return registryCache;
}

export async function GET() {
  try {
    const [ledger, tree, reg, merged] = await Promise.all([
      fetchOsunDownloadLedger(),
      buildOsunTree(),
      registry(),
      // The ledger can lag the sheets already read: any PU in the merged
      // collated+verified record set has a downloaded sheet by definition.
      fetchOsunRecords().catch(() => [] as Awaited<ReturnType<typeof fetchOsunRecords>>),
    ]);
    if (!ledger) {
      // Without the ledger we cannot tell downloaded from pending — never
      // present the full registry as if every unit were outstanding.
      return NextResponse.json({ error: 'no download ledger available upstream' }, { status: 502 });
    }
    const downloaded = new Set(completedOsunDownloads(ledger).keys());
    for (const v of merged) {
      const code = (v.pu_delimiter ?? '').trim();
      if (code.startsWith('29-')) downloaded.add(code);
    }
    // Sheets downloaded from IReV but excluded from collation (blank forms)
    // still count as downloaded — availability, not collatability.
    for (const code of osunSheetPuCodes()) downloaded.add(code);
    const pendingPUs = computeOsunPendingPUs(reg, tree, downloaded);
    return NextResponse.json({ pendingPUs, fetchedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
