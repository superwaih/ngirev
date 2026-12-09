import { Suspense } from 'react';
import { StateAssemblyResultPage } from '@/views/ElectionResultsPage';

export default function Page() {
  return (
    <Suspense>
      <StateAssemblyResultPage />
    </Suspense>
  );
}
