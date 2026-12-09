import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MessagingPage from './MessagingPage';

const socketHandlers = vi.hoisted(() => new Map<string, (payload?: any) => void>());
const fakeSocket = vi.hoisted(() => ({
  auth: {},
  on: vi.fn((event: string, handler: (payload?: any) => void) => {
    socketHandlers.set(event, handler);
  }),
  emit: vi.fn(),
  connect: vi.fn(() => socketHandlers.get('connect')?.()),
  disconnect: vi.fn(),
}));
vi.mock('socket.io-client', () => ({ io: () => fakeSocket }));

describe('MessagingPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    socketHandlers.clear();
    fakeSocket.on.mockClear();
    fakeSocket.emit.mockClear();
    fakeSocket.connect.mockClear();
    fakeSocket.disconnect.mockClear();
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.endsWith('/bootstrap')) return Promise.resolve(new Response(JSON.stringify({
        conversations: [{ id: 7, title: 'Lagos State Desk', kind: 'direct', members: [{ id: 2, name: 'Desk' }], unreadCount: 2 }],
        currentUser: { id: 1, name: 'Reporter' }, eligibleUsers: [],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      return Promise.resolve(new Response(JSON.stringify({ messages: [] }), { status: 200 }));
    }));
  });
  it('loads server conversations without local mock data', async () => {
    render(<MessagingPage portal="eyewitness" />);
    expect(screen.getByText(/Loading secure conversations/)).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('Lagos State Desk').length).toBeGreaterThan(0));
    expect(screen.getByText('This is a secure channel.')).toBeTruthy();
  });
  it('surfaces an API failure with a retry action', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ message: 'Service unavailable' }), { status: 503 }))));
    render(<MessagingPage portal="subscriber" />);
    await waitFor(() => expect(screen.getByText('Messages are unavailable')).toBeTruthy());
    expect(screen.getByText('Try again')).toBeTruthy();
  });

  it('bridges an existing account session and retries messaging bootstrap', async () => {
    let bootstrapRequests = 0;
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/bootstrap')) {
        bootstrapRequests += 1;
        if (bootstrapRequests === 1) {
          return Promise.resolve(new Response(JSON.stringify({ error: 'Unauthorised' }), { status: 401 }));
        }
        return Promise.resolve(new Response(JSON.stringify({
          conversations: [{ id: 7, title: 'Lagos State Desk', kind: 'direct', members: [], unreadCount: 0 }],
          currentUser: { id: 1, name: 'Subscriber' },
          eligibleUsers: [],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      if (url.endsWith('/session-bridge')) {
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }
      return Promise.resolve(new Response(JSON.stringify({ messages: [] }), { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<MessagingPage portal="subscriber" />);
    expect((await screen.findAllByText('Lagos State Desk')).length).toBeGreaterThan(0);
    expect(bootstrapRequests).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/platform-auth/session-bridge',
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });

  it('updates a sent message to read from the realtime receipt DTO', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => {
      if (url.endsWith('/bootstrap')) return Promise.resolve(new Response(JSON.stringify({
        conversations: [{ id: 'c1', title: 'Lagos State Desk', kind: 'direct', members: [{ id: 'u2', name: 'Desk' }], unreadCount: 0 }],
        currentUser: { id: 'u1', name: 'Reporter' },
        eligibleUsers: [],
        realtimeUrl: 'https://messages.example.test',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      if (url.endsWith('/socket-ticket')) return Promise.resolve(new Response(JSON.stringify({ ticket: 'ticket' }), { status: 200 }));
      return Promise.resolve(new Response(JSON.stringify({
        messages: [{ id: 'm1', conversationId: 'c1', senderId: 'u1', body: 'Result received', createdAt: '2026-08-28T12:00:00.000Z', status: 'sent' }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }));
    render(<MessagingPage portal="eyewitness" />);
    expect(await screen.findByLabelText('Message sent')).toBeInTheDocument();
    await waitFor(() => expect(socketHandlers.has('receipt:update')).toBe(true));
    act(() => socketHandlers.get('receipt:update')?.({
      messageId: 'm1',
      userId: 'u2',
      readAt: '2026-08-28T12:01:00.000Z',
      conversationId: 'c1',
    }));
    expect(await screen.findByLabelText('Message read')).toBeInTheDocument();
  });

  it('sends the API remove_member action from the group drawer', async () => {
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url.endsWith('/bootstrap')) return Promise.resolve(new Response(JSON.stringify({
        conversations: [{ id: 'c1', title: 'Observers', kind: 'group', members: [{ id: 'u2', name: 'Desk' }], unreadCount: 0 }],
        currentUser: { id: 'u1', name: 'Reporter' },
        eligibleUsers: [],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      if (init?.method === 'PATCH') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      return Promise.resolve(new Response(JSON.stringify({ messages: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<MessagingPage portal="eyewitness" />);
    fireEvent.click(await screen.findByLabelText('Open conversation information'));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      '/api/messages/conversations/c1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ action: 'remove_member', userId: 'u2' }),
      }),
    ));
  });
});