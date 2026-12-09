export const ROOM_PREFIX = 'conversation:';
export const ADMIN_ROOM_PREFIX = 'admin-monitor:';
export const MESSAGE_BODY_MAX = 4_000;

export function conversationRoom(conversationId) {
  return `${ROOM_PREFIX}${conversationId}`;
}

export function adminRoom(conversationId) {
  return `${ADMIN_ROOM_PREFIX}${conversationId}`;
}

export function isUuid(value) {
  return typeof value === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function validMessageBody(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MESSAGE_BODY_MAX;
}

// tr_messages.client_id is a TEXT idempotency key, not a UUID column.
export function validClientId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 200;
}

export function socketError(code, message) {
  return { ok: false, error: { code, message } };
}