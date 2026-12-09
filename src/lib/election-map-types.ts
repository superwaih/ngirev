import type { GeographyQuery, GeographyResponse } from './irev-geography-types';

export type MapElection = 'ekiti-2026' | 'osun-2026';
export type ElectionMapLayer = 'results' | 'demographics' | 'irev' | 'incidents' | 'turnout';
export type ElectionMapArea = {
  expected: number;
  reported: number;
  votes: Record<string, number>;
  validVotes: number | null;
  leader: string | null;
  tied: boolean;
  accredited: number | null;
  accreditedPus: number;
  turnout: number | null;
  turnoutAccredited: number;
  turnoutRegistered: number;
  turnoutPus: number;
  sheets: number;
  sheetUrl: string | null;
  demographics: {
    registered: number | null; female: number | null; male: number | null;
    pwd: number | null; youth: number | null; middle: number | null; older: number | null;
    source: string;
  };
  incidents: { count: number | null; categories: Record<string, number>; simulated: boolean; note: string };
};
export type ElectionMapResponse = {
  election: MapElection;
  label: string;
  geography: GeographyResponse;
  query: GeographyQuery;
  scope: ElectionMapArea;
  areas: Record<string, ElectionMapArea>;
  sources: {
    results: string; resultsAvailable: boolean;
    sheets: string; sheetsAvailable: boolean;
    demographics: string; incidents: string; turnout: string;
  };
  fetchedAt: string;
};
