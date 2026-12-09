import { Suspense } from 'react';
import FactCheckPage from '@/views/FactCheckPage';
import { createPublicMetadata } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'Fact-Check AI',
  description:
    "Verify Nigerian election claims instantly with the NGelectionpolls AI fact-checking assistant.",
  path: '/fact-check',
});

export default function Page() {
  return (
    <Suspense fallback={null}>
      <FactCheckPage />
    </Suspense>
  );
}
