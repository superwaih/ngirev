import IrevComparisonPage from '@/views/IrevComparisonPage';
import { createPublicMetadata } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'IReV & Eyewitness Comparison',
  description: 'Compare public Osun 2026 polling-unit evidence, separate source re-collations and EC8A sheets. Source availability is disclosed; unavailable figures are never invented.',
  path: '/irev-comparison',
});

export default function Page() {
  return <IrevComparisonPage />;
}
