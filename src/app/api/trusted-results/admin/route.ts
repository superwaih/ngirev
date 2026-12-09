/**
 * GET /api/trusted-results/admin
 *
 * Admin dashboard summary.
 * Role required: administrator | super-admin
 *
 * Returns:
 *   - submissions: all submissions with reporter info stripped in public contexts
 *   - redemptions: all redemption requests (admin view includes payment fields)
 *   - stats: aggregate counts
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { getPool } from '@/lib/trusted-results/db';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const section = searchParams.get('section'); // submissions | redemptions | stats | (all)

  try {
    const result: Record<string, unknown> = {};

    if (!section || section === 'submissions') {
      const subRes = await getPool().query(
        `SELECT s.id, s.election_id, s.polling_unit_id, s.reporter_id, s.form_type,
                s.status, s.accredited_voters, s.votes_cast, s.valid_votes,
                s.rejected_votes, s.party_votes, s.latitude, s.longitude, s.accuracy,
                s.captured_at, s.created_at, s.updated_at,
                pu.pu_code, pu.name AS pu_name, pu.ward, pu.lga, pu.state, pu.registered_voters,
                e.name AS election_name, e.type AS election_type,
                COALESCE((
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'id', m.id,
                      'evidence_type', m.evidence_type,
                      'mime_type', m.mime_type,
                      'file_size_bytes', m.file_size_bytes,
                      'captured_at', m.captured_at,
                      'latitude', m.latitude,
                      'longitude', m.longitude,
                      'accuracy', m.accuracy,
                      'created_at', m.created_at
                    ) ORDER BY m.evidence_type
                  )
                  FROM tr_submission_media m WHERE m.submission_id = s.id
                ), '[]'::jsonb) AS media
         FROM tr_submissions s
         JOIN tr_polling_units pu ON pu.id = s.polling_unit_id
         JOIN tr_elections e ON e.id = s.election_id
         ORDER BY s.created_at DESC
         LIMIT 1000`,
      );
      result.submissions = subRes.rows;
    }

    if (!section || section === 'redemptions') {
      const redRes = await getPool().query(
        `SELECT id, user_id, points, naira_value, status, payment_ref, admin_note,
                created_at, updated_at
         FROM tr_redemptions
         ORDER BY created_at DESC
         LIMIT 500`,
      );
      result.redemptions = redRes.rows;
    }

    if (!section || section === 'stats') {
      const statsRes = await getPool().query(
        `SELECT
           (SELECT COUNT(*) FROM tr_submissions) AS total_submissions,
           (SELECT COUNT(*) FROM tr_submissions WHERE status = 'pending') AS pending_submissions,
           (SELECT COUNT(*) FROM tr_submissions WHERE status = 'approved') AS approved_submissions,
           (SELECT COUNT(*) FROM tr_submissions WHERE status = 'rejected') AS rejected_submissions,
           (SELECT COUNT(*) FROM tr_redemptions) AS total_redemptions,
           (SELECT COUNT(*) FROM tr_redemptions WHERE status = 'pending') AS pending_redemptions,
           (SELECT COALESCE(SUM(points), 0) FROM tr_redemptions WHERE status = 'paid') AS total_points_redeemed`,
      );
      result.stats = statsRes.rows[0];
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('[trusted-results/admin GET] error:', err);
    return NextResponse.json({ error: 'Failed to fetch admin data' }, { status: 500 });
  }
}
