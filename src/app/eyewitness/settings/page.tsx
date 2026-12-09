import { Suspense } from 'react';
import SettingsPage from '@/views/eyewitness/SettingsPage';

export default function Page() {
  return (
    <Suspense>
      <SettingsPage />
    </Suspense>
  );
}
