import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { RouteTracker } from './GoogleAnalytics';

const searchParams = new URLSearchParams(
  'utm_source=twitter&utm_medium=social&utm_campaign=voter-rights&email=private@example.com',
);

vi.mock('next/navigation', () => ({
  usePathname: () => '/rights',
  useSearchParams: () => searchParams,
}));

describe('RouteTracker', () => {
  beforeEach(() => {
    sessionStorage.clear();
    window.gtag = vi.fn();
  });

  it('retains safe campaign data while waiting, then sends one clean page view when GA becomes ready', () => {
    const { rerender } = render(<RouteTracker gaReady={false} />);

    expect(window.gtag).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem('ng_ep_first_touch_utm') ?? '{}')).toEqual({
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'voter-rights',
    });

    rerender(<RouteTracker gaReady />);

    expect(window.gtag).toHaveBeenCalledTimes(1);
    expect(window.gtag).toHaveBeenCalledWith('event', 'page_view', expect.objectContaining({
      page_path: '/rights',
      page_location: `${window.location.origin}/rights`,
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'voter-rights',
    }));
    const params = vi.mocked(window.gtag).mock.calls[0][2] as Record<string, unknown>;
    expect(JSON.stringify(params)).not.toContain('private@example.com');
    expect(params.page_location).not.toContain('?');
  });
});