import DiasporaPage from '@/views/DiasporaPage';
import { DIASPORA_FAQS } from '@/data/publicFaq';
import { createPublicMetadata, buildOgImageUrl, jsonLd } from '@/lib/publicSeo';

export const metadata = createPublicMetadata({
  title: 'Secure 2027 — Nigerian Diaspora Election Action',
  description:
    'Nigerians abroad can help protect the 2027 elections through verified donations, remote volunteering, civic advocacy, and public accountability.',
  path: '/diaspora',
  ogImageUrl: buildOgImageUrl({
    title: 'Secure 2027 — Nigerian Diaspora Election Action',
    description: 'Nigerians abroad can help protect the 2027 elections through verified donations, remote volunteering, civic advocacy, and public accountability.',
    path: '/diaspora',
    eyebrow: 'DIASPORA ACTION',
    stat: 'Donate · Volunteer · Advocate from anywhere in the world',
    status: '2027 ELECTION',
  }),
});

const faqJsonLd = jsonLd({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: DIASPORA_FAQS.map(item => ({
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
      <DiasporaPage />
    </>
  );
}