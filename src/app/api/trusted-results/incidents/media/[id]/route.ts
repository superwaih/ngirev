import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/trusted-results/db';
import { getSession } from '@/lib/trusted-results/session';

function privateError(body: { error: string }, status: number): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  const session = getSession(req);
  try {
    const result = await getPool().query(
      `SELECT m.mime_type, m.file_size_bytes, m.data,
               i.reporter_id, r.status AS reporter_status
       FROM tr_incident_media m
       JOIN tr_incidents i ON i.id = m.incident_id
       JOIN tr_reporters r ON r.id = i.reporter_id
       WHERE m.id = $1`,
      [id],
    );
    if (!result.rowCount) {
      return privateError({ error: 'Incident evidence not found' }, 404);
    }
    const row = result.rows[0];
    const isAdmin = session?.role === 'administrator' || session?.role === 'super-admin';
    const isOwner = session?.role === 'eyewitness'
      && session.userId === row.reporter_id
      && row.reporter_status === 'approved';
    if (!isAdmin && !isOwner) {
      return privateError({ error: 'Forbidden' }, 403);
    }
    const bytes = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data as Buffer);
    return new NextResponse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), {
      headers: {
        'Content-Type': row.mime_type,
        'Content-Length': String(row.file_size_bytes),
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('[trusted-results/incidents/media GET] error:', error);
    return privateError({ error: 'Failed to serve incident evidence' }, 500);
  }
}