import { NextRequest, NextResponse } from 'next/server';

// Same-origin proxy for INEC IReV Form EC8A result sheets. Chrome blocks
// cross-origin PDFs inside iframes, so the result-sheet modal loads them
// through this route. Sheets come from two upstreams:
//   - default:   irev-results.lon1.digitaloceanspaces.com (PDF mirror)
//   - "inc/..." prefix: inc-s3-cache.incportals.com (JPEG scans, e.g. Lagos)
const MIRROR = 'https://irev-results.lon1.digitaloceanspaces.com';
const INC_CACHE = 'https://inc-s3-cache.incportals.com';

const CONTENT_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  let host = MIRROR;
  let parts = path;
  if (parts[0] === 'inc') {
    host = INC_CACHE;
    parts = parts.slice(1);
  }
  const rel = parts.map(encodeURIComponent).join('/');
  const ext = Object.keys(CONTENT_TYPES).find(e => rel.toLowerCase().endsWith(e));
  if (!ext) {
    return NextResponse.json({ error: 'Only PDF/JPEG paths are supported' }, { status: 400 });
  }

  const upstream = await fetch(`${host}/${rel}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    cache: 'no-store',
  });
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: `Upstream returned ${upstream.status}` }, { status: 502 });
  }

  return new NextResponse(upstream.body, {
    headers: {
      'Content-Type': CONTENT_TYPES[ext],
      'Content-Disposition': 'inline',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
