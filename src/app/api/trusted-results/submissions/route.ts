/**
 * POST /api/trusted-results/submissions
 *   Multipart form submission of one report with mandatory EC8A evidence and optional BVAS evidence.
 *   Fields: electionId, pollingUnitId, capturedAt, latitude, longitude, accuracy,
 *           accreditedVoters, votesCast, validVotes, rejectedVotes, partyVotes (JSON string),
 *           ec8aPhoto, and optional bvasPhoto with bvasCapturedAt/bvasLatitude/
 *           bvasLongitude/bvasAccuracy (images are JPEG/PNG, max 2.5 MB each)
 *   Role required: eyewitness
 *
 * GET /api/trusted-results/submissions
 *   ?mine=1  → reporter's own submissions (eyewitness)
 *   (admin)  → all submissions (administrator / super-admin)
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession, requireRole } from '@/lib/trusted-results/session';
import { withTx } from '@/lib/trusted-results/db';
import { getPool } from '@/lib/trusted-results/db';
import { validateEvidenceImage } from '@/lib/trusted-results/evidence';

const MAX_PHOTO_BYTES = 2.5 * 1024 * 1024; // 2.5 MB
const ALLOWED_MIME = ['image/jpeg', 'image/png'];

type CaptureMetadata = {
  capturedDate: Date;
  latitude: number;
  longitude: number;
  accuracy: number;
};

function parseCaptureMetadata(
  capturedAt: FormDataEntryValue | null,
  latitudeRaw: FormDataEntryValue | null,
  longitudeRaw: FormDataEntryValue | null,
  accuracyRaw: FormDataEntryValue | null,
): CaptureMetadata | null {
  const capturedDate = typeof capturedAt === 'string' && capturedAt.trim()
    ? new Date(capturedAt.trim()) : null;
  const latitude = typeof latitudeRaw === 'string' && latitudeRaw.trim() !== ''
    ? Number(latitudeRaw) : null;
  const longitude = typeof longitudeRaw === 'string' && longitudeRaw.trim() !== ''
    ? Number(longitudeRaw) : null;
  const accuracy = typeof accuracyRaw === 'string' && accuracyRaw.trim() !== ''
    ? Number(accuracyRaw) : null;
  if (
    latitude == null || !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
    longitude == null || !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
    accuracy == null || !Number.isFinite(accuracy) || accuracy < 0 ||
    !capturedDate || Number.isNaN(capturedDate.getTime()) ||
    capturedDate.getTime() > Date.now() + 5 * 60_000
  ) return null;
  return { capturedDate, latitude, longitude, accuracy };
}

function parseRequiredCount(value: FormDataEntryValue | null): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
}

async function readEvidenceImage(
  photo: FormDataEntryValue | null,
  fieldName: string,
): Promise<
  | { ok: true; bytes: Buffer; mime: string }
  | { ok: false; response: NextResponse }
> {
  if (!(photo instanceof File)) {
    return {
      ok: false,
      response: NextResponse.json({ error: `${fieldName} is required` }, { status: 400 }),
    };
  }
  if (!ALLOWED_MIME.includes(photo.type)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `${fieldName} must be image/jpeg or image/png` },
        { status: 400 },
      ),
    };
  }
  if (photo.size === 0 || photo.size > MAX_PHOTO_BYTES) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `${fieldName} must be non-empty and not exceed 2.5 MB` },
        { status: 400 },
      ),
    };
  }
  let bytes: Buffer;
  try {
    bytes = Buffer.from(await photo.arrayBuffer());
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: `${fieldName} could not be read` }, { status: 400 }),
    };
  }
  const mime = await validateEvidenceImage(bytes, photo.type);
  if (!mime) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `${fieldName} must decode as a valid JPEG or PNG image` },
        { status: 400 },
      ),
    };
  }
  return { ok: true, bytes, mime };
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'eyewitness');
  if (!auth.ok) return auth.response;
  const { session } = auth;

  // Parse multipart
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });
  }

  const electionId = (formData.get('electionId') as string | null)?.trim();
  const pollingUnitId = (formData.get('pollingUnitId') as string | null)?.trim();
  const formType = (formData.get('formType') as string | null)?.trim().toUpperCase();

  // Validate required fields
  if (!electionId) {
    return NextResponse.json({ error: 'electionId is required' }, { status: 400 });
  }
  if (!pollingUnitId) {
    return NextResponse.json({ error: 'pollingUnitId is required' }, { status: 400 });
  }
  if (formType === 'BVAS') {
    return NextResponse.json(
      { error: 'Standalone BVAS submissions are not accepted; attach BVAS evidence to an EC8A report' },
      { status: 400 },
    );
  }
  if (formType && formType !== 'EC8A') {
    return NextResponse.json({ error: "formType, when provided, must be 'EC8A'" }, { status: 400 });
  }

  const ec8aMetadata = parseCaptureMetadata(
    formData.get('capturedAt'),
    formData.get('latitude'),
    formData.get('longitude'),
    formData.get('accuracy'),
  );
  if (!ec8aMetadata) {
    return NextResponse.json(
      { error: 'Valid EC8A capture coordinates, accuracy and timestamp are required' },
      { status: 400 },
    );
  }

  const bvasPhoto = formData.get('bvasPhoto');
  const hasBvasPhoto = bvasPhoto != null;
  const hasAnyBvasMetadata = ['bvasCapturedAt', 'bvasLatitude', 'bvasLongitude', 'bvasAccuracy']
    .some(field => formData.get(field) != null);
  if (!hasBvasPhoto && hasAnyBvasMetadata) {
    return NextResponse.json(
      { error: 'bvasPhoto is required when BVAS metadata is provided' },
      { status: 400 },
    );
  }
  const bvasMetadata = hasBvasPhoto
    ? parseCaptureMetadata(
        formData.get('bvasCapturedAt'),
        formData.get('bvasLatitude'),
        formData.get('bvasLongitude'),
        formData.get('bvasAccuracy'),
      )
    : null;
  if (hasBvasPhoto && !bvasMetadata) {
    return NextResponse.json(
      { error: 'Valid BVAS capture coordinates, accuracy and timestamp are required' },
      { status: 400 },
    );
  }

  // EC8A specific counts
  const accreditedVoters = parseRequiredCount(formData.get('accreditedVoters'));
  const votesCast = parseRequiredCount(formData.get('votesCast'));
  const validVotes = parseRequiredCount(formData.get('validVotes'));
  const rejectedVotes = parseRequiredCount(formData.get('rejectedVotes'));

  let partyVotes: Record<string, number> | null = null;
  const partyVotesRaw = formData.get('partyVotes');
  if (partyVotesRaw) {
    try {
      partyVotes = JSON.parse(partyVotesRaw as string);
    } catch {
      return NextResponse.json({ error: 'partyVotes must be valid JSON' }, { status: 400 });
    }
  }
  const counts = [accreditedVoters, votesCast, validVotes, rejectedVotes];
  if (counts.some(value => value == null || !Number.isInteger(value) || value < 0)) {
    return NextResponse.json({ error: 'EC8A counts must be non-negative integers' }, { status: 400 });
  }
  if (!partyVotes || Object.keys(partyVotes).length === 0 ||
      Object.entries(partyVotes).some(([party, votes]) =>
        !/^[A-Z0-9-]{1,20}$/.test(party) || !Number.isInteger(votes) || votes < 0)) {
    return NextResponse.json({ error: 'EC8A partyVotes must contain non-negative integer totals' }, { status: 400 });
  }
  const partyTotal = Object.values(partyVotes).reduce((sum, value) => sum + value, 0);
  if (partyTotal !== validVotes || validVotes! + rejectedVotes! !== votesCast || votesCast! > accreditedVoters!) {
    return NextResponse.json({ error: 'EC8A vote arithmetic is inconsistent' }, { status: 400 });
  }

  // Decode every supplied image before opening a database transaction.
  const ec8aImage = await readEvidenceImage(formData.get('ec8aPhoto'), 'ec8aPhoto');
  if (!ec8aImage.ok) return ec8aImage.response;
  const bvasImage = hasBvasPhoto ? await readEvidenceImage(bvasPhoto, 'bvasPhoto') : null;
  if (bvasImage && !bvasImage.ok) return bvasImage.response;

  try {
    const result = await withTx(async client => {
      const scopeRes = await client.query(
        `SELECT e.status, e.constituency_id, pu.registered_voters
         FROM tr_reporter_assignments ra
          JOIN tr_reporters reporter
            ON reporter.id = ra.user_id AND reporter.status = 'approved'
         JOIN tr_elections e ON e.id = ra.election_id
         JOIN tr_polling_units pu
           ON pu.id = ra.polling_unit_id AND pu.election_id = ra.election_id
         WHERE ra.user_id = $1
           AND ra.election_id = $2
           AND ra.polling_unit_id = $3
           AND ra.active = TRUE
          FOR SHARE OF ra, reporter, pu
          FOR UPDATE OF e`,
        [session.userId, electionId, pollingUnitId],
      );
      if (!scopeRes.rowCount) return { kind: 'forbidden' as const };
      const scope = scopeRes.rows[0];
      if (scope.status !== 'active') {
        return { kind: 'inactive' as const };
      }
      const registeredVoters = Number(scope.registered_voters);
      if (
        [accreditedVoters, votesCast, validVotes].some(value => value! > registeredVoters)
      ) {
        return { kind: 'voter-limit' as const, registeredVoters };
      }
      if (scope.constituency_id) {
        const ballot = await client.query(
          `SELECT party_code FROM tr_election_candidates WHERE election_id=$1 ORDER BY party_code`,
          [electionId],
        );
        const configuredParties = ballot.rows.map(row => String(row.party_code)).sort();
        const submittedParties = Object.keys(partyVotes!).sort();
        if (
          !configuredParties.length
          || configuredParties.length !== submittedParties.length
          || configuredParties.some((party, index) => party !== submittedParties[index])
        ) {
          return { kind: 'invalid-ballot' as const, configuredParties, submittedParties };
        }
      }

      // Insert submission
      const subRes = await client.query(
        `INSERT INTO tr_submissions
           (election_id, polling_unit_id, reporter_id, form_type,
            accredited_voters, votes_cast, valid_votes, rejected_votes, party_votes,
            captured_at, latitude, longitude, accuracy)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         RETURNING id, created_at`,
        [
          electionId, pollingUnitId, session.userId, 'EC8A',
          accreditedVoters, votesCast, validVotes, rejectedVotes,
          partyVotes ? JSON.stringify(partyVotes) : null,
          ec8aMetadata.capturedDate, ec8aMetadata.latitude,
          ec8aMetadata.longitude, ec8aMetadata.accuracy,
        ],
      );
      const submission = subRes.rows[0];

      // Insert media
      await client.query(
        `INSERT INTO tr_submission_media
           (submission_id, evidence_type, mime_type, file_size_bytes, data,
            captured_at, latitude, longitude, accuracy)
          VALUES ($1,'EC8A',$2,$3,$4,$5,$6,$7,$8)`,
        [
          submission.id, ec8aImage.mime, ec8aImage.bytes.byteLength, ec8aImage.bytes,
          ec8aMetadata.capturedDate, ec8aMetadata.latitude,
          ec8aMetadata.longitude, ec8aMetadata.accuracy,
        ],
      );
      if (bvasImage?.ok && bvasMetadata) {
        await client.query(
          `INSERT INTO tr_submission_media
             (submission_id, evidence_type, mime_type, file_size_bytes, data,
              captured_at, latitude, longitude, accuracy)
           VALUES ($1,'BVAS',$2,$3,$4,$5,$6,$7,$8)`,
          [
            submission.id, bvasImage.mime, bvasImage.bytes.byteLength, bvasImage.bytes,
            bvasMetadata.capturedDate, bvasMetadata.latitude,
            bvasMetadata.longitude, bvasMetadata.accuracy,
          ],
        );
      }

      return { kind: 'created' as const, submission };
    });

    if (result.kind === 'forbidden') {
      return NextResponse.json(
        { error: 'You are not assigned to this polling unit for this election' },
        { status: 403 },
      );
    }
    if (result.kind === 'invalid-ballot') {
      return NextResponse.json(
        {
          error: result.configuredParties.length
            ? 'Party votes must include every configured constituency candidate exactly once, using zero where applicable'
            : 'This constituency election has no configured candidate ballot',
          configuredParties: result.configuredParties,
        },
        { status: 400 },
      );
    }
    if (result.kind === 'inactive') {
      return NextResponse.json(
        { error: 'Submissions are only accepted for active elections' },
        { status: 409 },
      );
    }
    if (result.kind === 'voter-limit') {
      return NextResponse.json(
        { error: `EC8A totals cannot exceed ${result.registeredVoters} registered voters` },
        { status: 400 },
      );
    }
    return NextResponse.json(
      {
        id: result.submission.id,
        createdAt: result.submission.created_at,
        status: 'pending',
      },
      { status: 201 },
    );
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return NextResponse.json(
        { error: 'Your account already has a pending or approved EC8A report for this polling unit' },
        { status: 409 },
      );
    }
    console.error('[trusted-results/submissions POST] error:', err);
    return NextResponse.json({ error: 'Failed to save submission' }, { status: 500 });
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireSession(req);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const { searchParams } = new URL(req.url);
  const mine = searchParams.get('mine') === '1';

  try {
    const isAdmin = session.role === 'administrator' || session.role === 'super-admin';

    if (mine || !isAdmin) {
      // Eyewitnesses can only see their own
      const res = await getPool().query(
        `SELECT s.id, s.election_id, s.polling_unit_id, s.form_type, s.status,
                s.accredited_voters, s.votes_cast, s.valid_votes, s.rejected_votes,
                s.party_votes, s.captured_at, s.latitude, s.longitude, s.accuracy,
                s.created_at, s.updated_at,
                ARRAY(SELECT m.evidence_type FROM tr_submission_media m
                      WHERE m.submission_id = s.id ORDER BY m.evidence_type) AS evidence_types,
                pu.pu_code, pu.name AS pu_name,
                e.name AS election_name
         FROM tr_submissions s
         JOIN tr_polling_units pu ON pu.id = s.polling_unit_id
         JOIN tr_elections e ON e.id = s.election_id
         WHERE s.reporter_id = $1
           AND EXISTS (
             SELECT 1 FROM tr_reporters
             WHERE id = $1 AND status = 'approved'
           )
         ORDER BY s.created_at DESC`,
        [session.userId],
      );
      return NextResponse.json({ submissions: res.rows });
    }

    // Admin: all submissions
    const res = await getPool().query(
      `SELECT s.id, s.election_id, s.polling_unit_id, s.form_type, s.status,
              s.accredited_voters, s.votes_cast, s.valid_votes, s.rejected_votes,
              s.party_votes, s.captured_at, s.latitude, s.longitude, s.accuracy,
              s.created_at, s.updated_at,
              ARRAY(SELECT m.evidence_type FROM tr_submission_media m
                    WHERE m.submission_id = s.id ORDER BY m.evidence_type) AS evidence_types,
              pu.pu_code, pu.name AS pu_name,
              e.name AS election_name
       FROM tr_submissions s
       JOIN tr_polling_units pu ON pu.id = s.polling_unit_id
       JOIN tr_elections e ON e.id = s.election_id
       ORDER BY s.created_at DESC
       LIMIT 500`,
    );
    return NextResponse.json({ submissions: res.rows });
  } catch (err) {
    console.error('[trusted-results/submissions GET] error:', err);
    return NextResponse.json({ error: 'Failed to fetch submissions' }, { status: 500 });
  }
}
