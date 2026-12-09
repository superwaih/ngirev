/**
 * 2026 Osun State Governorship Election — race metadata & candidates.
 *
 * Upcoming election (Saturday, 15 August 2026). No results exist yet: the
 * /results/osun-2026 page mirrors the Ekiti 2026 structure but every PU is
 * pre-election / awaiting results. Structure figures come from the real INEC
 * geography already in the app (donationsGeo.json state "29" + pus/29.json):
 * 3,763 PUs · 332 wards · 30 LGAs.
 */

export const OSUN_META = {
  title: 'Osun State Governorship Election',
  year: 2026,
  dateLabel: 'Saturday, 15 August 2026',
  /** Election day in WAT (UTC+1) — used for the countdown. */
  electionDayISO: '2026-08-15T08:00:00+01:00',
  totalPUs: 3763,
  totalWards: 332,
  totalLGAs: 30,
  registeredVoters: 2_339_233,
  /** Simple majority of the 30 LGAs. */
  lgasToWin: 16,
} as const;

export interface OsunCandidate {
  rank: number;
  name: string;
  first: string;
  last: string;
  party: string;       // short code shown in chips
  partyFull: string;
  color: string;       // official INEC party colour (see attached INEC party CSV)
  logo: string;        // /public path — official INEC party logo
  photo: string;       // /public path
  note?: string;       // e.g. incumbent
}

export const OSUN_CANDIDATES: OsunCandidate[] = [
  {
    rank: 1,
    name: 'Ademola Adeleke',
    first: 'Ademola',
    last: 'Adeleke',
    party: 'A',
    partyFull: 'Accord Party',
    color: '#FFBF00',
    logo: '/party-logos/A.jpg',
    photo: '/candidates/adeleke-accord.png',
    note: 'Governor of Osun State · Incumbent',
  },
  {
    rank: 2,
    name: 'Bola Oyebamiji',
    first: 'Bola',
    last: 'Oyebamiji',
    party: 'APC',
    partyFull: 'All Progressives Congress',
    color: '#4169E1',
    logo: '/party-logos/APC.jpg',
    photo: '/candidates/oyebamiji-apc.png',
  },
  {
    rank: 3,
    name: 'Najeem Salaam',
    first: 'Najeem',
    last: 'Salaam',
    party: 'ADC',
    partyFull: 'African Democratic Congress',
    color: '#50C878',
    logo: '/party-logos/ADC.jpg',
    photo: '/candidates/salaam-adc.png',
  },
];

/* ── the 30 Osun LGAs (from real state-29 geography) ────────────────────── */

/* real per-LGA polling-unit counts (state-29 geography) — lets the banner
   projections derive collation from the SAME reachable PU ratio the
   drill-down uses, so both surfaces always agree */
export const OSUN_LGA_PUS: Record<string, number> = {
  'ATAKUMOSA EAST': 77, 'ATAKUMOSA WEST': 76, 'AYEDAADE': 150, 'AYEDIRE': 67,
  'BOLUWADURO': 74, 'BORIPE': 112, 'EDE NORTH': 139, 'EDE SOUTH': 101,
  'EGBEDORE': 90, 'EJIGBO': 133, 'IFE CENTRAL': 215, 'IFEDAYO': 63,
  'IFE EAST': 200, 'IFELODUN': 145, 'IFE NORTH': 111, 'IFE SOUTH': 131,
  'ILA': 124, 'ILESA EAST': 132, 'ILESA WEST': 121, 'IREPODUN': 133,
  'IREWOLE': 138, 'ISOKAN': 95, 'IWO': 170, 'OBOKUN': 100, 'ODO-OTIN': 121,
  'OLA-OLUWA': 62, 'OLORUNDA': 193, 'ORIADE': 123, 'OROLU': 85, 'OSOGBO': 282,
};

export const OSUN_LGAS: string[] = [
  'ATAKUMOSA EAST', 'ATAKUMOSA WEST', 'AYEDAADE', 'AYEDIRE', 'BOLUWADURO',
  'BORIPE', 'EDE NORTH', 'EDE SOUTH', 'EGBEDORE', 'EJIGBO',
  'IFE CENTRAL', 'IFEDAYO', 'IFE EAST', 'IFELODUN', 'IFE NORTH',
  'IFE SOUTH', 'ILA', 'ILESA EAST', 'ILESA WEST', 'IREPODUN',
  'IREWOLE', 'ISOKAN', 'IWO', 'OBOKUN', 'ODO-OTIN',
  'OLA-OLUWA', 'OLORUNDA', 'ORIADE', 'OROLU', 'OSOGBO',
];

/* Deterministic pre-election simulation of collation progress + projected
   winner per LGA. Pure function of the LGA name so SSR/client agree
   (hydration-safe) and values are stable across reloads. Banners only
   project a winner once collation reaches the 85% threshold. */

export const COLLATION_THRESHOLD = 85;

export interface OsunLgaProjection {
  lga: string;            // title-cased LGA name
  collation: number;      // 0–100 % of PU results collated
  ready: boolean;         // collation >= COLLATION_THRESHOLD
  winner: OsunCandidate | null; // projected likely winner (null until ready)
}

export interface OsunLgaProjectionSource {
  lga: string;
  collation: number;
  leadingParty: string | null;
}

/**
 * Builds the complete, ordered set of LGA banners from a live snapshot.
 * Missing LGAs remain at the safe zero-state and a leading candidate is never
 * exposed before the collation threshold is reached.
 */
export function buildOsunLgaProjections(
  rows: readonly OsunLgaProjectionSource[] = [],
): OsunLgaProjection[] {
  const byLga = new Map(rows.map(row => [row.lga.trim().toUpperCase(), row]));

  return OSUN_LGAS.map(raw => {
    const row = byLga.get(raw);
    const suppliedCollation = row?.collation ?? 0;
    const collation = Number.isFinite(suppliedCollation)
      ? Math.max(0, Math.min(100, suppliedCollation))
      : 0;
    const ready = collation >= COLLATION_THRESHOLD;
    const winner = ready && row?.leadingParty
      ? OSUN_CANDIDATES.find(candidate => candidate.party === row.leadingParty) ?? null
      : null;

    return { lga: titleCase(raw), collation, ready, winner };
  });
}

/* ── geography tree (built server-side from donationsGeo.json) ──────────── */

export interface OsunWardNode { id: string; name: string; pus: number; voters: number }
export interface OsunLgaNode {
  id: string; name: string; pus: number; voters: number; wards: OsunWardNode[];
}
export interface OsunStateTree {
  name: string; pus: number; voters: number; wards: number; lgas: OsunLgaNode[];
}

/** Title-case ALL-CAPS geography names ("ATAKUMOSA EAST" → "Atakumosa East"). */
export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/(^|[\s\-/(.])([a-z])/g, (_, p, c) => p + c.toUpperCase())
    .replace(/\bLga\b/g, 'LGA')
    .replace(/\bIi\b/g, 'II').replace(/\bIii\b/g, 'III')
    .replace(/\bIv\b/g, 'IV').replace(/\bVi\b/g, 'VI')
    .replace(/\bVii\b/g, 'VII').replace(/\bViii\b/g, 'VIII')
    .replace(/\bIx\b/g, 'IX').replace(/\bXi\b/g, 'XI')
    .trim();
}
