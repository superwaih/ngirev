import type { Metadata } from 'next';
import OsunResultsPage from '@/views/OsunResultsPage';
import { titleCase } from '@/data/osunRace';
import { buildOsunTree } from '@/data/osunTreeServer';
import { buildOgImageUrl } from '@/lib/publicSeo';
import { SITE_URL } from '@/lib/siteConfig';

export async function generateMetadata(
  { searchParams }: { searchParams: Promise<{ lga?: string }> },
): Promise<Metadata> {
  const { lga } = await searchParams;
  const title = lga
    ? `${titleCase(lga)} LGA — Osun 2026 Governorship Results`
    : '2026 Osun Governorship — Results';
  const description = lga
    ? `Final collated results for ${titleCase(lga)} LGA in the Osun State 2026 Governorship Election, declared by INEC on 16 August 2026. Drill down to ward and polling-unit level.`
    : 'Osun State Governorship Election 2026 final results — winner declared by INEC on 16 August 2026, with State → LGA → Ward → PU drill-down.';

  // When an LGA param is present, use the existing dynamic Osun LGA OG image.
  // When no LGA is specified, use the generic branded public OG image.
  const ogImage = lga
    ? `${SITE_URL}/api/og/osun-lga?lga=${encodeURIComponent(lga)}`
    : buildOgImageUrl({
        title: '2026 Osun Governorship — Results',
        description: 'Osun State Governorship Election 2026 final results — winner declared by INEC on 16 August 2026, with State → LGA → Ward → PU drill-down.',
        path: '/results/osun-2026',
        eyebrow: 'OSUN 2026 · GOVERNORSHIP',
        stat: '2,339,233 registered voters · 30 LGAs · 332 wards · 3,763 PUs',
        status: 'OFFICIAL RESULTS',
      });

  return {
    title,
    description,
    alternates: { canonical: '/results/osun-2026' },
    openGraph: { title, description, images: [{ url: ogImage, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title, description, images: [ogImage] },
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ lga?: string; tab?: string }> }) {
  const tree = await buildOsunTree();
  const { lga, tab } = await searchParams;
  return <OsunResultsPage tree={tree} initialLga={lga} initialTab={tab === 'map' ? 'map' : 'results'} />;
}
