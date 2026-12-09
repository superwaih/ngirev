import VoterRightsPage from '@/views/VoterRightsPage';
import { createPublicMetadata, buildOgImageUrl, jsonLd } from '@/lib/publicSeo';
import { SITE_URL } from '@/lib/siteConfig';

const title = 'Know Your Voting Rights & Legal Aid Guide';
const description =
  'Practical, safety-first guidance for Nigerian voters who are turned away, intimidated, denied accreditation or waiting in line when polls close.';

export const metadata = createPublicMetadata({
  title,
  description,
  path: '/rights',
  ogImageUrl: buildOgImageUrl({
    title,
    description,
    path: '/rights',
    eyebrow: 'VOTER RIGHTS',
    stat: 'Your rights at the polling unit — plain language',
    status: 'CITIZEN GUIDE',
  }),
});

export default function RightsRoute() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: title,
            description,
            url: `${SITE_URL}/rights`,
            isPartOf: {
              '@type': 'WebSite',
              name: 'NGelectionpolls',
              url: SITE_URL,
            },
          }),
        }}
      />
      <VoterRightsPage />
    </>
  );
}