import type { GeographyResponse } from './irev-geography-types';
export type CoverageMapStats = {
  required: number; registered: number; fundedEstimate: number;
  openSlots: number; fundingGapEstimate: number; coverage: number;
};
export type DonationsMapResponse = {
  geography: GeographyResponse;
  coverage: Record<string, CoverageMapStats | null>;
  scope: CoverageMapStats;
  assumptions: { reportersPerPu: number; stipend: number };
  modelled: true;
};
