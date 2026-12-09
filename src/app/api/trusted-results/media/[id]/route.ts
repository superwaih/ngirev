/**
 * GET /api/trusted-results/media/[id]
 *
 * Serves submission media (photo) by media row ID.
 *
 * Access control:
 *   - The parent submission must be approved.
 *   - For unauthenticated requests: parent must be approved.
 *   - Authenticated reporters can view their own pending submissions' media.
 *   - Admins can view any media.
 *
 * Returns the raw image bytes with correct Content-Type header.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/trusted-results/session';
import { getPool } from '@/lib/trusted-results/db';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id: mediaId } = await params;
  const session = getSession(req);

  try {
    const mediaRes = await getPool().query(
      `SELECT m.id, m.submission_id, m.mime_type, m.file_size_bytes, m.data,
               s.status AS submission_status, s.form_type, s.reporter_id,
               reporter.status AS reporter_status
       FROM tr_submission_media m
       JOIN tr_submissions s ON s.id = m.submission_id
        JOIN tr_reporters reporter ON reporter.id = s.reporter_id
       WHERE m.id = $1`,
      [mediaId],
    );

    if (mediaRes.rowCount === 0) {
      return NextResponse.json({ error: 'Media not found' }, { status: 404 });
    }

    const row = mediaRes.rows[0];

    // Only approved EC8A is public; BVAS remains private supporting evidence.
    const isPublicApproved =
      row.submission_status === 'approved' && row.form_type === 'EC8A';
    const isAdmin =
      session?.role === 'administrator' || session?.role === 'super-admin';
    const isOwner =
      session?.role === 'eyewitness'
      && session.userId === row.reporter_id
      && row.reporter_status === 'approved';

    if (!isPublicApproved && !isAdmin && !isOwner) {
      return NextResponse.json(
        { error: 'Media is only available for approved submissions' },
        { status: 403 },
      );
    }

    const bytes = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data as Buffer);
    return new NextResponse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), {
      status: 200,
      headers: {
        'Content-Type': row.mime_type,
        'Content-Length': String(row.file_size_bytes),
        'Cache-Control': isPublicApproved ? 'public, max-age=86400, immutable' : 'no-store',
        'Content-Disposition': 'inline',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('[trusted-results/media GET] error:', err);
    return NextResponse.json({ error: 'Failed to serve media' }, { status: 500 });
  }
}
