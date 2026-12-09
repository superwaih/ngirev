/**
 * Branded Open Graph image for all public pages.
 *
 * Renders a 1200×630 social-preview card with:
 *   - NGelectionpolls brand mark (top-left)
 *   - Eyebrow label (optional, e.g. "ELECTION RESULTS")
 *   - Page title (truncated to ≤80 chars)
 *   - Summary / stat line (optional)
 *   - Status badge (optional, e.g. "LIVE")
 *   - Green-on-dark branded footer
 *
 * Query params (all optional except title / description / path):
 *   title       - page title (truncated to 80 chars)
 *   description - page description (truncated to 140 chars)
 *   path        - canonical path, e.g. /results/ekiti-2026
 *   eyebrow     - small uppercase label above the title
 *   stat        - single key stat shown below the title
 *   status      - short status badge text, e.g. "LIVE" | "OFFICIAL RESULTS"
 */
import { ImageResponse } from 'next/og';
import { SITE_NAME } from '@/lib/siteConfig';

export const runtime = 'nodejs';

const GREEN   = '#03170d';
const PANEL   = '#052e16';
const EMERALD = '#34d399';
const MUTED   = 'rgba(255,255,255,0.55)';

/** Hard-truncate a string and add ellipsis if needed. */
function trunc(str: string, max: number): string {
  if (str.length <= max) return str;
  return str.slice(0, max - 1) + '…';
}

export async function GET(req: Request): Promise<ImageResponse> {
  const { searchParams } = new URL(req.url);

  const rawTitle  = searchParams.get('title')       ?? SITE_NAME;
  const rawDesc   = searchParams.get('description') ?? '';
  const eyebrow   = searchParams.get('eyebrow')     ?? 'NGELECTIONPOLLS';
  const stat      = searchParams.get('stat')        ?? '';
  const status    = searchParams.get('status')      ?? '';

  // Allowlisted / truncated values
  const title  = trunc(rawTitle, 80);
  const desc   = trunc(rawDesc,  140);
  const eye    = trunc(eyebrow,  40).toUpperCase();
  const statTx = trunc(stat,     60);
  const stBadge = trunc(status,  30).toUpperCase();

  const titleSize = title.length > 50 ? 52 : title.length > 35 ? 62 : 72;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: `linear-gradient(160deg, ${PANEL} 0%, ${GREEN} 70%)`,
          color: 'white',
          fontFamily: 'sans-serif',
          padding: 56,
        }}
      >
        {/* ── Brand row ────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Logo mark + wordmark */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              display: 'flex',
              width: 44,
              height: 44,
              borderRadius: 12,
              background: EMERALD,
              alignItems: 'center',
              justifyContent: 'center',
              color: GREEN,
              fontSize: 28,
              fontWeight: 900,
            }}>
              ✓
            </div>
            <div style={{ display: 'flex', fontSize: 28, fontWeight: 900 }}>
              NGelection<span style={{ color: EMERALD }}>polls</span>
            </div>
          </div>

          {/* Status badge — only rendered when provided */}
          {stBadge && (
            <div style={{
              display: 'flex',
              border: `2px solid ${EMERALD}55`,
              background: `${EMERALD}22`,
              color: EMERALD,
              borderRadius: 999,
              padding: '8px 22px',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: 2,
            }}>
              {stBadge}
            </div>
          )}
        </div>

        {/* ── Main content block ───────────────────────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 16 }}>
          {/* Eyebrow */}
          <div style={{
            display: 'flex',
            fontSize: 22,
            fontWeight: 800,
            color: '#a7f3d0',
            letterSpacing: 4,
          }}>
            {eye}
          </div>

          {/* Title */}
          <div style={{
            display: 'flex',
            fontSize: titleSize,
            fontWeight: 900,
            lineHeight: 1.08,
            maxWidth: 1000,
          }}>
            {title}
          </div>

          {/* Stat line */}
          {statTx && (
            <div style={{
              display: 'flex',
              fontSize: 28,
              fontWeight: 700,
              color: '#d1fae5',
            }}>
              {statTx}
            </div>
          )}

          {/* Description */}
          {desc && !statTx && (
            <div style={{
              display: 'flex',
              fontSize: 26,
              fontWeight: 500,
              color: MUTED,
              maxWidth: 900,
              lineHeight: 1.4,
            }}>
              {desc}
            </div>
          )}
        </div>

        {/* ── Footer ───────────────────────────────────────────────────────── */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 18,
          color: MUTED,
          fontWeight: 700,
        }}>
          <div style={{ display: 'flex' }}>
            Nigeria&apos;s citizen-powered election monitor
          </div>
          <div style={{ display: 'flex', color: EMERALD }}>
            ngelectionpolls.org
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
