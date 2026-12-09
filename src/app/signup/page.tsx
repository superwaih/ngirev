import { Suspense } from 'react';
import { createPublicMetadata } from '@/lib/publicSeo';
import SignupPage from '@/views/SignupPage';

export const metadata = createPublicMetadata({
  title: 'Create Your Election Monitoring Account',
  description:
    'Register as an NGelectionpolls eyewitness reporter, subscriber, or volunteer and help strengthen transparent elections in Nigeria.',
  path: '/signup',
});

export default function Page() {
  return (
    <Suspense>
      <SignupPage />
    </Suspense>
  );
}
