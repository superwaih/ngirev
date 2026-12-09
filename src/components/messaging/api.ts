import type { BootstrapPayload, MessagingConversation, MessagingMessage, MessagingUser } from './types';

export class MessagingApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const json = async (response: Response) => {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new MessagingApiError(
      body?.error || body?.message || `Messaging request failed (${response.status})`,
      response.status,
    );
  }
  return body;
};
const request = (path: string, init?: RequestInit) =>
  fetch(path, { ...init, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } }).then(json);

export async function getBootstrap(): Promise<BootstrapPayload> {
  const raw = await request('/api/messages/bootstrap');
  const data = raw?.data || raw;
  return {
    conversations: data.conversations || [],
    currentUser: data.currentUser || data.user,
    eligibleUsers: data.eligibleUsers || data.users || [],
    realtimeUrl: data.realtimeUrl,
    socketUrl: data.socketUrl,
    broadcasts: data.broadcasts || [],
  };
}
export const bridgeAccountSession = () =>
  request('/api/platform-auth/session-bridge', { method: 'POST' });
export const getConversation = (id: string | number) => request(`/api/messages/conversations/${id}`);
export const createConversation = (payload: { memberIds: (string | number)[]; title?: string; kind?: 'direct' | 'group' }) =>
  request('/api/messages/conversations', { method: 'POST', body: JSON.stringify(payload) });
export const sendMessage = (id: string | number, payload: { body: string; clientId: string; replyToId?: string | number; replyTo?: string | number; attachment?: unknown }) =>
  request(`/api/messages/conversations/${id}/messages`, { method: 'POST', body: JSON.stringify(payload) });
export const uploadAttachment = async (id: string | number, file: File, messageId: string | number) => {
  const form = new FormData();
  form.append('file', file);
  form.append('messageId', String(messageId));
  const response = await fetch(`/api/messages/conversations/${id}/attachments`, {
    method: 'POST', credentials: 'include', body: form,
  });
  return json(response);
};
export const conversationAction = (id: string | number, action: string, payload: unknown = {}) =>
  request(`/api/messages/conversations/${id}`, { method: 'PATCH', body: JSON.stringify({ action, ...(payload as object) }) });
export const postRead = (id: string | number, messageId?: string | number) =>
  request(`/api/messages/conversations/${id}/read`, { method: 'POST', body: JSON.stringify(messageId ? { messageId } : {}) });
export const postReaction = (id: string | number, messageId: string | number, reaction: string) =>
  request(`/api/messages/conversations/${id}/reactions`, { method: 'POST', body: JSON.stringify({ messageId, reaction }) });
export const socketTicket = () => request('/api/messages/socket-ticket', { method: 'POST' });
export const readBroadcast = (id: string) =>
  request(`/api/messages/broadcasts/${id}/read`, { method: 'POST' });
export const agoraToken = (
  conversationId: string | number,
  role: 'voice' | 'video',
  callId?: string,
) => request('/api/messages/agora-token', {
  method: 'POST',
  body: JSON.stringify({ conversationId, role, callId }),
});

export function normalizeMessages(raw: any): MessagingMessage[] {
  const data = raw?.data || raw;
  return data?.messages || (Array.isArray(data) ? data : []);
}
export function normalizeConversation(raw: any): MessagingConversation {
  const data = raw?.data || raw;
  return data.conversation || data;
}