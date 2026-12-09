import type { Metadata } from 'next';
import '../index.css';
import { ThemeProvider } from '@/context/ThemeContext';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from '@/lib/siteConfig';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Real-time Election Monitoring`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'Nigeria elections', 'election results', 'INEC', 'IReV', 'polling unit results',
    'election monitoring', 'Osun 2026', 'Ekiti 2026', 'governorship election',
    'eyewitness reporters', 'election transparency',
  ],
  applicationName: SITE_NAME,
  icons: { icon: '/favicon.svg' },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Real-time Election Monitoring`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: '/hero.png', width: 1200, height: 630, alt: `${SITE_NAME} — live election results dashboard` }],
    locale: 'en_NG',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Real-time Election Monitoring`,
    description: SITE_DESCRIPTION,
    images: ['/hero.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('ng-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>{children}</ThemeProvider>
        <GoogleAnalytics />
      </body>
    </html>
  );
}
