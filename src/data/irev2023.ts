// 2023 INEC IReV drill-down registry.
// Election ids verified against the live IReV backend (inecelectionresults.ng).
// Presidential is one national election; each governorship race is its own election.

export const IREV_API_BASE = 'https://dolphin-app-sleqh.ondigitalocean.app/api/v1';

// The primary docs.inecelectionresults.net host is dead — rewrite EC8A sheet
// links onto the working DigitalOcean Spaces mirror.
export const IREV_DOCS_MIRROR = 'https://irev-results.lon1.digitaloceanspaces.com';

export const PRESIDENTIAL_2023_EID = '63f8f25b594e164f8146a213';

export interface IrevStateInfo {
  id: number;        // INEC state_id (1..37, 15 = FCT)
  name: string;
}

export const IREV_STATES: IrevStateInfo[] = [
  { id: 1, name: 'Abia' }, { id: 2, name: 'Adamawa' }, { id: 3, name: 'Akwa Ibom' },
  { id: 4, name: 'Anambra' }, { id: 5, name: 'Bauchi' }, { id: 6, name: 'Bayelsa' },
  { id: 7, name: 'Benue' }, { id: 8, name: 'Borno' }, { id: 9, name: 'Cross River' },
  { id: 10, name: 'Delta' }, { id: 11, name: 'Ebonyi' }, { id: 12, name: 'Edo' },
  { id: 13, name: 'Ekiti' }, { id: 14, name: 'Enugu' }, { id: 15, name: 'FCT' },
  { id: 16, name: 'Gombe' }, { id: 17, name: 'Imo' }, { id: 18, name: 'Jigawa' },
  { id: 19, name: 'Kaduna' }, { id: 20, name: 'Kano' }, { id: 21, name: 'Katsina' },
  { id: 22, name: 'Kebbi' }, { id: 23, name: 'Kogi' }, { id: 24, name: 'Kwara' },
  { id: 25, name: 'Lagos' }, { id: 26, name: 'Nasarawa' }, { id: 27, name: 'Niger' },
  { id: 28, name: 'Ogun' }, { id: 29, name: 'Ondo' }, { id: 30, name: 'Osun' },
  { id: 31, name: 'Oyo' }, { id: 32, name: 'Plateau' }, { id: 33, name: 'Rivers' },
  { id: 34, name: 'Sokoto' }, { id: 35, name: 'Taraba' }, { id: 36, name: 'Yobe' },
  { id: 37, name: 'Zamfara' },
];

export interface IrevGovRace {
  stateId: number;
  state: string;
  eid: string;         // election _id on IReV
  dateLabel: string;
}

