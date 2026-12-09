'use client';

/**
 * SocialActionPanel
 *
 * A panel rendered in the public Footer (above link columns) that provides:
 *  1. "Report what you see" → /signup?role=eyewitness
 *  2. "Check your polling unit" → /results/inec-2023
 *  3. "Share this platform" — native Web Share with clipboard fallback
 *
 * All interactions fire GA4 events through the safe socialAnalytics helpers.
 * No conversion/success events are fired.
 */

import { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  trackReportCta,
  trackPollingUnitCta,
  trackShare,
} from '@/lib/socialAnalytics';
import { SITE_URL } from '@/lib/siteConfig';

// ─── Icons ────────────────────────────────────────────────────────────────────

const IconFlag = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
    <line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);

const IconMapPin = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const IconShare = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
  </svg>
);

const IconCheck = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

// ─── Share text constants ─────────────────────────────────────────────────────

const SHARE_TITLE = "NGelectionpolls \u2014 Nigeria's Citizen Election Monitor";
const SHARE_TEXT =
  'Track real-time election results, report incidents and verify polling unit data at NGelectionpolls.';

function getShareUrl(): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${window.location.pathname}`;
  }
  return SITE_URL;
}

// ─── Component ────────────────────────────────────────────────────────────────

type FeedbackState = 'idle' | 'shared' | 'copied' | 'error';

export default function SocialActionPanel() {
  const [feedback, setFeedback] = useState<FeedbackState>('idle');

  const resetFeedback = useCallback(() => {
    setTimeout(() => setFeedback('idle'), 2500);
  }, []);

  const handleShare = useCallback(async () => {
    const url = getShareUrl();

    // Try native Web Share API first
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url });
        trackShare('native', url);
        setFeedback('shared');
        resetFeedback();
        return;
      } catch (err) {
        // User cancelled (AbortError) — don't fall through to clipboard
        if (err instanceof Error && err.name === 'AbortError') return;
        // Other errors: fall through to clipboard
      }
    }

    // Clipboard fallback
    try {
      await navigator.clipboard.writeText(`${SHARE_TEXT}\n${url}`);
      trackShare('clipboard', url);
      setFeedback('copied');
    } catch {
      setFeedback('error');
    }
    resetFeedback();
  }, [resetFeedback]);

  const feedbackLabel: Record<FeedbackState, string> = {
    idle: 'Share this page',
    shared: 'Shared!',
    copied: 'Link copied!',
    error: 'Copy link',
  };

  return (
    <section
      aria-label="Take action"
      className="border-b border-default"
    >
      <div className="section-wrapper py-6 sm:py-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted mb-4 text-center md:text-left">
          Take action
        </p>

        <div className="flex flex-col sm:flex-row gap-3 items-center justify-center md:justify-start flex-wrap">

          {/* ── Report CTA ── */}
          <Link
            href="/signup?role=eyewitness"
            onClick={trackReportCta}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl
                       bg-[var(--accent)] text-white font-semibold text-sm
                       hover:opacity-90 transition-opacity duration-150
                       focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <IconFlag />
            Report what you see
          </Link>

          {/* ── Polling Unit CTA ── */}
          <Link
            href="/results/inec-2023"
            onClick={trackPollingUnitCta}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl
                       border border-default bg-card text-primary font-semibold text-sm
                       hover:border-[var(--accent)] hover:text-accent transition-all duration-150
                       focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <IconMapPin />
            Check your polling unit
          </Link>

          {/* ── Share button ── */}
          <button
            type="button"
            onClick={handleShare}
            aria-live="polite"
            aria-label={
              feedback === 'idle'
                ? 'Share this page'
                : feedback === 'shared'
                ? 'Page shared successfully'
                : feedback === 'copied'
                ? 'Link copied to clipboard'
                : 'Could not copy — try again'
            }
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl
                        border border-default bg-card font-semibold text-sm
                        hover:border-[var(--accent)] transition-all duration-150
                        focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]
                        ${feedback === 'copied' || feedback === 'shared'
                          ? 'text-accent border-[var(--accent)]'
                          : 'text-primary'
                        }`}
          >
            {feedback === 'copied' || feedback === 'shared' ? <IconCheck /> : <IconShare />}
            <span>{feedbackLabel[feedback]}</span>
          </button>

        </div>
      </div>
    </section>
  );
}
