import type { Metadata } from 'next';
import ElectionNewsPage from '@/views/ElectionNewsPage';

export const metadata: Metadata = {
  title: 'Election News & Update — NGelectionpolls',
  description:
    'Stay informed on past, ongoing and upcoming Nigerian elections — the declared 2026 Ekiti State gubernatorial result and the upcoming 2026 Osun State gubernatorial election.',
};

export default function Page() {
  return <ElectionNewsPage />;
}
