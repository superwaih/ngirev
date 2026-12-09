import { NextRequest, NextResponse } from 'next/server';
import { IREV_API_BASE, type IrevLga } from '@/data/irev2023';

export const runtime = 'nodejs';

// 2023 data is static — cache aggressively so we never hammer the IReV backend.
const TTL_MS = 12 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; data: IrevLga[] }>();

async function fetchUpstream(url: string): Promise<Response> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'Mozilla/5.0', accept: 'application/json' },
        signal: AbortSignal.timeout(25000),
        cache: 'no-store',
      });
      if (res.ok) return res;
      lastErr = new Error(`upstream responded ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export async function GET(req: NextRequest) {
  const election = req.nextUrl.searchParams.get('election') ?? '';
  const state = req.nextUrl.searchParams.get('state') ?? '';
  if (!/^[a-f0-9]{24}$/.test(election) || !/^\d{1,2}$/.test(state)) {
    return NextResponse.json({ error: 'invalid parameters' }, { status: 400 });
  }

  const key = `${election}:${state}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json({ lgas: hit.data, cached: true });
  }

  try {
    const res = await fetchUpstream(`${IREV_API_BASE}/elections/${election}/lga/state/${state}`);
    const payload = (await res.json()) as { data?: unknown };
    const rows = Array.isArray(payload.data) ? payload.data : [];
    const lgas: IrevLga[] = rows
      .map((row) => {
        const r = row as {
          lga?: { _id?: string; name?: string; code?: string };
          wards?: Array<{ _id?: string; name?: string; code?: string }>;
        };
        return {
          id: r.lga?._id ?? '',
          name: r.lga?.name ?? '',
          code: r.lga?.code ?? '',
          wards: (r.wards ?? [])
            .map((w) => ({ id: w._id ?? '', name: w.name ?? '', code: w.code ?? '' }))
            .filter((w) => w.id && w.name)
            .sort((a, b) => a.code.localeCompare(b.code)),
        };
      })
      .filter((l) => l.id && l.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    if (!lgas.length) {
      return NextResponse.json({ error: 'no LGA data returned by IReV' }, { status: 502 });
    }
    cache.set(key, { at: Date.now(), data: lgas });
    return NextResponse.json({ lgas, cached: false });
  } catch (e) {
    if (hit) return NextResponse.json({ lgas: hit.data, cached: true, stale: true });
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
