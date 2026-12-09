import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MessagingView from './MessagingView';

const response = (body: unknown) => ({ ok: true, json: async () => body });

describe('MessagingView live console', () => {
  afterEach(() => vi.restoreAllMocks());

  it('loads live admin data and broadcasts, rather than SuperAdmin mock state', async () => {
    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValueOnce(response({
      metrics: { conversations: 1, users: 2 }, users: [{ id: 'u1', displayName: 'Ada' }],
      conversations: [{ id: 'c1', name: 'Election desk', type: 'group', status: 'active', members: [{ id: 'u1', displayName: 'Ada' }], lastMessage: { body: 'Results received' } }],
      audit: [],
    }) as Response).mockResolvedValueOnce(response({ broadcasts: [] }) as Response);
    render(<MessagingView />);
    expect(await screen.findByText('Election desk')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/messages/admin', { credentials: 'include' });
    expect(fetchMock).toHaveBeenCalledWith('/api/messages/broadcasts', { credentials: 'include' });
    expect(screen.getByText(/Super Admin access notice/i)).toBeInTheDocument();
  });

  it('inspects complete conversation content from the conversation endpoint', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce(response({ conversations: [{ id: 'c1', name: 'Desk', members: [] }], users: [], audit: [] }) as Response)
      .mockResolvedValueOnce(response({ broadcasts: [] }) as Response)
      .mockResolvedValueOnce(response({ conversation: { id: 'c1', name: 'Desk', members: [{ id: 'u1', displayName: 'Ada' }], messages: [{ id: 'm1', sender: { displayName: 'Ada' }, body: 'Full live message' }] } }) as Response);
    render(<MessagingView />);
    fireEvent.click(await screen.findByText('Desk'));
    expect(await screen.findByText('Full live message')).toBeInTheDocument();
    expect(global.fetch).toHaveBeenCalledWith('/api/messages/conversations/c1', { credentials: 'include' });
  });

  it('requires a reason before a destructive moderation action', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce(response({ conversations: [{ id: 'c1', name: 'Desk' }], users: [], audit: [] }) as Response)
      .mockResolvedValueOnce(response({ broadcasts: [] }) as Response)
      .mockResolvedValueOnce(response({ conversation: { id: 'c1', name: 'Desk', members: [], messages: [{ id: 'm1', body: 'Message' }] } }) as Response);
    render(<MessagingView />);
    fireEvent.click(await screen.findByText('Desk'));
    fireEvent.click(await screen.findByText(/Remove message/i));
    fireEvent.click(screen.getByText('Confirm & audit'));
    await waitFor(() => expect(screen.getByText(/Enter a moderation reason/i)).toBeInTheDocument());
  });

  it('lets a Super Admin verify a pending subscriber scope', async () => {
    const fetchMock = vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce(response({ conversations: [], users: [{ id: 'u2', displayName: 'Bola', role: 'subscriber', status: 'approved', state: 'Lagos', scopeVerified: false }], audit: [] }) as Response)
      .mockResolvedValueOnce(response({ broadcasts: [] }) as Response)
      .mockResolvedValueOnce(response({ ok: true }) as Response)
      .mockResolvedValueOnce(response({ conversations: [], users: [], audit: [] }) as Response)
      .mockResolvedValueOnce(response({ broadcasts: [] }) as Response);
    render(<MessagingView />);
    fireEvent.click(await screen.findByRole('button', { name: /Verify scope/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/messages/admin/users/u2/scope', expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ state: 'Lagos', lga: null, ward: null }),
    })));
  });
});