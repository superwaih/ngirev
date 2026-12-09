import DonationsPublicPage from '@/views/DonationsPublicPage';
import { createPublicMetadata } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'Donations & Polling Unit Sponsorship',
  description:
    "Sponsor eyewitness coverage of Nigerian polling units and follow every donation on the public transparency ledger.",
  path: '/donations',
});

export default function Page() {
  return <DonationsPublicPage />;
}
