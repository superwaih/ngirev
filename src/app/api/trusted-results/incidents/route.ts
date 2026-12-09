import { NextRequest, NextResponse } from 'next/server';
import { getPool, withTx } from '@/lib/trusted-results/db';
import { stampIncidentEvidence, validateEvidenceImage } from '@/lib/trusted-results/evidence';
import { requireRole, requireSession } from '@/lib/trusted-results/session';

const MAX_PHOTO_BYTES = 2.5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png'];
const CATEGORIES = new Set([
  'violence', 'intimidation', 'vote_buying', 'ballot_snatching',
  'equipment_failure', 'materials_issue', 'official_delay', 'other',
]);
const SEVERITIES = new Set(['low', 'medium', 'high']);

function requiredText(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function captureMetadata(form: FormData, receivedAt: Date) {
  const capturedAt = requiredText(form, 'capturedAt');
  const capturedDate = capturedAt ? new Date(capturedAt) : null;
  const locationCapturedAt = requiredText(form, 'locationCapturedAt');
  const locationCapturedDate = locationCapturedAt ? new Date(locationCapturedAt) : null;
  const latitude = Number(requiredText(form, 'latitude'));
  const longitude = Number(requiredText(form, 'longitude'));
  const accuracy = Number(requiredText(form, 'accuracy'));
  if (
    !capturedDate || Number.isNaN(capturedDate.getTime())
    || !locationCapturedDate || Number.isNaN(locationCapturedDate.getTime())
    || capturedDate.getTime() > receivedAt.getTime() + 5 * 60_000
    || capturedDate.getTime() < receivedAt.getTime() - 10 * 60_000
    || locationCapturedDate.getTime() > receivedAt.getTime() + 5 * 60_000
    || locationCapturedDate.getTime() < receivedAt.getTime() - 10 * 60_000
    || Math.abs(locationCapturedDate.getTime() - capturedDate.getTime()) > 15_000
    || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180
    || !Number.isFinite(accuracy) || accuracy < 0
    || requiredText(form, 'latitude') === '' || requiredText(form, 'longitude') === ''
    || requiredText(form, 'accuracy') === ''
  ) return null;
  return { capturedDate, locationCapturedDate, latitude, longitude, accuracy };
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'eyewitness');
  if (!auth.ok) return auth.response;
  const receivedAt = new Date();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });
  }

  const electionId = requiredText(form, 'electionId');
  const pollingUnitId = requiredText(form, 'pollingUnitId');
  const category = requiredText(form, 'category').toLowerCase();
  const severity = requiredText(form, 'severity').toLowerCase();
  const title = requiredText(form, 'title');
  const description = requiredText(form, 'description');
  const metadata = captureMetadata(form, receivedAt);
  if (!electionId || electionId.length > 100) {
    return NextResponse.json({ error: 'A valid electionId is required' }, { status: 400 });
  }
  if (!pollingUnitId) {
    return NextResponse.json({ error: 'pollingUnitId is required' }, { status: 400 });
  }
  if (!CATEGORIES.has(category)) {
    return NextResponse.json({ error: 'Unsupported incident category' }, { status: 400 });
  }
  if (!SEVERITIES.has(severity)) {
    return NextResponse.json({ error: 'severity must be low, medium or high' }, { status: 400 });
  }
  if (title.length < 5 || title.length > 120) {
    return NextResponse.json({ error: 'title must be between 5 and 120 characters' }, { status: 400 });
  }
  if (description.length < 10 || description.length > 2000) {
    return NextResponse.json({ error: 'description must be between 10 and 2000 characters' }, { status: 400 });
  }
  if (!metadata) {
    return NextResponse.json(
      { error: 'Valid capture coordinates, accuracy and timestamp are required' },
      { status: 400 },
    );
  }

  const photo = form.get('photo');
  if (!(photo instanceof File)) {
    return NextResponse.json({ error: 'photo is required' }, { status: 400 });
  }
  if (!ALLOWED_MIME.includes(photo.type)) {
    return NextResponse.json({ error: 'photo must be image/jpeg or image/png' }, { status: 400 });
  }
  if (photo.size === 0 || photo.size > MAX_PHOTO_BYTES) {
    return NextResponse.json(
      { error: 'photo must be non-empty and not exceed 2.5 MB' },
      { status: 400 },
    );
  }
  let bytes: Buffer;
  try {
    bytes = Buffer.from(await photo.arrayBuffer());
  } catch {
    return NextResponse.json({ error: 'photo could not be read' }, { status: 400 });
  }
  const mime = await validateEvidenceImage(bytes, photo.type);
  if (!mime) {
    return NextResponse.json(
      { error: 'photo must decode as a valid JPEG or PNG image' },
      { status: 400 },
    );
  }
  let stamped: Awaited<ReturnType<typeof stampIncidentEvidence>>;
  try {
    stamped = await stampIncidentEvidence(bytes, {
      capturedAt: metadata.capturedDate,
      locationCapturedAt: metadata.locationCapturedDate,
      latitude: metadata.latitude,
      longitude: metadata.longitude,
      accuracy: metadata.accuracy,
      receivedAt,
    });
  } catch {
    return NextResponse.json({ error: 'photo could not be processed for secure storage' }, { status: 400 });
  }

  try {
    const result = await withTx(async client => {
      const scope = await client.query(
        `SELECT e.status
         FROM tr_reporter_assignments ra
         JOIN tr_reporters r ON r.id = ra.user_id AND r.status = 'approved'
         JOIN tr_elections e ON e.id = ra.election_id
         JOIN tr_polling_units pu
           ON pu.id = ra.polling_unit_id AND pu.election_id = ra.election_id
         WHERE ra.user_id = $1 AND ra.election_id = $2
           AND ra.polling_unit_id = $3 AND ra.active = TRUE
         FOR SHARE OF ra, r, e, pu`,
        [auth.session.userId, electionId, pollingUnitId],
      );
      if (!scope.rowCount) return { kind: 'forbidden' as const };
      if (scope.rows[0].status !== 'active') return { kind: 'inactive' as const };

      const inserted = await client.query(
        `INSERT INTO tr_incidents
           (reporter_id, election_id, polling_unit_id, category, severity, title,
             description, captured_at, location_captured_at, latitude, longitude, accuracy)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING id, status, created_at`,
        [
          auth.session.userId, electionId, pollingUnitId, category, severity, title,
           description, metadata.capturedDate, metadata.locationCapturedDate,
           metadata.latitude, metadata.longitude, metadata.accuracy,
        ],
      );
      const incident = inserted.rows[0];
      await client.query(
        `INSERT INTO tr_incident_media
            (incident_id, mime_type, file_size_bytes, data, captured_at, location_captured_at,
             latitude, longitude, accuracy)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          incident.id, stamped.mime, stamped.bytes.byteLength, stamped.bytes, metadata.capturedDate,
          metadata.locationCapturedDate, metadata.latitude, metadata.longitude, metadata.accuracy,
        ],
      );
      return { kind: 'created' as const, incident };
    });
    if (result.kind === 'forbidden') {
      return NextResponse.json(
        { error: 'You are not assigned to this polling unit for this election' },
        { status: 403 },
      );
    }
    if (result.kind === 'inactive') {
      return NextResponse.json(
        { error: 'Incident reports are only accepted for active elections' },
        { status: 409 },
      );
    }
    return NextResponse.json({
      id: result.incident.id,
      status: result.incident.status,
      createdAt: result.incident.created_at,
    }, { status: 201 });
  } catch (error) {
    console.error('[trusted-results/incidents POST] error:', error);
    return NextResponse.json({ error: 'Failed to save incident report' }, { status: 500 });
  }
}

function numberOrNull(value: unknown): number | null {
  if (value == null) return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function normalize(row: Record<string, unknown>, includeReviewHistory: boolean) {
  const evidence = Array.isArray(row.evidence) ? row.evidence : [];
  return {
    id: row.id,
    category: row.category,
    severity: row.severity,
    title: row.title,
    description: row.description,
    status: row.status,
    election: { id: row.election_id, name: row.election_name, type: row.election_type },
    pollingUnit: {
      id: row.polling_unit_id, code: row.pu_code, name: row.pu_name,
      ward: row.ward, lga: row.lga, state: row.state,
    },
    reporter: { id: row.reporter_id, displayName: row.reporter_name },
    capturedAt: row.captured_at,
    locationCapturedAt: row.location_captured_at,
    latitude: numberOrNull(row.latitude),
    longitude: numberOrNull(row.longitude),
    accuracy: numberOrNull(row.accuracy),
    evidence: evidence.map((item: Record<string, unknown>) => ({
      id: item.id,
      url: `/api/trusted-results/incidents/media/${item.id}`,
      capturedAt: item.capturedAt,
       locationCapturedAt: item.locationCapturedAt,
      latitude: numberOrNull(item.latitude),
      longitude: numberOrNull(item.longitude),
      accuracy: numberOrNull(item.accuracy),
    })),
    reviewReason: row.rejection_reason,
    reviewedAt: row.reviewed_at,
    ...(includeReviewHistory ? {
      reviewHistory: (Array.isArray(row.review_history) ? row.review_history : []).map(
        (item: Record<string, unknown>) => ({
          id: item.id,
          actorId: item.actorId,
          actorName: item.actorName,
          fromStatus: item.fromStatus,
          toStatus: item.toStatus,
          reason: item.reason,
          createdAt: item.createdAt,
        }),
      ),
    } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireSession(req);
  if (!auth.ok) return auth.response;
  const isAdmin = auth.session.role === 'administrator' || auth.session.role === 'super-admin';
  try {
    const result = await getPool().query(
      `SELECT i.*, e.name AS election_name, e.type AS election_type,
              pu.pu_code, pu.name AS pu_name, pu.ward, pu.lga, pu.state,
              r.display_name AS reporter_name,
              COALESCE((
                SELECT json_agg(json_build_object(
                  'id', m.id, 'capturedAt', m.captured_at,
                  'locationCapturedAt', m.location_captured_at, 'latitude', m.latitude,
                  'longitude', m.longitude, 'accuracy', m.accuracy
                ) ORDER BY m.created_at)
                FROM tr_incident_media m WHERE m.incident_id = i.id
              ), '[]'::json) AS evidence
               ${isAdmin ? `, COALESCE((
                 SELECT json_agg(json_build_object(
                   'id', re.id, 'actorId', re.actor_id, 'actorName', re.actor_name,
                   'fromStatus', re.from_status, 'toStatus', re.to_status,
                   'reason', re.reason, 'createdAt', re.created_at
                 ) ORDER BY re.created_at ASC, re.id ASC)
                 FROM tr_incident_review_events re WHERE re.incident_id = i.id
               ), '[]'::json) AS review_history` : ''}
       FROM tr_incidents i
       JOIN tr_elections e ON e.id = i.election_id
       JOIN tr_polling_units pu ON pu.id = i.polling_unit_id
       JOIN tr_reporters r ON r.id = i.reporter_id
       ${isAdmin ? '' : 'WHERE i.reporter_id = $1'}
       ORDER BY i.created_at DESC
       LIMIT 500`,
      isAdmin ? [] : [auth.session.userId],
    );
    return NextResponse.json({ incidents: result.rows.map(row => normalize(row, isAdmin)) });
  } catch (error) {
    console.error('[trusted-results/incidents GET] error:', error);
    return NextResponse.json({ error: 'Failed to fetch incident reports' }, { status: 500 });
  }
}