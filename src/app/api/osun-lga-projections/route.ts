/**
 * GET /api/osun-lga-projections — per-LGA collation progress + leading party
 * for the "Projected likely winners — all 30 LGAs" banner slider on
 * /results?tab=gubernatorial. Driven by the same merged record set as the
 * drill-down (AI-collated EC8A overlay, verified feed wins per-PU dedupe), so
 * both surfaces always agree. Figures are UNOFFICIAL until INEC declares.
 */
import { NextResponse } from 'next/server';
import { fetchOsunRecords } from '@/data/osunResultsServer';
import { PARTY_KEYS } from '@/data/osunLive';
import { OSUN_LGAS, OSUN_LGA_PUS, titleCase } from '@/data/osunRace';

export const runtime = 'nodejs';
export const revalidate = 60;

export interface OsunLgaLiveProjection {
  lga: string;            // title-cased LGA name (matches ?lga= deep links)
  collation: number;      // % of the LGA's PUs with a result (1 decimal)
  reportedPus: number;
  expectedPus: number;
  leadingParty: string | null; // uppercase party code, null when no votes yet
  leadingVotes: number;
  totalVotes: number;
}

const OSUN_DELIMITER = /^29-(\d{2})-(\d{2})-(\d{3})$/;

export async function GET() {
  try {
    const records = await fetchOsunRecords();

    // Last-write dedupe by canonical delimiter — verified rows come after the
    // collated overlay in fetchOsunRecords, so they win per PU.
    const byPu = new Map<string, Record<string, string | undefined>>();
    for (const r of records) {
      const d = r.pu_delimiter?.trim() ?? '';
      if (OSUN_DELIMITER.test(d)) byPu.set(d, r);
    }

    // Per-LGA tallies (LGA number = positions 3-4 of the delimiter).
    const votesByLga = new Map<number, Record<string, number>>();
    const pusByLga = new Map<number, number>();
    for (const [d, r] of byPu) {
      const lgaNum = Number(d.slice(3, 5));
      if (lgaNum < 1 || lgaNum > OSUN_LGAS.length) continue; // outside real 01–30 range
      pusByLga.set(lgaNum, (pusByLga.get(lgaNum) ?? 0) + 1);
      const tally = votesByLga.get(lgaNum) ?? {};
      for (const [col, code] of Object.entries(PARTY_KEYS)) {
        const v = parseInt(r[col] ?? '0', 10) || 0;
        if (v > 0) tally[code] = (tally[code] ?? 0) + v;
      }
      votesByLga.set(lgaNum, tally);
    }

    const projections: OsunLgaLiveProjection[] = OSUN_LGAS.map((raw, i) => {
      const lgaNum = i + 1; // OSUN_LGAS is in INEC LGA-code order (01–30)
      const expectedPus = OSUN_LGA_PUS[raw] ?? 0;
      const reportedPus = pusByLga.get(lgaNum) ?? 0;
      const tally = votesByLga.get(lgaNum) ?? {};
      let leadingParty: string | null = null;
      let leadingVotes = 0;
      let totalVotes = 0;
      for (const [code, v] of Object.entries(tally)) {
        totalVotes += v;
        if (v > leadingVotes) { leadingVotes = v; leadingParty = code; }
      }
      const collation = expectedPus > 0 ? Math.round((reportedPus / expectedPus) * 1000) / 10 : 0;
      return { lga: titleCase(raw), collation, reportedPus, expectedPus, leadingParty, leadingVotes, totalVotes };
    });

    return NextResponse.json({ projections, fetchedAt: new Date().toISOString() });
  } catch {
    return NextResponse.json({ error: 'fetch failed' }, { status: 502 });
  }
}
