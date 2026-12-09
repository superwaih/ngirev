// ── 2023 Presidential Election — Ekiti State full collation ───────────────
// Dataset built by scripts/irev-ekiti: every polling-unit Form EC8A sheet on
// INEC IReV was rendered and read with AI vision, then rolled up
// PU → Ward → LGA → State. Unreadable / missing sheets carry a status and
// contribute nothing to the rollups (no guessed numbers).
import raw from './ekitiPres2023.json';

export interface P23PartyResult { code: string; votes: number; }

export type P23PUStatus = 'ok' | 'no_sheet' | 'error' | 'unreadable' | 'missing';

export interface P23PU {
  id: string; name: string; code: string;
  status: P23PUStatus;
  docUrl: string | null;
  results: P23PartyResult[];
  registered: number | null;
  accredited: number | null;
  presidingOfficer: string | null;
}

export interface P23Ward {
  id: string; name: string; code: string;
  results: P23PartyResult[];
  registered: number; accredited: number;
  pusReported: number; pus: P23PU[];
}

export interface P23LGA {
  id: string; name: string; code: string;
  results: P23PartyResult[];
  registered: number; accredited: number;
  pusReported: number; totalPus: number;
  wards: P23Ward[];
}

export interface P23State {
  meta: {
    election: string; scope: string; dateLabel: string;
    source: string; generatedAt: string;
  };
  results: P23PartyResult[];
  registered: number; accredited: number;
  pusReported: number; totalPus: number;
  lgas: P23LGA[];
}

export const EKITI_PRES_2023 = raw as P23State;

export const p23SumVotes = (rs: P23PartyResult[]) => rs.reduce((s, r) => s + r.votes, 0);

export const p23Leading = (rs: P23PartyResult[]): P23PartyResult =>
  rs.length ? rs.reduce((a, b) => (b.votes > a.votes ? b : a)) : { code: '', votes: 0 };

export const P23_STATUS_LABEL: Record<P23PUStatus, string> = {
  ok: 'Sheet read successfully',
  no_sheet: 'No sheet uploaded to IReV',
  error: 'Sheet could not be processed',
  unreadable: 'Sheet unreadable — view original',
  missing: 'Not yet processed',
};