// 28 races of 18 March 2023 + 3 off-cycle races of 11 November 2023.
export const IREV_GOV_2023: IrevGovRace[] = [
  { stateId: 1,  state: 'Abia',        eid: '640698a742c7fc38668b53e8', dateLabel: '18 Mar 2023' },
  { stateId: 2,  state: 'Adamawa',     eid: '6407c2aee71da06b67b7da2d', dateLabel: '18 Mar 2023' },
  { stateId: 3,  state: 'Akwa Ibom',   eid: '6407c2f2e71da06b67b7fe03', dateLabel: '18 Mar 2023' },
  { stateId: 5,  state: 'Bauchi',      eid: '6407c3afe71da06b67b8576f', dateLabel: '18 Mar 2023' },
  { stateId: 6,  state: 'Bayelsa',     eid: '6549830e8f260c2694ceab91', dateLabel: '11 Nov 2023' },
  { stateId: 7,  state: 'Benue',       eid: '6407c3f1e71da06b67b88550', dateLabel: '18 Mar 2023' },
  { stateId: 8,  state: 'Borno',       eid: '6407c445e71da06b67b8b1b5', dateLabel: '18 Mar 2023' },
  { stateId: 9,  state: 'Cross River', eid: '6407c49fe71da06b67b8de74', dateLabel: '18 Mar 2023' },
  { stateId: 10, state: 'Delta',       eid: '6407c4d8e71da06b67b8fb49', dateLabel: '18 Mar 2023' },
  { stateId: 11, state: 'Ebonyi',      eid: '6407c527e71da06b67b92d8c', dateLabel: '18 Mar 2023' },
  { stateId: 14, state: 'Enugu',       eid: '6407c559e71da06b67b94761', dateLabel: '18 Mar 2023' },
  { stateId: 16, state: 'Gombe',       eid: '6407d9bfce35006e92156f2e', dateLabel: '18 Mar 2023' },
  { stateId: 17, state: 'Imo',         eid: '654981dea1d71525c1561d0d', dateLabel: '11 Nov 2023' },
  { stateId: 18, state: 'Jigawa',      eid: '6407d9e6ce35006e9215886f', dateLabel: '18 Mar 2023' },
  { stateId: 19, state: 'Kaduna',      eid: '6407da43ce35006e9215b080', dateLabel: '18 Mar 2023' },
  { stateId: 20, state: 'Kano',        eid: '6407da9ece35006e9215f34d', dateLabel: '18 Mar 2023' },
  { stateId: 21, state: 'Katsina',     eid: '6407db40ce35006e921652ec', dateLabel: '18 Mar 2023' },
  { stateId: 22, state: 'Kebbi',       eid: '6407dbabce35006e92168cd7', dateLabel: '18 Mar 2023' },
  { stateId: 23, state: 'Kogi',        eid: '65497f289246e822ba751fb4', dateLabel: '11 Nov 2023' },
  { stateId: 24, state: 'Kwara',       eid: '6407dc33ce35006e9216cd27', dateLabel: '18 Mar 2023' },
  { stateId: 25, state: 'Lagos',       eid: '6407dc6cce35006e9216e6e4', dateLabel: '18 Mar 2023' },
  { stateId: 26, state: 'Nasarawa',    eid: '6407dcc6ce35006e92175305', dateLabel: '18 Mar 2023' },
  { stateId: 27, state: 'Niger',       eid: '6407dcf3ce35006e92176ee6', dateLabel: '18 Mar 2023' },
  { stateId: 28, state: 'Ogun',        eid: '6407dd45ce35006e92179a17', dateLabel: '18 Mar 2023' },
  { stateId: 31, state: 'Oyo',         eid: '6407dd8cce35006e9217c55e', dateLabel: '18 Mar 2023' },
  { stateId: 32, state: 'Plateau',     eid: '6407ddf5ce35006e9217fd13', dateLabel: '18 Mar 2023' },
  { stateId: 33, state: 'Rivers',      eid: '6407de35ce35006e92182776', dateLabel: '18 Mar 2023' },
  { stateId: 34, state: 'Sokoto',      eid: '6407de9fce35006e9218624f', dateLabel: '18 Mar 2023' },
  { stateId: 35, state: 'Taraba',      eid: '6407dee8ce35006e92188586', dateLabel: '18 Mar 2023' },
  { stateId: 36, state: 'Yobe',        eid: '6407df1cce35006e9218a46b', dateLabel: '18 Mar 2023' },
  { stateId: 37, state: 'Zamfara',     eid: '6407df50ce35006e9218bd6e', dateLabel: '18 Mar 2023' },
];

// ── Slimmed shapes served by our proxy routes ────────────────────────────────

export interface IrevWard {
  id: string;        // mongo _id (used for the PU query)
  name: string;
  code: string;
}

export interface IrevLga {
  id: string;
  name: string;
  code: string;
  wards: IrevWard[];
}

export interface IrevPu {
  id: string;
  name: string;
  code: string;      // full delimited PU code e.g. 13-11-01-003
  documentUrl: string | null;   // EC8A sheet PDF (mirror host)
  updatedAt: string | null;
}

// Rewrite any upstream sheet URL onto the working DO Spaces mirror.
// Primary URLs look like https://docs.inecelectionresults.net/elections_prod/<eid_num>/...
// The mirror stores the same path under /<eid_num>/elections_prod/<eid_num>/...
export function toMirrorDocUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw) return null;
  if (raw.startsWith(IREV_DOCS_MIRROR)) return raw;
  const m = raw.match(/\/elections_prod\/(\d+)\/(.+)$/);
  if (!m) return null;
  return `${IREV_DOCS_MIRROR}/${m[1]}/elections_prod/${m[1]}/${m[2]}`;
}
