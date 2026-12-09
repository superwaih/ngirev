import { Suspense } from 'react';
import VerifiedEyewitnessResultsPage from '@/views/VerifiedEyewitnessResultsPage';
import { createPublicMetadata, buildOgImageUrl } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'Verified Eyewitness Results',
  description:
    'Approved EC8A aggregate vote totals and BVAS evidence submitted by trained eyewitness volunteers — drill from election to individual polling unit.',
  path: '/results/verified',
  ogImageUrl: buildOgImageUrl({
    title: 'Verified Eyewitness Results',
    description:
      'Approved EC8A aggregate vote totals and BVAS evidence from trained eyewitness volunteers.',
    path: '/results/verified',
    eyebrow: 'EYEWITNESS EVIDENCE',
    stat: 'Approved EC8A · BVAS evidence · Polling-unit drill-down',
    status: 'APPROVED',
  }),
});

export default function Page() {
  return (
    <Suspense>
      <VerifiedEyewitnessResultsPage />
    </Suspense>
  );
}
