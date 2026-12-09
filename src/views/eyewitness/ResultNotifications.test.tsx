import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

/* ─── Module under test ───────────────────────────────────────────────────── */
import ResultNotifications from './ResultNotifications';

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
function makeNotif(overrides: Partial<{
  id: string; type: string; from: string; title: string; body: string;
  time: string; unread: boolean;
}> = {}) {
  return {
    id: 'n1',
    type: 'verification',
    from: 'NGelectionpolls',
    title: 'Report verified',
    body: 'Your report RPT-0041 has been verified.',
    time: '1h ago',
    unread: true,
    ...overrides,
  };
}

describe('ResultNotifications', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /* ── Loading ── */
  it('shows loading spinner while fetching', () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    render(<ResultNotifications />);
    expect(screen.getByText(/Loading notifications/i)).toBeInTheDocument();
  });

  /* ── Error ── */
  it('shows error panel when API returns non-ok status', async () => {
    fetchMock.mockResolvedValue(
      new Response('Not found', { status: 404 }),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText(/Could not load notifications/i));
    expect(screen.getByText(/Not found|HTTP 404/i)).toBeInTheDocument();
  });

  it('shows retry button on error and re-fetches on click', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('error', { status: 500 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([makeNotif()]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    render(<ResultNotifications />);
    await waitFor(() => screen.getByText(/Could not load notifications/i));

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => screen.getByText('Report verified'));
  });

  it('shows sign-in required after 401 without bootstrapping a shared session', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 401 }));

    render(<ResultNotifications />);
    await waitFor(() => screen.getByText(/Could not load notifications/i));
    expect(screen.getByText(/approved eyewitness account/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls.some(call => String(call[0]).includes('/session'))).toBe(false);
  });

  /* ── Empty state ── */
  it('shows empty state when API returns empty array', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText(/No notifications yet/i));
  });

  it('accepts { notifications: [...] } envelope format', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ notifications: [makeNotif()] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText('Report verified'));
  });

  /* ── Rendering items ── */
  it('renders notification title, body, from, and time', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([makeNotif()]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText('Report verified'));

    expect(screen.getByText('Your report RPT-0041 has been verified.')).toBeInTheDocument();
    expect(screen.getByText('NGelectionpolls')).toBeInTheDocument();
    expect(screen.getByText('1h ago')).toBeInTheDocument();
  });

  it('shows unread badge count in header', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify([
          makeNotif({ id: 'n1', unread: true }),
          makeNotif({ id: 'n2', unread: true, title: 'Second notif' }),
          makeNotif({ id: 'n3', unread: false, title: 'Third notif' }),
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText('2 new'));
  });

  it('mark all read hides the unread badge and mark-all button', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([makeNotif({ unread: true })]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText('1 new'));

    fireEvent.click(screen.getByRole('button', { name: /Mark all read/i }));

    await waitFor(() => {
      expect(screen.queryByText('1 new')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Mark all read/i })).not.toBeInTheDocument();
    });
  });

  it('does not show mark-all button when there are no unread items', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([makeNotif({ unread: false })]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    render(<ResultNotifications />);
    await waitFor(() => screen.getByText('Report verified'));

    expect(screen.queryByRole('button', { name: /Mark all read/i })).not.toBeInTheDocument();
  });

  it('handles unknown notification type gracefully without crashing', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify([makeNotif({ type: 'unknown_future_type' as string })]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    render(<ResultNotifications />);
    // Should render without throwing
    await waitFor(() => screen.getByText('Report verified'));
  });
});
