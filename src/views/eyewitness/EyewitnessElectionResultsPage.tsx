'use client';

/*
 * Eyewitness / Situation-Room Election Results — mirrors the public /results
 * page exactly (same tabs, hubs and drill-downs) inside the dashboard shell,
 * minus the public hero carousel / navbar / ticker (`embedded` mode).
 * Reused by every situation-room tier (national/state/LGA/ward/PU-agent)
 * for both OK and ADC party portals.
 */

import { Suspense } from 'react';
import ElectionResultsPage from '@/views/ElectionResultsPage';
import { EkitiLiveProvider } from '@/components/ekiti/EkitiLiveProvider';

export default function EyewitnessElectionResultsPage() {
  return (
    <Suspense>
      <EkitiLiveProvider>
        <ElectionResultsPage embedded />
      </EkitiLiveProvider>
    </Suspense>
  );
}
