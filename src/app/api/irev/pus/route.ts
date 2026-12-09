import { NextRequest, NextResponse } from 'next/server';
import { IREV_API_BASE, toMirrorDocUrl, type IrevPu } from '@/data/irev2023';

export const runtime = 'nodejs';

const TTL_MS = 12 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; data: IrevPu[] }>();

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
  const ward = req.nextUrl.searchParams.get('ward') ?? '';
  if (!/^[a-f0-9]{24}$/.test(election) || !/^[a-f0-9]{24}$/.test(ward)) {
    return NextResponse.json({ error: 'invalid parameters' }, { status: 400 });
  }

  const key = `${election}:${ward}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json({ pus: hit.data, cached: true });
  }

  try {
    const res = await fetchUpstream(`${IREV_API_BASE}/elections/${election}/pus?ward=${ward}`);
    const payload = (await res.json()) as { data?: unknown };
    const rows = Array.isArray(payload.data) ? payload.data : [];
    const pus: IrevPu[] = rows
      .map((row) => {
        const r = row as {
          _id?: string;
          name?: string;
          pu_code?: string;
          code?: string;
          updated_at?: string;
          document?: { url?: string; document_url?: string; updated_at?: string };
        };
        const doc = r.document ?? {};
        return {
          id: r._id ?? '',
          name: r.name ?? '',
          code: r.pu_code ?? r.code ?? '',
          documentUrl: toMirrorDocUrl(doc.document_url) ?? toMirrorDocUrl(doc.url),
          updatedAt: doc.updated_at ?? r.updated_at ?? null,
        };
      })
      .filter((p) => p.id && p.name)
      .sort((a, b) => a.code.localeCompare(b.code));

    cache.set(key, { at: Date.now(), data: pus });
    return NextResponse.json({ pus, cached: false });
  } catch (e) {
    if (hit) return NextResponse.json({ pus: hit.data, cached: true, stale: true });
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
