import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/siteConfig';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // keep private portals, auth flows and APIs out of search results
        disallow: [
          '/api/',
          '/super-admin',
          '/administrator',
          '/admin-login',
          '/eyewitness',
          '/subscriber',
          '/situation-room',
          '/adc-situation-room',
          '/partner-verify',
          '/reset-password',
          '/login',
          '/eyewitness-volunteer-biodata',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
