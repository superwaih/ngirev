/**
 * session.ts – server-signed HttpOnly session cookie utilities.
 *
 * Uses only Node built-ins (crypto) – no JWT library dependency.
 * Cookie name: tr_session
 * Format: base64url(JSON payload) + "." + HMAC-SHA256 signature (hex)
 *
 * SESSION_SECRET env var must be set (≥ 32 chars recommended).
 */

import { createHmac } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export const COOKIE_NAME = 'tr_session';
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours in seconds

export type TrustedRole = 'eyewitness' | 'subscriber' | 'administrator' | 'super-admin';

export interface SessionPayload {
  /** Opaque user UUID. Eyewitness IDs map to approved tr_reporters rows. */
  userId: string;
  role: TrustedRole;
  displayName: string;
  issuedAt: number; // Unix timestamp (seconds)
  /** Development-only demo sessions are rejected unless the explicit gate is enabled. */
  isDemo?: true;
}

/** Fixed demo role → deterministic user IDs (UUIDs for demo only) */
export const DEMO_USERS: Record<Exclude<TrustedRole, 'subscriber'>, Omit<SessionPayload, 'issuedAt'>> = {
  eyewitness: {
    userId: '00000000-0000-0000-0000-000000000001',
    role: 'eyewitness',
    displayName: 'Demo Eyewitness',
  },
  administrator: {
    userId: '00000000-0000-0000-0000-000000000002',
    role: 'administrator',
    displayName: 'Demo Administrator',
  },
  'super-admin': {
    userId: '00000000-0000-0000-0000-000000000003',
    role: 'super-admin',
    displayName: 'Demo Super-Admin',
  },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES: TrustedRole[] = ['eyewitness', 'subscriber', 'administrator', 'super-admin'];

export function isDemoBootstrapEnabled(): boolean {
  return process.env.NODE_ENV === 'development'
    && process.env.TRUSTED_RESULTS_DEMO_BOOTSTRAP === 'true';
}

function isSessionPayload(value: unknown): value is SessionPayload {
  if (!value || typeof value !== 'object') return false;
  const payload = value as Record<string, unknown>;
  if (
    typeof payload.userId !== 'string'
    || !UUID_RE.test(payload.userId)
    || typeof payload.role !== 'string'
    || !ROLES.includes(payload.role as TrustedRole)
    || typeof payload.displayName !== 'string'
    || payload.displayName.length < 1
    || payload.displayName.length > 120
    || typeof payload.issuedAt !== 'number'
    || !Number.isSafeInteger(payload.issuedAt)
  ) {
    return false;
  }
  if (payload.isDemo !== undefined && payload.isDemo !== true) return false;
  if (payload.isDemo === true && !isDemoBootstrapEnabled()) return false;
  if (
    payload.role === 'eyewitness'
    && payload.userId === DEMO_USERS.eyewitness.userId
    && (payload.isDemo !== true || !isDemoBootstrapEnabled())
  ) {
    return false;
  }
  return true;
}

function getSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 8) {
    throw new Error('SESSION_SECRET env var is required (min 8 chars)');
  }
  return s;
}

function sign(payload: string): string {
  return createHmac('sha256', getSecret()).update(payload).digest('hex');
}

export function encodeSession(payload: SessionPayload): string {
  const json = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = sign(json);
  return `${json}.${sig}`;
}

export function decodeSession(token: string): SessionPayload | null {
  const dot = token.lastIndexOf('.');
  if (dot === -1) return null;
  const json = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(json);
  // Constant-time comparison
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  if (diff !== 0) return null;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(json, 'base64url').toString('utf-8'));
    return isSessionPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Read and verify session from an incoming Next.js request.
 * Returns null if cookie is absent, malformed, or expired.
 */
export function getSession(req: NextRequest): SessionPayload | null {
  const raw = req.cookies.get(COOKIE_NAME)?.value;
  if (!raw) return null;
  const payload = decodeSession(raw);
  if (!payload) return null;
  // 8-hour expiry check
  const age = Math.floor(Date.now() / 1000) - payload.issuedAt;
  if (age < -60 || age > SESSION_MAX_AGE) return null;
  return payload;
}

/**
 * Attach a Set-Cookie header to a NextResponse with the encoded session.
 */
export function setSessionCookie(res: NextResponse, payload: SessionPayload): void {
  const token = encodeSession(payload);
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
    secure: process.env.NODE_ENV === 'production',
  });
}

/**
 * Clear the session cookie.
 */
export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: process.env.NODE_ENV === 'production',
  });
}

/** Convenience: require session or return 401 JSON. */
export function requireSession(
  req: NextRequest,
): { ok: true; session: SessionPayload } | { ok: false; response: NextResponse } {
  const session = getSession(req);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorised' }, { status: 401 }),
    };
  }
  return { ok: true, session };
}

/** Convenience: require one of the allowed roles. */
export function requireRole(
  req: NextRequest,
  ...roles: TrustedRole[]
): { ok: true; session: SessionPayload } | { ok: false; response: NextResponse } {
  const result = requireSession(req);
  if (!result.ok) return result;
  if (!roles.includes(result.session.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }
  return result;
}
