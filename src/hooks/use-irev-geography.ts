'use client';

import { useEffect, useState } from 'react';
import type { GeographyQuery, GeographyResponse } from '@/lib/irev-geography-types';

export function useIrevGeography(query: GeographyQuery) {
  const [data, setData] = useState<GeographyResponse | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [revision, setRevision] = useState(0);
  const { state, lga, ward } = query;
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setPhase('loading');
    setData(null);
    const params = new URLSearchParams();
    if (state) params.set('state', state);
    if (lga) params.set('lga', lga);
    if (ward) params.set('ward', ward);
    fetch(`/api/irev-geography${params.size ? `?${params}` : ''}`, {
      signal: controller.signal, credentials: 'include',
    }).then(async response => {
      if (!response.ok) throw new Error('Geography unavailable');
      return response.json() as Promise<GeographyResponse>;
    }).then(response => {
      if (active) { setData(response); setPhase('ready'); }
    }).catch(() => { if (active) setPhase('error'); });
    return () => { active = false; controller.abort(); };
  }, [state, lga, ward, revision]);
  return { data, phase, retry: () => setRevision(value => value + 1) };
}
