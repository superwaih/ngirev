import { Suspense } from 'react';
import SubscriberDashboard from '@/views/subscriber/DashboardPage';

export default function Page() {
  return (
    <Suspense>
      <SubscriberDashboard />
    </Suspense>
  );
}
