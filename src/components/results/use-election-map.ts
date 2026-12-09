'use client';

import { useEffect, useState } from 'react';
import type { GeographyQuery } from '@/lib/irev-geography-types';
import type { ElectionMapResponse, MapElection } from '@/lib/election-map-types';

export function useElectionMap(election: MapElection, query: GeographyQuery) {
  const { state, lga, ward } = query;
  const key = JSON.stringify([election, state ?? '', lga ?? '', ward ?? '']);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string; data: ElectionMapResponse | null; phase: 'loading' | 'ready' | 'error';
  }>({ key: '', data: null, phase: 'loading' });
  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;
    let sequence = 0;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const request = ++sequence;
      setResult({ key, data: null, phase: 'loading' });
      const params = new URLSearchParams({ election });
      if (state) params.set('state', state);
      if (lga) params.set('lga', lga);
      if (ward) params.set('ward', ward);
      fetch(`/api/election-map?${params}`, {
        signal: controller.signal, credentials: 'include', cache: 'no-store',
      }).then(async response => {
        if (!response.ok) throw new Error('Election map unavailable');
        return response.json() as Promise<ElectionMapResponse>;
      }).then(data => {
        if (data.election !== election || !data.geography || !Array.isArray(data.geography.items) ||
          !data.scope || !data.areas || !data.sources ||
          (data.query.state ?? '') !== (state ?? '') ||
          (data.query.lga ?? '') !== (lga ?? '') ||
          (data.query.ward ?? '') !== (ward ?? '')) throw new Error('Mismatched election map response');
        if (active && request === sequence) setResult({ key, data, phase: 'ready' });
      }).catch(() => {
        if (active && request === sequence) setResult({ key, data: null, phase: 'error' });
      });
    };
    load();
    const timer = setInterval(load, 60_000);
    return () => { active = false; sequence++; controller?.abort(); clearInterval(timer); };
  }, [election, state, lga, ward, key, revision]);
  return {
    data: result.key === key ? result.data : null,
    phase: result.key === key ? result.phase : 'loading',
    refresh: () => setRevision(value => value + 1),
  };
}
