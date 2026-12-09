/**
 * Tests for the /api/og/public branded OG image route.
 *
 * The handler returns a next/og ImageResponse (a Web Response subclass).
 * We verify: HTTP 200, correct content-type, and that the helper
 * buildOgImageUrl produces allowlisted/well-formed URLs.
 */
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { buildOgImageUrl } from '@/lib/publicSeo';

// ─── buildOgImageUrl helper ───────────────────────────────────────────────────

describe('buildOgImageUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns a URL string containing the /api/og/public path', () => {
    const url = buildOgImageUrl({ title: 'Test', description: 'Desc', path: '/test' });
    expect(url).toContain('/api/og/public');
  });

  it('encodes title and description as query params', () => {
    const url = buildOgImageUrl({
      title: 'Ekiti 2026 Governorship Election Results',
      description: 'Live results',
      path: '/results/ekiti-2026',
    });
    const parsed = new URL(url, 'https://www.ngelectionpolls.org');
    expect(parsed.searchParams.get('title')).toBe('Ekiti 2026 Governorship Election Results');
    expect(parsed.searchParams.get('description')).toBe('Live results');
  });

  it('includes optional eyebrow param when supplied', () => {
    const url = buildOgImageUrl({
      title: 'Title',
      description: 'Desc',
      path: '/p',
      eyebrow: 'ELECTION RESULTS',
    });
    const parsed = new URL(url, 'https://www.ngelectionpolls.org');
    expect(parsed.searchParams.get('eyebrow')).toBe('ELECTION RESULTS');
  });

  it('includes optional stat param when supplied', () => {
    const url = buildOgImageUrl({
      title: 'T',
      description: 'D',
      path: '/p',
      stat: '1,059,360 registered voters',
    });
    const parsed = new URL(url, 'https://www.ngelectionpolls.org');
    expect(parsed.searchParams.get('stat')).toBe('1,059,360 registered voters');
  });

  it('includes optional status param when supplied', () => {
    const url = buildOgImageUrl({
      title: 'T',
      description: 'D',
      path: '/p',
      status: 'LIVE',
    });
    const parsed = new URL(url, 'https://www.ngelectionpolls.org');
    expect(parsed.searchParams.get('status')).toBe('LIVE');
  });

  it('omits eyebrow/stat/status when not provided', () => {
    const url = buildOgImageUrl({ title: 'T', description: 'D', path: '/p' });
    const parsed = new URL(url, 'https://www.ngelectionpolls.org');
    expect(parsed.searchParams.has('eyebrow')).toBe(false);
    expect(parsed.searchParams.has('stat')).toBe(false);
    expect(parsed.searchParams.has('status')).toBe(false);
  });

  it('returns a relative URL so previews use their own deployment host', () => {
    const url = buildOgImageUrl({ title: 'T', description: 'D', path: '/p' });
    expect(url.startsWith('/api/og/public?')).toBe(true);
    expect(() => new URL(url, 'https://www.ngelectionpolls.org')).not.toThrow();
  });

  it('uses the protected Vercel preview host during preview builds', () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    vi.stubEnv('VERCEL_URL', 'review-social-example.vercel.app');
    const url = buildOgImageUrl({ title: 'T', description: 'D', path: '/p' });
    expect(url).toMatch(/^https:\/\/review-social-example\.vercel\.app\/api\/og\/public\?/);
  });
});

// ─── Route handler ────────────────────────────────────────────────────────────
// We test the GET handler by calling it directly. next/og's ImageResponse
// returns a standard Response with content-type image/png.

describe('GET /api/og/public', () => {
  // Mock next/og so we don't need a real renderer in unit tests.
  beforeAll(() => {
    vi.mock('next/og', () => ({
      ImageResponse: class {
        headers: Headers;
        status: number;
        constructor(_element: unknown, _opts: unknown) {
          this.status = 200;
          this.headers = new Headers({ 'content-type': 'image/png' });
        }
      },
    }));
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('returns status 200', async () => {
    const { GET } = await import('./route');
    const req = new Request('http://localhost/api/og/public?title=Hello&description=World&path=%2Ftest');
    const res = await GET(req);
    expect(res.status).toBe(200);
  });

  it('returns image/png content-type', async () => {
    const { GET } = await import('./route');
    const req = new Request('http://localhost/api/og/public?title=Hello&description=World&path=%2F');
    const res = await GET(req);
    expect(res.headers.get('content-type')).toContain('image/png');
  });

  it('handles missing query params gracefully (no throw)', async () => {
    const { GET } = await import('./route');
    const req = new Request('http://localhost/api/og/public');
    await expect(GET(req)).resolves.toBeDefined();
  });

  it('handles a very long title without throwing', async () => {
    const { GET } = await import('./route');
    const longTitle = 'A'.repeat(200);
    const req = new Request(
      `http://localhost/api/og/public?title=${encodeURIComponent(longTitle)}&description=D&path=%2Fp`,
    );
    await expect(GET(req)).resolves.toBeDefined();
  });
});
