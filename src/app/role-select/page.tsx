import { createPublicMetadata } from '@/lib/publicSeo';
import RoleSelectionPage from '@/views/RoleSelectionPage';

export const metadata = createPublicMetadata({
  title: 'Choose Your NGelectionpolls Role',
  description:
    'Choose how you participate in NGelectionpolls as an eyewitness reporter, subscriber, volunteer, or election partner.',
  path: '/role-select',
});

export default function Page() {
  return <RoleSelectionPage />;
}
