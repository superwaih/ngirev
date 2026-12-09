import { RESOURCE_FAQS } from '@/data/publicFaq';
import { createPublicMetadata, buildOgImageUrl, jsonLd } from '@/lib/publicSeo';
import ResourcesPage from '@/views/ResourcesPage';

export const metadata = createPublicMetadata({
  title: 'Resources — Training, Guidelines & Support',
  description:
    "Election guides, INEC guidelines summaries, eyewitness training materials and downloadable documents.",
  path: '/resources',
  ogImageUrl: buildOgImageUrl({
    title: 'Resources — Training, Guidelines & Support',
    description: 'Election guides, INEC guidelines summaries, eyewitness training materials and downloadable documents.',
    path: '/resources',
    eyebrow: 'RESOURCE CENTRE',
        stat: '6 tutorial topics · 6 guide topics · 150K+ reporter network',
    status: 'FREE ACCESS',
  }),
});

const faqJsonLd = jsonLd({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: RESOURCE_FAQS.map(item => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a,
    },
  })),
});

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqJsonLd }} />
      <ResourcesPage />
    </>
  );
}
