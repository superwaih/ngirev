import ComparisonPage from '@/views/ComparisonPage';
import { createPublicMetadata, buildOgImageUrl, jsonLd } from '@/lib/publicSeo';
import { SITE_URL } from '@/lib/siteConfig';

const title = 'Election Monitoring Platforms: An Honest Comparison';
const description =
  'A sourced, non-partisan comparison of NGelectionpolls, N-Alert and Yiaga Africa Watching The Vote across purpose, governance, coverage and public access.';

export const metadata = createPublicMetadata({
  title,
  description,
  path: '/compare',
  ogImageUrl: buildOgImageUrl({
    title,
    description,
    path: '/compare',
    eyebrow: 'PLATFORM COMPARISON',
    stat: 'NGelectionpolls vs N-Alert vs Yiaga Africa — side by side',
    status: 'NON-PARTISAN',
  }),
});

export default function CompareRoute() {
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
            url: `${SITE_URL}/compare`,
            dateModified: '2026-08-22',
            isPartOf: {
              '@type': 'WebSite',
              name: 'NGelectionpolls',
              url: SITE_URL,
            },
          }),
        }}
      />
      <ComparisonPage />
    </>
  );
}