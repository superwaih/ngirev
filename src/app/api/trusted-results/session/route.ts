/**
 * POST /api/trusted-results/session
 *
 * Portal sign-in endpoint.
 * - Eyewitnesses authenticate against approved PostgreSQL reporter accounts.
 * - A fixed demo eyewitness is available only behind an explicit development gate.
 * - Administrator roles require server-verified credentials from /admin-login.
 *
 * Sets a server-signed HttpOnly session cookie and returns the session payload
 * (without the signature, safe to read in JS).
 *
 * DELETE /api/trusted-results/session – clears the cookie.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'node:crypto';
import {
  DEMO_USERS,
  clearSessionCookie,
  getSession,
  isDemoBootstrapEnabled,
  setSessionCookie,
  type TrustedRole,
} from '@/lib/trusted-results/session';
import { getPool } from '@/lib/trusted-results/db';
import {
  normalizeReporterEmail,
  validateReporterPassword,
  verifyReporterPassword,
} from '@/lib/trusted-results/reporter-auth';

function secretMatches(input: string, expected: string): boolean {
  const inputHash = createHash('sha256').update(input).digest();
  const expectedHash = createHash('sha256').update(expected).digest();
  return timingSafeEqual(inputHash, expectedHash);
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: {
    role?: unknown;
    demo?: unknown;
    email?: unknown;
    password?: unknown;
    accessKey?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const role = String(body.role ?? '');
  if (!['eyewitness', 'administrator', 'super-admin'].includes(role)) {
    return NextResponse.json({ error: 'Invalid portal role' }, { status: 400 });
  }

  let identity: Omit<ReturnType<typeof getSession> & object, never> | null = null;

  if (role === 'eyewitness') {
    if (body.demo === true) {
      if (!isDemoBootstrapEnabled()) {
        return NextResponse.json({ error: 'Demo eyewitness sign-in is disabled' }, { status: 401 });
      }
      identity = { ...DEMO_USERS.eyewitness, issuedAt: 0, isDemo: true };
    } else {
      const email = normalizeReporterEmail(body.email);
      const password = body.password;
      if (!email || !validateReporterPassword(password)) {
        return NextResponse.json({ error: 'Invalid eyewitness credentials' }, { status: 401 });
      }
      try {
        const result = await getPool().query(
          `SELECT id, display_name, password_hash
           FROM tr_reporters
           WHERE LOWER(email) = $1 AND status = 'approved'
           LIMIT 1`,
          [email],
        );
        const reporter = result.rows[0];
        if (!reporter || !verifyReporterPassword(password, String(reporter.password_hash))) {
          return NextResponse.json({ error: 'Invalid eyewitness credentials' }, { status: 401 });
        }
        identity = {
          userId: String(reporter.id),
          role: 'eyewitness',
          displayName: String(reporter.display_name),
          issuedAt: 0,
        };
      } catch (error) {
        console.error('[trusted-results/session] reporter sign-in failed:', error);
        return NextResponse.json({ error: 'Eyewitness sign-in is unavailable' }, { status: 503 });
      }
    }
  } else {
    const isSuperAdmin = role === 'super-admin';
    const expectedPassword = isSuperAdmin
      ? process.env.TRUSTED_RESULTS_SUPER_ADMIN_PASSWORD
      : process.env.TRUSTED_RESULTS_ADMIN_PASSWORD;
    const expectedAccessKey = isSuperAdmin
      ? process.env.TRUSTED_RESULTS_SUPER_ADMIN_ACCESS_KEY
      : process.env.TRUSTED_RESULTS_ADMIN_ACCESS_KEY;
    const expectedEmail = (
      isSuperAdmin
        ? process.env.TRUSTED_RESULTS_SUPER_ADMIN_EMAIL
        : process.env.TRUSTED_RESULTS_ADMIN_EMAIL
    )?.trim().toLowerCase();
    if (!expectedPassword || !expectedAccessKey) {
      return NextResponse.json(
        { error: 'Administrator sign-in is not configured' },
        { status: 503 },
      );
    }
    const password = typeof body.password === 'string' ? body.password : '';
    const accessKey = typeof body.accessKey === 'string' ? body.accessKey : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const emailValid = !expectedEmail || secretMatches(email, expectedEmail);
    if (
      !emailValid ||
      !secretMatches(password, expectedPassword) ||
      !secretMatches(accessKey, expectedAccessKey)
    ) {
      return NextResponse.json({ error: 'Invalid administrator credentials' }, { status: 401 });
    }
    identity = { ...DEMO_USERS[role as Exclude<TrustedRole, 'subscriber'>], issuedAt: 0 };
  }

  if (!identity) {
    return NextResponse.json({ error: 'Invalid sign-in request' }, { status: 401 });
  }
  const payload = {
    ...identity,
    issuedAt: Math.floor(Date.now() / 1000),
  };

  const res = NextResponse.json({
    userId: payload.userId,
    role: payload.role,
    displayName: payload.displayName,
    issuedAt: payload.issuedAt,
  });

  setSessionCookie(res, payload);
  return res;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const session = getSession(req);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  }
  return NextResponse.json({
    userId: session.userId,
    role: session.role,
    displayName: session.displayName,
    issuedAt: session.issuedAt,
  });
}

export async function DELETE(_req: NextRequest): Promise<NextResponse> {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
