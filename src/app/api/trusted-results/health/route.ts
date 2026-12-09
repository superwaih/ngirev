import { NextResponse } from 'next/server';
import { getPool } from '@/lib/trusted-results/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const REQUIRED_TABLES = [
  'tr_reporters',
  'tr_elections',
  'tr_polling_units',
  'tr_reporter_assignments',
  'tr_submissions',
  'tr_submission_media',
  'tr_review_events',
  'tr_points_ledger',
  'tr_redemptions',
  'tr_notifications',
] as const;

export async function GET(): Promise<NextResponse> {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { ok: false, databaseConfigured: false, schemaReady: false },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  try {
    const result = await getPool().query(
      `SELECT COUNT(*)::int AS table_count
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name = ANY($1::text[])`,
      [REQUIRED_TABLES],
    );
    const schemaReady = result.rows[0]?.table_count === REQUIRED_TABLES.length;
    return NextResponse.json(
      { ok: schemaReady, databaseConfigured: true, schemaReady },
      { status: schemaReady ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, databaseConfigured: true, schemaReady: false },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}