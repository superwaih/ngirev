import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/siteConfig';
import { createPublicMetadata, jsonLd } from '@/lib/publicSeo';
import LandingPage from '@/views/LandingPage';

export const metadata = createPublicMetadata({
  title: 'Nigeria Election Monitoring & Real-time Results',
  description: SITE_DESCRIPTION,
  path: '/',
});

const organizationJsonLd = jsonLd({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/ngep-logo.png`,
  description: SITE_DESCRIPTION,
  sameAs: [
    'https://x.com/ngelectionpolls',
    'https://www.instagram.com/ngelectionpolls/',
    'https://www.youtube.com/@NgelectionPolls',
  ],
});

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd }} />
      <LandingPage />
    </>
  );
}
