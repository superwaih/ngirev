import { NextRequest, NextResponse } from 'next/server';
import {
  requireSession,
  type SessionPayload,
  type TrustedRole,
} from '@/lib/trusted-results/session';
import { pool } from './service';

type LiveAuth =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

export async function requireLiveMessagingSession(
  req: NextRequest,
  ...allowedRoles: TrustedRole[]
): Promise<LiveAuth> {
  const signed = requireSession(req);
  if (!signed.ok) return signed;
  try {
    const identity = await pool().query(
      `SELECT role,display_name,messaging_scope_verified_at FROM tr_users
       WHERE id=$1 AND status='approved'`,
      [signed.session.userId],
    );
    const row = identity.rows[0] as
      | { role: TrustedRole; display_name: string; messaging_scope_verified_at: string | null }
      | undefined;
    if (!row || row.role !== signed.session.role) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Session is no longer authorised' },
          { status: 401 },
        ),
      };
    }
    if (row.role === 'subscriber' && !row.messaging_scope_verified_at) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'Subscriber geography must be verified before using messaging' },
          { status: 403 },
        ),
      };
    }
    if (allowedRoles.length && !allowedRoles.includes(row.role)) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
      };
    }
    return {
      ok: true,
      session: {
        ...signed.session,
        role: row.role,
        displayName: row.display_name,
      },
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Messaging authentication is unavailable' },
        { status: 503 },
      ),
    };
  }
}