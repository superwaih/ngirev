'use client';

/**
 * LiveDonationTicker — right-to-left sliding feed of donations pinned to the
 * bottom of the /donations hero.
 *
 * Data = this browser's real recorded donations (newest first, refreshed on
 * community-ledger changes) layered on top of a deterministic simulated
 * nationwide feed — consistent with the rest of the demo platform.
 *
 * Hydration-safe: the feed is built in useEffect (needs Date.now for the
 * "x mins ago" labels), so the server renders only the static shell.
 */

import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import { getRecentDonations, onCommunityChange } from '@/data/communityLedger';

interface TickerItem {
  id: string;
  ago: string;        // "12 mins ago"
  donor: string;      // display name or "Anonymous"
  amount: number;     // ₦
  location: string;   // privacy-safe origin: "Nigeria" or "Diaspora"
  diaspora: boolean;
}

/* ── deterministic simulated nationwide feed ─────────────────────────────── */

const SIM: Array<[string, number, string, boolean]> = [
  ['Anonymous', 30_000, 'Benue', false],
  ['Amaka C.', 500_000, 'United States', true],
  ['Yusuf M.', 80_000, 'Sokoto', false],
  ['Anonymous', 150_000, 'Lagos', false],
  ['Ngozi E.', 25_000, 'Enugu', false],
  ['Tunde A.', 250_000, 'United Kingdom', true],
  ['Anonymous', 60_000, 'Kano', false],
  ['Fatima B.', 45_000, 'Kaduna', false],
  ['Chidi O.', 320_000, 'Canada', true],
  ['Blessing I.', 15_000, 'Rivers', false],
  ['Anonymous', 100_000, 'FCT Abuja', false],
  ['Ibrahim S.', 55_000, 'Borno', false],
  ['Ada N.', 400_000, 'Germany', true],
  ['Segun F.', 35_000, 'Oyo', false],
  ['Anonymous', 75_000, 'Delta', false],
  ['Halima U.', 20_000, 'Katsina', false],
];

/** Deterministic "minutes ago" stagger for the simulated items. */
function simMinutes(i: number): number {
  return 3 + i * 7 + ((i * 13) % 11); // 3, 12, 19, … strictly increasing-ish
}

function agoLabel(mins: number): string {
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} hr${h === 1 ? '' : 's'} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`;

/** Build public-facing donation activity without receipt-only donor details. */
export function buildDonationTickerFeed(): TickerItem[] {
  const now = Date.now();
  /* Real donations recorded in this browser — anonymity gates the name only. */
  const real: TickerItem[] = getRecentDonations(6).map(d => ({
    id: `real-${d.id}`,
    ago: agoLabel(Math.max(0, Math.round((now - (d.ts || now)) / 60_000))),
    donor: d.anonymous ? 'Anonymous' : (d.donorName?.trim() || 'Anonymous'),
    amount: d.amount,
    /* donorLocation is receipt-only data ("never displayed publicly") — show
       only a coarse origin on this public ticker. */
    location: d.diaspora ? 'Diaspora' : 'Nigeria',
    diaspora: !!d.diaspora,
  }));
  const sim: TickerItem[] = SIM.map(([donor, amount, location, diaspora], i) => ({
    id: `sim-${i}`,
    ago: agoLabel(simMinutes(i) + real.length * 2),
    donor, amount, location, diaspora,
  }));
  return [...real, ...sim];
}

/* ── component ───────────────────────────────────────────────────────────── */

export default function LiveDonationTicker() {
  const [items, setItems] = useState<TickerItem[] | null>(null);

  useEffect(() => {
    const sync = () => setItems(buildDonationTickerFeed());
    sync();
    const off = onCommunityChange(sync);
    /* Keep the "x mins ago" labels fresh. */
    const t = setInterval(sync, 60_000);
    return () => { off(); clearInterval(t); };
  }, []);

  return (
    <div className="relative border-t border-default/60 bg-surface/40 backdrop-blur-sm" aria-label="Live donations across Nigeria and in Diaspora">
      <div className="section-wrapper py-2.5 sm:py-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4">
          {/* LIVE badge + label */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-glow px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-accent">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              Live
            </span>
            <span className="text-[11px] font-semibold text-secondary whitespace-nowrap">Donations happening across Nigeria and in Diaspora</span>
          </div>

          {/* sliding strip */}
          <div className="donation-marquee relative flex-1 overflow-hidden min-w-0" role="marquee">
            {/* edge fades */}
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-14 bg-gradient-to-r from-page/90 to-transparent" />
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-14 bg-gradient-to-l from-page/90 to-transparent" />

            {items ? (
              <div className="donation-marquee-track flex w-max items-center">
                {[0, 1].map(copy => (
                  <div key={copy} aria-hidden={copy === 1} className="flex items-center">
                    {items.map(it => (
                      <span
                        key={`${copy}-${it.id}`}
                        className="mx-1.5 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-default bg-surface px-3 py-1.5 text-[11px] whitespace-nowrap"
                      >
                        <Zap size={11} className="text-amber-400 shrink-0" fill="currentColor" />
                        <span className="text-muted font-medium">{it.ago}</span>
                        <span className={`font-bold ${it.donor === 'Anonymous' ? 'text-secondary' : 'text-accent'}`}>{it.donor}</span>
                        <span className="text-muted">donated</span>
                        <span className="font-data font-black text-primary">{naira(it.amount)}</span>
                        <span className="text-muted">from</span>
                        <span className="font-bold text-secondary">
                          {it.location}{it.diaspora ? ' 🌍' : ''}
                        </span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              /* SSR / pre-mount shell keeps the row height stable */
              <div className="h-[30px]" />
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .donation-marquee-track {
          animation: donation-slide 55s linear infinite;
        }
        .donation-marquee:hover .donation-marquee-track {
          animation-play-state: paused;
        }
        @keyframes donation-slide {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .donation-marquee-track { animation: none; }
        }
      `}</style>
    </div>
  );
}
