import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { withTx, getPool } from '@/lib/trusted-results/db';
import {
  hashReporterPassword,
  normalizeReporterEmail,
  validateReporterEmail,
  validateReporterPassword,
} from '@/lib/trusted-results/reporter-auth';

const REPORTER_STATUSES = ['approved', 'suspended'] as const;

function serializeReporter(row: Record<string, unknown>) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    status: row.status,
    createdAt: row.created_at,
    assignments: Array.isArray(row.assignments) ? row.assignments : [],
  };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;

  try {
    const result = await getPool().query(
      `SELECT r.id, r.email, r.display_name, r.status, r.created_at,
              COALESCE(
                JSON_AGG(
                  JSON_BUILD_OBJECT(
                    'electionId', ra.election_id,
                    'pollingUnitId', ra.polling_unit_id,
                    'pollingUnitCode', pu.pu_code,
                    'active', ra.active
                  )
                  ORDER BY ra.election_id
                ) FILTER (WHERE ra.id IS NOT NULL),
                '[]'::json
              ) AS assignments
       FROM tr_reporters r
       LEFT JOIN tr_reporter_assignments ra ON ra.user_id = r.id
       LEFT JOIN tr_polling_units pu ON pu.id = ra.polling_unit_id
       GROUP BY r.id
       ORDER BY r.created_at DESC`,
    );
    return NextResponse.json({ reporters: result.rows.map(serializeReporter) });
  } catch (error) {
    console.error('[trusted-results/reporters GET]', error);
    return NextResponse.json({ error: 'Failed to fetch reporters' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });

  const email = normalizeReporterEmail(body.email);
  const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
  const password = body.password;
  if (!validateReporterEmail(email) || displayName.length < 2 || displayName.length > 120) {
    return NextResponse.json({ error: 'Valid email and display name are required' }, { status: 400 });
  }
  if (!validateReporterPassword(password)) {
    return NextResponse.json({ error: 'Password must be between 12 and 256 characters' }, { status: 400 });
  }

  try {
    const reporter = await getPool().query(
      `INSERT INTO tr_reporters (email, display_name, password_hash, status)
       VALUES ($1, $2, $3, 'approved')
       RETURNING id, email, display_name, status, created_at`,
      [email, displayName, hashReporterPassword(password)],
    );
    return NextResponse.json(serializeReporter(reporter.rows[0]), { status: 201 });
  } catch (error) {
    const pgCode = (error as { code?: string }).code;
    if (pgCode === '23505') {
      return NextResponse.json({ error: 'A reporter with that email already exists' }, { status: 409 });
    }
    console.error('[trusted-results/reporters POST]', error);
    return NextResponse.json({ error: 'Failed to create reporter' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });

  const reporterId = typeof body.reporterId === 'string' ? body.reporterId : '';
  const status = body.status == null ? null : String(body.status);
  const displayName = body.displayName == null ? null : String(body.displayName).trim();
  const password = body.password;
  const electionId = body.electionId == null ? null : String(body.electionId);
  const pollingUnitId = body.pollingUnitId == null ? null : String(body.pollingUnitId);
  const assignmentActive = body.assignmentActive == null ? true : body.assignmentActive === true;

  if (!reporterId) {
    return NextResponse.json({ error: 'reporterId is required' }, { status: 400 });
  }
  if (status !== null && !REPORTER_STATUSES.includes(status as typeof REPORTER_STATUSES[number])) {
    return NextResponse.json({ error: 'Invalid reporter status' }, { status: 400 });
  }
  if (displayName !== null && (displayName.length < 2 || displayName.length > 120)) {
    return NextResponse.json({ error: 'Invalid display name' }, { status: 400 });
  }
  if (password !== undefined && !validateReporterPassword(password)) {
    return NextResponse.json({ error: 'Password must be between 12 and 256 characters' }, { status: 400 });
  }
  if ((electionId === null) !== (pollingUnitId === null)) {
    return NextResponse.json(
      { error: 'electionId and pollingUnitId must be supplied together' },
      { status: 400 },
    );
  }

  try {
    const updated = await withTx(async client => {
      const reporter = await client.query(
        `SELECT id FROM tr_reporters WHERE id = $1 FOR UPDATE`,
        [reporterId],
      );
      if (!reporter.rowCount) return false;

      if (status !== null || displayName !== null || password !== undefined) {
        await client.query(
          `UPDATE tr_reporters
           SET status = COALESCE($2, status),
               display_name = COALESCE($3, display_name),
               password_hash = COALESCE($4, password_hash),
               updated_at = NOW()
           WHERE id = $1`,
          [
            reporterId,
            status,
            displayName,
            password === undefined ? null : hashReporterPassword(password),
          ],
        );
      }

      if (electionId !== null && pollingUnitId !== null) {
        const pu = await client.query(
          `SELECT id FROM tr_polling_units WHERE id = $1 AND election_id = $2`,
          [pollingUnitId, electionId],
        );
        if (!pu.rowCount) throw new Error('Polling unit does not belong to that election');
        await client.query(
          `INSERT INTO tr_reporter_assignments
             (user_id, election_id, polling_unit_id, active)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, election_id) DO UPDATE
           SET polling_unit_id = EXCLUDED.polling_unit_id,
               active = EXCLUDED.active,
               updated_at = NOW()`,
          [reporterId, electionId, pollingUnitId, assignmentActive],
        );
      }
      return true;
    });
    return updated
      ? NextResponse.json({ ok: true })
      : NextResponse.json({ error: 'Reporter not found' }, { status: 404 });
  } catch (error) {
    console.error('[trusted-results/reporters PATCH]', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update reporter' },
      { status: 409 },
    );
  }
}