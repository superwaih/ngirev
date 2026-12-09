import { Suspense } from 'react';
import PartnerVerifyPage from '@/views/PartnerVerifyPage';

export default function Page() {
  return (
    <Suspense>
      <PartnerVerifyPage />
    </Suspense>
  );
}
