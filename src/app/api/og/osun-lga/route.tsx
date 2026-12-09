/* Dynamic Open Graph banner for shared Osun 2026 LGA projection links.
   Renders a 1200×630 social-preview card (WhatsApp / X / Facebook) for
   /results/osun-2026?lga=<name>. Deterministic — same projection data as
   the on-page banner slider. */
import { ImageResponse } from 'next/og';
import { buildOsunLgaProjections, COLLATION_THRESHOLD, OSUN_META } from '@/data/osunRace';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lgaParam = (searchParams.get('lga') ?? '').toLowerCase();
  const projections = buildOsunLgaProjections();
  const p = projections.find(x => x.lga.toLowerCase() === lgaParam) ?? null;
  const w = p?.winner ?? null;

  const green = '#03170d';
  const panel = '#052e16';
  const emerald = '#34d399';

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        background: `linear-gradient(160deg, ${panel} 0%, ${green} 70%)`,
        color: 'white', fontFamily: 'sans-serif', padding: 56,
      }}>
        {/* brand row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', width: 44, height: 44, borderRadius: 12, background: emerald, alignItems: 'center', justifyContent: 'center', color: green, fontSize: 28, fontWeight: 900 }}>✓</div>
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 900 }}>
              NGelection<span style={{ color: emerald }}>polls</span>
            </div>
          </div>
          <div style={{ display: 'flex', border: `2px solid ${emerald}55`, background: `${emerald}22`, color: emerald, borderRadius: 999, padding: '8px 22px', fontSize: 20, fontWeight: 800, letterSpacing: 2 }}>
            OSUN 2026 · GOVERNORSHIP
          </div>
        </div>

        {/* main block */}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'center', gap: 18 }}>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 800, color: '#a7f3d0', letterSpacing: 4 }}>
            {p ? 'LGA RESULT PROJECTION' : 'LIVE RESULTS DRILL-DOWN'}
          </div>
          <div style={{ display: 'flex', fontSize: p ? 84 : 64, fontWeight: 900, lineHeight: 1.05 }}>
            {p ? `${p.lga} LGA` : 'Osun State Governorship 2026'}
          </div>

          {p && w && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', fontSize: 24, fontWeight: 800, color: '#a7f3d0', letterSpacing: 3 }}>PROJECTED LIKELY WINNER</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div style={{ display: 'flex', fontSize: 52, fontWeight: 900 }}>{w.name}</div>
                <div style={{ display: 'flex', background: w.color, color: 'white', borderRadius: 12, padding: '8px 20px', fontSize: 30, fontWeight: 900 }}>{w.party}</div>
              </div>
            </div>
          )}
          {p && !w && (
            <div style={{ display: 'flex', fontSize: 40, fontWeight: 800, color: '#fbbf24' }}>
              Collation in progress — projection unlocks at {COLLATION_THRESHOLD}%
            </div>
          )}
          {!p && (
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: '#d1fae5' }}>
              State → LGA → Ward → Polling Unit · 30 LGAs · 332 wards · 3,763 PUs
            </div>
          )}

          {p && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10, width: 900 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, fontWeight: 800, color: '#d1fae5' }}>
                <div style={{ display: 'flex' }}>POLLING UNIT RESULTS COLLATED</div>
                <div style={{ display: 'flex', color: emerald }}>{p.collation}%</div>
              </div>
              <div style={{ display: 'flex', width: '100%', height: 18, borderRadius: 999, background: 'rgba(255,255,255,0.15)' }}>
                <div style={{ display: 'flex', width: `${p.collation}%`, height: 18, borderRadius: 999, background: emerald }} />
              </div>
            </div>
          )}
        </div>

        {/* footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 20, color: 'rgba(255,255,255,0.6)', fontWeight: 700 }}>
          <div style={{ display: 'flex' }}>Projected — awaiting INEC declaration · {OSUN_META.dateLabel}</div>
          <div style={{ display: 'flex', color: emerald }}>Tap to view the full breakdown</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
