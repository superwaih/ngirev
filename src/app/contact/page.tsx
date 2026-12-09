import { CONTACT_FAQ_ITEMS } from '@/data/publicFaq';
import { createPublicMetadata, jsonLd } from '@/lib/publicSeo';
import ContactPage from '@/views/ContactPage';

export const metadata = createPublicMetadata({
  title: 'Contact Us',
  description:
    "Get in touch with the NGelectionpolls team — partnerships, press, volunteering and support.",
  path: '/contact',
});

const faqJsonLd = jsonLd({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: Object.values(CONTACT_FAQ_ITEMS).flat().map(item => ({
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
      <ContactPage />
    </>
  );
}
