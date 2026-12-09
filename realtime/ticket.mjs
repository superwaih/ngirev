import { createHmac, timingSafeEqual } from 'node:crypto';

const ROLES = new Set(['eyewitness', 'subscriber', 'administrator', 'super-admin']);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX = /^[0-9a-f]{64}$/i;

export function signTicketPayload(encodedPayload, secret) {
  return createHmac('sha256', secret).update(encodedPayload).digest('hex');
}

export function verifySocketTicket(ticket, secret, now = Math.floor(Date.now() / 1000)) {
  if (typeof ticket !== 'string' || !secret || secret.length < 8) return null;
  const dot = ticket.lastIndexOf('.');
  if (dot < 1) return null;
  const encoded = ticket.slice(0, dot);
  const signature = ticket.slice(dot + 1);
  if (!HEX.test(signature)) return null;

  const expected = signTicketPayload(encoded, secret);
  const actualBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object'
      || typeof payload.userId !== 'string' || !UUID.test(payload.userId)
      || !ROLES.has(payload.role)
      || typeof payload.displayName !== 'string' || payload.displayName.length < 1 || payload.displayName.length > 120
      || !Number.isSafeInteger(payload.exp) || payload.exp <= now
      || typeof payload.nonce !== 'string' || payload.nonce.length < 16 || payload.nonce.length > 256) return null;
    return Object.freeze({
      userId: payload.userId,
      role: payload.role,
      displayName: payload.displayName,
      exp: payload.exp,
      nonce: payload.nonce,
    });
  } catch {
    return null;
  }
}