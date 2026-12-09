import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import SocialActionPanel from './SocialActionPanel';

// Mock next/link so it renders as a plain anchor in tests
vi.mock('next/link', () => ({
  default: ({ href, children, onClick, ...rest }: {
    href: string;
    children: React.ReactNode;
    onClick?: () => void;
    [key: string]: unknown;
  }) => (
    <a href={href} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
}));

// Mock socialAnalytics to observe calls without real gtag
vi.mock('@/lib/socialAnalytics', () => ({
  trackReportCta: vi.fn(),
  trackPollingUnitCta: vi.fn(),
  trackShare: vi.fn(),
}));

import * as analytics from '@/lib/socialAnalytics';

describe('SocialActionPanel', () => {
  afterEach(() => {
    vi.clearAllMocks();
    // restore navigator overrides
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      writable: true,
      configurable: true,
    });
  });

  it('renders the report CTA linking to /signup?role=eyewitness', () => {
    render(<SocialActionPanel />);
    const link = screen.getByRole('link', { name: /report what you see/i });
    expect(link).toBeInTheDocument();
    expect(link.getAttribute('href')).toBe('/signup?role=eyewitness');
  });

  it('renders the polling unit CTA linking to /results/inec-2023', () => {
    render(<SocialActionPanel />);
    const link = screen.getByRole('link', { name: /check your polling unit/i });
    expect(link).toBeInTheDocument();
    expect(link.getAttribute('href')).toBe('/results/inec-2023');
  });

  it('renders the share button', () => {
    render(<SocialActionPanel />);
    expect(screen.getByRole('button', { name: /share this page/i })).toBeInTheDocument();
  });

  it('calls trackReportCta when the report CTA is clicked', () => {
    render(<SocialActionPanel />);
    const link = screen.getByRole('link', { name: /report what you see/i });
    fireEvent.click(link);
    expect(analytics.trackReportCta).toHaveBeenCalledTimes(1);
  });

  it('calls trackPollingUnitCta when the polling unit CTA is clicked', () => {
    render(<SocialActionPanel />);
    const link = screen.getByRole('link', { name: /check your polling unit/i });
    fireEvent.click(link);
    expect(analytics.trackPollingUnitCta).toHaveBeenCalledTimes(1);
  });

  it('uses clipboard fallback when native share is unavailable and shows feedback', async () => {
    // No navigator.share
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
      configurable: true,
    });
    // Mock clipboard
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      writable: true,
      configurable: true,
    });

    render(<SocialActionPanel />);
    const btn = screen.getByRole('button', { name: /share this page/i });

    await act(async () => {
      fireEvent.click(btn);
    });

    await waitFor(() => {
      expect(analytics.trackShare).toHaveBeenCalledWith('clipboard', expect.any(String));
    });
    expect(screen.getByRole('button', { name: /link copied/i })).toBeInTheDocument();
  });

  it('calls trackShare with "native" when Web Share API is available', async () => {
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockResolvedValue(undefined),
      writable: true,
      configurable: true,
    });

    render(<SocialActionPanel />);
    const btn = screen.getByRole('button', { name: /share this page/i });

    await act(async () => {
      fireEvent.click(btn);
    });

    await waitFor(() => {
      expect(analytics.trackShare).toHaveBeenCalledWith('native', expect.any(String));
    });
  });

  it('does not crash when both native share and clipboard are unavailable', async () => {
    Object.defineProperty(navigator, 'share', { value: undefined, writable: true, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      writable: true,
      configurable: true,
    });

    render(<SocialActionPanel />);
    const btn = screen.getByRole('button', { name: /share this page/i });

    await act(async () => {
      fireEvent.click(btn);
    });

    // Should not throw — panel remains in the DOM
    expect(screen.getByRole('button')).toBeInTheDocument();
  });
});
