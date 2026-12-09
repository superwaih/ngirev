/**
 * Central site configuration used by SEO metadata, the sitemap and robots.txt.
 * NEXT_PUBLIC_SITE_URL overrides when set; in production builds the canonical
 * www domain is the default so SEO tags are correct without any env config,
 * and development falls back to localhost.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === 'production' ? 'https://www.ngelectionpolls.org' : 'http://localhost:5000')
).replace(/\/$/, '');

export const SITE_NAME = 'NGelectionpolls';

export const SITE_DESCRIPTION =
  "Nigeria's citizen-powered, non-partisan election monitor — real-time, verified results and eyewitness reports from 176,000+ polling units nationwide.";

/** Public, indexable routes for the sitemap. */
export const PUBLIC_ROUTES: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' }[] = [
  { path: '/', priority: 1.0, changeFrequency: 'daily' },
  { path: '/results', priority: 0.9, changeFrequency: 'daily' },
  { path: '/results/ekiti-2026', priority: 0.9, changeFrequency: 'daily' },
  { path: '/results/osun-2026', priority: 0.9, changeFrequency: 'daily' },
  { path: '/results/inec-2023', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/donations', priority: 0.8, changeFrequency: 'daily' },
  { path: '/donate', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/transparency', priority: 0.7, changeFrequency: 'daily' },
  { path: '/news', priority: 0.7, changeFrequency: 'daily' },
  { path: '/resources', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/store', priority: 0.5, changeFrequency: 'weekly' },
  { path: '/fact-check', priority: 0.6, changeFrequency: 'weekly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/diaspora', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/register', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/rights', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/compare', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/signup', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/role-select', priority: 0.5, changeFrequency: 'monthly' },
];
