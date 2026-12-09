import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import OsunLgaProjections from './OsunLgaProjections';
import { COLLATION_THRESHOLD, OSUN_LGAS } from '@/data/osunRace';

function apiResponse(collation: number, leadingParty: string | null = 'APC') {
  return {
    ok: true,
    json: async () => ({
      projections: [{
        lga: OSUN_LGAS[0],
        collation,
        reportedPus: 1,
        expectedPus: 1,
        leadingParty,
        leadingVotes: 100,
        totalVotes: 150,
      }],
    }),
  } as Response;
}

describe('OsunLgaProjections', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('requestAnimationFrame', vi.fn().mockReturnValue(101));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  it('renders the pending state without exposing a winner below 85%', async () => {
    vi.mocked(fetch).mockResolvedValue(apiResponse(COLLATION_THRESHOLD - 0.1));

    render(<OsunLgaProjections />);

    expect(await screen.findAllByText(`${COLLATION_THRESHOLD - 0.1}%`)).not.toHaveLength(0);
    expect(screen.getAllByText('Collation in progress')).not.toHaveLength(0);
    expect(screen.queryByText('Bola Oyebamiji')).not.toBeInTheDocument();
  });

  it('renders the projected winner once collation reaches 85%', async () => {
    vi.mocked(fetch).mockResolvedValue(apiResponse(COLLATION_THRESHOLD));

    render(<OsunLgaProjections />);

    expect(await screen.findAllByText('Bola Oyebamiji')).not.toHaveLength(0);
    expect(screen.getAllByText(`${COLLATION_THRESHOLD}%`)).not.toHaveLength(0);
  });

  it('pauses auto-advance on hover, focus, and the pause toggle', async () => {
    vi.mocked(fetch).mockResolvedValue(apiResponse(0, null));
    const requestFrame = vi.mocked(requestAnimationFrame);
    const cancelFrame = vi.mocked(cancelAnimationFrame);

    render(<OsunLgaProjections />);
    const track = screen.getByRole('region', { name: 'Declared winners by LGA' });
    const pause = screen.getByRole('button', { name: 'Pause auto-scroll' });

    expect(requestFrame).toHaveBeenCalledTimes(1);

    fireEvent.mouseEnter(track);
    expect(cancelFrame).toHaveBeenCalledWith(101);
    expect(requestFrame).toHaveBeenCalledTimes(1);

    fireEvent.mouseLeave(track);
    expect(requestFrame).toHaveBeenCalledTimes(2);

    fireEvent.focus(track);
    expect(cancelFrame).toHaveBeenCalledTimes(2);
    expect(requestFrame).toHaveBeenCalledTimes(2);

    fireEvent.blur(track);
    expect(requestFrame).toHaveBeenCalledTimes(3);

    fireEvent.click(pause);
    expect(cancelFrame).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('button', { name: 'Resume auto-scroll' })).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
  });

  it('cleans up auto-advance and polling timers on unmount', () => {
    vi.mocked(fetch).mockResolvedValue(apiResponse(0, null));
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    const { unmount } = render(<OsunLgaProjections />);

    unmount();

    expect(cancelAnimationFrame).toHaveBeenCalledWith(101);
    expect(clearIntervalSpy).toHaveBeenCalledTimes(2);
  });
});