import { NextResponse } from 'next/server';
import { ERAD_VERIFIED_URL, aggregateEkitiState, type EradRecord } from '@/data/ekitiLive';
import { EKITI_PU_REGISTRY } from '@/data/ekitiPuRegistry';

export const runtime = 'nodejs';
// Re-aggregate at most once per minute; the upstream fetch is cached for the
// same window so we never hammer erad.ng even under traffic.
export const revalidate = 60;

export async function GET() {
  try {
    const res = await fetch(ERAD_VERIFIED_URL, {
      headers: { accept: 'application/json' },
      next: { revalidate: 60 },
    });
    if (!res.ok) {
      return NextResponse.json({ error: `upstream responded ${res.status}` }, { status: 502 });
    }
    const records = (await res.json()) as EradRecord[];
    if (!Array.isArray(records)) {
      return NextResponse.json({ error: 'unexpected upstream payload' }, { status: 502 });
    }
    const state = aggregateEkitiState(records, EKITI_PU_REGISTRY);
    return NextResponse.json({ state, fetchedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
