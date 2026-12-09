import { Suspense } from 'react';
import ElectionResultsPage from '@/views/ElectionResultsPage';
import { EkitiLiveProvider } from '@/components/ekiti/EkitiLiveProvider';
import { createPublicMetadata, buildOgImageUrl } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'Election Results',
  description:
    "Live and historical Nigerian election results — drill from state to LGA, ward and polling unit with verified eyewitness and INEC IReV data.",
  path: '/results',
  ogImageUrl: buildOgImageUrl({
    title: 'Nigerian Election Results',
    description: 'Live and historical results — drill from state to LGA, ward and polling unit with verified eyewitness and INEC IReV data.',
    path: '/results',
    eyebrow: 'ELECTION RESULTS',
    stat: '176,000+ polling units · State → LGA → Ward → PU drill-down',
    status: 'LIVE',
  }),
});

export default function Page() {
  return (
    <Suspense>
      <EkitiLiveProvider>
        <ElectionResultsPage />
      </EkitiLiveProvider>
    </Suspense>
  );
}
