'use client';

/**
 * Google Analytics 4 — loads gtag.js when NEXT_PUBLIC_GA_ID is set
 * (e.g. G-XXXXXXXXXX) and reports SPA route changes as page_view events.
 * Renders nothing (a silent no-op) until the ID is configured.
 *
 * Privacy notes:
 *  - Raw query params are kept OUT of page_path and page_location to avoid
 *    accidentally forwarding PII or tokens to GA.
 *  - Allowlisted UTM values (utm_source/medium/campaign/content/term) from the
 *    current URL are attached as flat campaign event params instead.
 *  - First-touch UTM is stored session-scoped via socialAnalytics helpers.
 */

import Script from 'next/script';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  extractUtmParams,
  storeFirstTouchUtm,
  firePageView,
} from '@/lib/socialAnalytics';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

export function RouteTracker({ gaReady }: { gaReady: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Extract only allowlisted UTM params from the current URL
    const utm = extractUtmParams(searchParams);

    // Persist first-touch even when GA is disabled or still loading.
    storeFirstTouchUtm(utm);

    if (!gaReady || typeof window.gtag !== 'function') return;

    // Fire page_view with clean path and the stored first-touch campaign.
    firePageView(pathname);
  }, [gaReady, pathname, searchParams]);

  return null;
}

export default function GoogleAnalytics() {
  const [gaReady, setGaReady] = useState(false);

  return (
    <>
      {GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive" onReady={() => setGaReady(true)}>
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}', { send_page_view: false });
            `}
          </Script>
        </>
      )}
      {/* useSearchParams requires a Suspense boundary in the App Router */}
      <Suspense fallback={null}>
        <RouteTracker gaReady={Boolean(GA_ID && gaReady)} />
      </Suspense>
    </>
  );
}
