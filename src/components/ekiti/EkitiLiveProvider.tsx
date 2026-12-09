'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { EKITI_STATE, type EkState } from '../../data/ekitiResults';
import { EKITI_UPLOADS_FALLBACK, type EkUploadStats } from '../../data/ekitiLive';

export type EkitiLiveStatus = 'static' | 'live' | 'error';

interface EkitiLiveValue {
  state: EkState;
  status: EkitiLiveStatus;
  fetchedAt: Date | null;
  uploads: EkUploadStats;
  uploadsStatus: EkitiLiveStatus;
  uploadsFetchedAt: Date | null;
}

// Initial value = the static dataset, so SSR and the first client render are
// identical (no hydration drift). Live data is swapped in after mount.
const EkitiLiveContext = createContext<EkitiLiveValue>({
  state: EKITI_STATE,
  status: 'static',
  fetchedAt: null,
  uploads: EKITI_UPLOADS_FALLBACK,
  uploadsStatus: 'static',
  uploadsFetchedAt: null,
});

export function EkitiLiveProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EkState>(EKITI_STATE);
  const [status, setStatus] = useState<EkitiLiveStatus>('static');
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);
  const [uploads, setUploads] = useState<EkUploadStats>(EKITI_UPLOADS_FALLBACK);
  const [uploadsStatus, setUploadsStatus] = useState<EkitiLiveStatus>('static');
  const [uploadsFetchedAt, setUploadsFetchedAt] = useState<Date | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/ekiti-results');
        if (!res.ok) throw new Error(`status ${res.status}`);
        const json = await res.json();
        if (!alive || !json?.state) throw new Error('no state in response');
        setState(json.state as EkState);
        setFetchedAt(json.fetchedAt ? new Date(json.fetchedAt) : new Date());
        setStatus('live');
      } catch {
        // Keep the static fallback already in state; just flag the failure.
        if (alive) setStatus('error');
      }
    })();
    (async () => {
      try {
        const res = await fetch('/api/ekiti-uploads');
        if (!res.ok) throw new Error(`status ${res.status}`);
        const json = await res.json();
        if (!alive || !json?.uploads) throw new Error('no uploads in response');
        setUploads(json.uploads as EkUploadStats);
        setUploadsFetchedAt(json.fetchedAt ? new Date(json.fetchedAt) : new Date());
        setUploadsStatus('live');
      } catch {
        if (alive) setUploadsStatus('error');
      }
    })();
    return () => { alive = false; };
  }, []);

  return (
    <EkitiLiveContext.Provider value={{ state, status, fetchedAt, uploads, uploadsStatus, uploadsFetchedAt }}>
      {children}
    </EkitiLiveContext.Provider>
  );
}

export function useEkitiLive(): EkitiLiveValue {
  return useContext(EkitiLiveContext);
}
