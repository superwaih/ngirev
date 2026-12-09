import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ReportsView from './ReportsView';

const incident = {
  id: 'incident-1',
  category: 'equipment_failure',
  severity: 'high',
  title: 'BVAS failed at unit',
  description: 'The device has not worked since polls opened.',
  status: 'pending',
  election: { id: 'e-1', name: 'Governorship Election', type: 'Governorship' },
  pollingUnit: { id: 'pu-1', code: '01-01-01-001', name: 'Town Hall', ward: 'Central', lga: 'Ado', state: 'Ekiti' },
  reporter: { id: 'private-id', displayName: 'Field Observer' },
  capturedAt: '2026-01-01T10:00:00.000Z',
  latitude: 7.621,
  longitude: 5.221,
  accuracy: 8,
  evidence: [{ id: 'media-1', url: '/api/trusted-results/incidents/media/media-1', capturedAt: '2026-01-01T10:00:00.000Z', latitude: 7.621, longitude: 5.221, accuracy: 8 }],
  reviewReason: null,
  reviewHistory: [],
  reviewedAt: null,
  createdAt: '2026-01-01T10:01:00.000Z',
  updatedAt: '2026-01-01T10:01:00.000Z',
};

function response(body: unknown, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);
}

describe('ReportsView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.stubGlobal('fetch', vi.fn(() => response({ incidents: [incident] })));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('loads incidents with credentials and polls the API', async () => {
    render(<ReportsView />);
    await screen.findAllByText('BVAS failed at unit');
    expect(fetch).toHaveBeenCalledWith('/api/trusted-results/incidents', { credentials: 'include' });
    await act(async () => vi.advanceTimersByTimeAsync(12_000));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('shows evidence and approves, then refreshes', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockImplementationOnce(() => response({ incidents: [incident] }))
      .mockImplementationOnce(() => response({ id: incident.id, status: 'approved' }))
      .mockImplementationOnce(() => response({ incidents: [{ ...incident, status: 'approved' }] }));
    render(<ReportsView />);
    fireEvent.click((await screen.findAllByText('BVAS failed at unit'))[0]);
    expect(await screen.findByRole('img', { name: 'Evidence for BVAS failed at unit' })).toHaveAttribute('src', incident.evidence[0].url);
    fireEvent.click(screen.getByRole('button', { name: /^Approve$/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      '/api/trusted-results/incidents/incident-1/review',
      expect.objectContaining({ method: 'PATCH', credentials: 'include', body: JSON.stringify({ status: 'approved' }) }),
    ));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
  });

  it('requires a rejection reason before sending', async () => {
    render(<ReportsView />);
    fireEvent.click((await screen.findAllByText('BVAS failed at unit'))[0]);
    fireEvent.click(screen.getByRole('button', { name: /^Reject$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('at least 3 characters');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('shows administrator review history, including its reason and fallback actor', async () => {
    vi.mocked(fetch).mockImplementationOnce(() => response({
      incidents: [{
        ...incident,
        reviewHistory: [
          { id: 'event-2', actorId: null, actorName: null, fromStatus: 'rejected', toStatus: 'pending', reason: null, createdAt: '2026-01-02T11:00:00.000Z' },
          { id: 'event-1', actorId: 'admin-1', actorName: 'Review Admin', fromStatus: 'pending', toStatus: 'rejected', reason: 'Image does not establish the incident.', createdAt: '2026-01-01T11:00:00.000Z' },
        ],
      }],
    }));
    render(<ReportsView />);
    fireEvent.click((await screen.findAllByText('BVAS failed at unit'))[0]);
    expect(await screen.findByText('Review history')).toBeInTheDocument();
    expect(screen.getByText('Pending → Rejected')).toBeInTheDocument();
    expect(screen.getByText(/Review Admin/)).toBeInTheDocument();
    expect(screen.getByText('Image does not establish the incident.')).toBeInTheDocument();
    expect(screen.getByText(/Administrator/)).toBeInTheDocument();
  });

  it('shows empty and request error states with retry', async () => {
    vi.mocked(fetch).mockImplementationOnce(() => response({ incidents: [] }));
    const { unmount } = render(<ReportsView />);
    expect(await screen.findByText('No incident reports')).toBeInTheDocument();
    unmount();
    vi.mocked(fetch).mockImplementationOnce(() => response({ error: 'Database unavailable' }, false));
    render(<ReportsView />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});