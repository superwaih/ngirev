import type { Metadata } from 'next';
import { SITE_NAME } from '@/lib/siteConfig';

type PublicMetadataInput = {
  title: string;
  description: string;
  path: string;
  /**
   * Optional page-specific Open Graph image URL.
   * When omitted the branded /api/og/public route is used as the fallback,
   * constructed from title, description and path.
   */
  ogImageUrl?: string;
};

/**
 * Build the branded public OG image URL from page parameters.
 * The route.tsx handler reads these query params to render the ImageResponse.
 */
export function buildOgImageUrl(params: {
  title: string;
  description: string;
  path: string;
  eyebrow?: string;
  stat?: string;
  status?: string;
}): string {
  const q = new URLSearchParams();
  q.set('title', params.title);
  q.set('description', params.description);
  q.set('path', params.path);
  if (params.eyebrow) q.set('eyebrow', params.eyebrow);
  if (params.stat) q.set('stat', params.stat);
  if (params.status) q.set('status', params.status);
  const previewHost = process.env.VERCEL_ENV === 'preview'
    ? process.env.VERCEL_URL?.replace(/^https?:\/\//, '').replace(/\/$/, '')
    : undefined;
  const previewOrigin = previewHost ? `https://${previewHost}` : '';
  return `${previewOrigin}/api/og/public?${q.toString()}`;
}

export function createPublicMetadata({
  title,
  description,
  path,
  ogImageUrl,
}: PublicMetadataInput): Metadata {
  // Fall back to branded generic OG image if no explicit URL supplied.
  const imageUrl = ogImageUrl ?? buildOgImageUrl({ title, description, path });

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title,
      description,
      url: path,
      images: [{ url: imageUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

export function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
