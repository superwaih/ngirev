'use client';

import { useEffect, useState } from 'react';
import type { GeographyQuery } from '@/lib/irev-geography-types';
import type { CoverageMapStats, DonationsMapResponse } from '@/lib/donations-map-types';
export type CoverageMetric = 'coverage' | 'registered' | 'fundedEstimate' | 'openSlots' | 'fundingGapEstimate';
export const metricNames: Record<CoverageMetric, string> = {
  coverage: 'Reporter coverage %', registered: 'Registered reporters',
  fundedEstimate: 'Funded reporters (estimate)', openSlots: 'Open slots (indicative)',
  fundingGapEstimate: 'Funding gap (estimated reporter slots)',
};
export const formatCount = (value: number) => value.toLocaleString('en-NG', { maximumFractionDigits: 1 });
export const metricText = (stats: CoverageMapStats | null | undefined, metric: CoverageMetric) =>
  stats ? `${formatCount(stats[metric])}${metric === 'coverage' ? '%' : ''}` : 'Unknown';
export function metricView(stats: CoverageMapStats | null | undefined, metric: CoverageMetric, max: number) {
  if (!stats) return { color: '#89948e', opacity: .35, text: 'Unknown', value: null };
  const value = stats[metric];
  const ratio = metric === 'coverage' ? value / 100 : value / Math.max(max, 1);
  const color = metric === 'openSlots' || metric === 'fundingGapEstimate' ? '#aa7428' : '#16734e';
  return { color, opacity: value === 0 ? .12 : .25 + Math.min(1, Math.max(0, ratio)) * .55, text: metricText(stats, metric), value };
}
export function useDonationsMap(query: GeographyQuery) {
  const { state, lga, ward } = query;
  const queryKey = JSON.stringify([state ?? '', lga ?? '', ward ?? '']);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string; data: DonationsMapResponse | null; phase: 'loading' | 'ready' | 'error';
  }>({ key: '', data: null, phase: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setResult({ key: queryKey, data: null, phase: 'loading' });
    const params = new URLSearchParams();
    if (state) params.set('state', state);
    if (lga) params.set('lga', lga);
    if (ward) params.set('ward', ward);
    fetch(`/api/donations-map${params.size ? `?${params}` : ''}`, {
      signal: controller.signal, credentials: 'include', cache: 'no-store',
    }).then(async response => {
      if (!response.ok) throw new Error('Coverage unavailable');
      return response.json() as Promise<DonationsMapResponse>;
    }).then(data => {
      if (!data.geography || !Array.isArray(data.geography.items) || !data.coverage || !data.assumptions) {
        throw new Error('Invalid coverage response');
      }
      if (active) setResult({ key: queryKey, data, phase: 'ready' });
    }).catch(() => {
      if (active) setResult({ key: queryKey, data: null, phase: 'error' });
    });
    return () => { active = false; controller.abort(); };
  }, [state, lga, ward, queryKey, revision]);
  // Never expose a preceding area's metrics, including the render before effect cleanup.
  return {
    data: result.key === queryKey ? result.data : null,
    phase: result.key === queryKey ? result.phase : 'loading',
    retry: () => setRevision(value => value + 1),
  };
}
