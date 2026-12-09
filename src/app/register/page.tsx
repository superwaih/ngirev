import VoterRegistrationPage from '@/views/VoterRegistrationPage';
import { createPublicMetadata, buildOgImageUrl, jsonLd } from '@/lib/publicSeo';
import { SITE_URL } from '@/lib/siteConfig';

const title = 'Voter Registration Countdown & CVR Guide';
const description =
  'Track the current INEC voter registration deadline, check CVR eligibility and follow official registration steps for Nigeria\u2019s 2027 elections.';

export const metadata = createPublicMetadata({
  title,
  description,
  path: '/register',
  ogImageUrl: buildOgImageUrl({
    title,
    description,
    path: '/register',
    eyebrow: 'VOTER REGISTRATION',
    stat: 'Are you registered? Check INEC CVR eligibility now',
    status: '2027 ELECTION',
  }),
});

export default function RegisterRoute() {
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
            url: `${SITE_URL}/register`,
            isPartOf: {
              '@type': 'WebSite',
              name: 'NGelectionpolls',
              url: SITE_URL,
            },
          }),
        }}
      />
      <VoterRegistrationPage />
    </>
  );
}