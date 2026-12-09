import { PARTIES } from '@/data/electionData';
import { OSUN_CANDIDATES } from '@/data/osunRace';
import type { ElectionMapArea, MapElection } from '@/lib/election-map-types';

// The Ekiti identities match ElectionResultsPage's verified 2026 metadata.
// Never use the archive's party-keyed 2023 portraits for these elections.
const EKITI_CANDIDATES = [
  { party: 'APC', name: 'Biodun Oyebanji', photo: '/candidates/oyebanji-apc.jpg' },
  { party: 'PDP', name: 'Oluwole Oluyede', photo: '/candidates/oluyede-pdp.jpg' },
];

export function mapCandidate(election: MapElection, party: string) {
  const candidate = (election === 'osun-2026' ? OSUN_CANDIDATES : EKITI_CANDIDATES)
    .find(candidate => candidate.party === party);
  return {
    name: candidate?.name ?? party,
    photo: candidate?.photo ?? null,
    known: !!candidate,
    partyName: PARTIES[party]?.name ?? party,
    color: PARTIES[party]?.color ?? '#53675e',
  };
}

// Use WCAG relative luminance, not the assumption that white works on every
// party colour (notably Accord's yellow and ADC's light green).
export function partyHeaderInk(hex: string) {
  const channels = hex.replace('#', '').match(/.{2}/g)?.map(value => {
    const s = parseInt(value, 16) / 255;
    return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
  });
  if (!channels || channels.length !== 3) return '#fff';
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  return luminance > .179 ? '#142a20' : '#fff';
}

export function mapResultSummary(area: ElectionMapArea | undefined, available: boolean) {
  const readable = available && !!area && area.reported > 0;
  const rows = readable ? Object.entries(area.votes)
    .filter(([, votes]) => typeof votes === 'number' && Number.isFinite(votes) && votes >= 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])) : [];
  const total = rows.reduce((sum, [, votes]) => sum + votes, 0);
  const tied = total > 0 && rows.length > 1 && rows[0][1] === rows[1][1];
  const leader = total > 0 && !tied ? rows[0][0] : null;
  // A margin requires two recorded party counts; never synthesize "Others".
  const margin = leader && rows.length > 1 ? rows[0][1] - rows[1][1] : null;
  return { readable, rows, total, tied, leader, margin };
}
