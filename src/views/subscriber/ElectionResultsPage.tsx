'use client';

/*
 * Subscriber Election Results — mirrors the public /results page exactly
 * (same tabs, hubs and drill-downs) inside the dashboard shell, minus the
 * public hero carousel / navbar / ticker (`embedded` mode).
 */

import { Suspense } from 'react';
import ElectionResultsPage from '@/views/ElectionResultsPage';
import { EkitiLiveProvider } from '@/components/ekiti/EkitiLiveProvider';

export default function SubscriberElectionResults() {
  return (
    <Suspense>
      <EkitiLiveProvider>
        <ElectionResultsPage embedded />
      </EkitiLiveProvider>
    </Suspense>
  );
}
