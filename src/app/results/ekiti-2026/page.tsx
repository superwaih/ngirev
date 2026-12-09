import { createPublicMetadata, buildOgImageUrl } from '@/lib/publicSeo';
import EkitiLiveResultsPage from '@/views/EkitiLiveResultsPage';
import { EkitiLiveProvider } from '@/components/ekiti/EkitiLiveProvider';

export const metadata = createPublicMetadata({
  title: 'Ekiti 2026 Governorship Election Results',
  description:
    'Follow verified Ekiti State 2026 governorship election results from state level through LGAs, wards, and individual polling units.',
  path: '/results/ekiti-2026',
  ogImageUrl: buildOgImageUrl({
    title: 'Ekiti 2026 Governorship Election Results',
    description: 'Follow verified Ekiti State 2026 governorship election results from state level through LGAs, wards, and individual polling units.',
    path: '/results/ekiti-2026',
    eyebrow: 'EKITI 2026 · GOVERNORSHIP',
    stat: '1,059,360 registered voters · 16 LGAs · 177 wards · 2,445 PUs',
    status: 'LIVE RESULTS',
  }),
});

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return (
    <EkitiLiveProvider>
      <EkitiLiveResultsPage initialTab={tab === 'map' ? 'map' : 'results'} />
    </EkitiLiveProvider>
  );
}
