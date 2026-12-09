import { Suspense } from 'react';
import SubscriberSettings from '@/views/subscriber/SettingsPage';

export default function Page() {
  return (
    <Suspense>
      <SubscriberSettings />
    </Suspense>
  );
}
