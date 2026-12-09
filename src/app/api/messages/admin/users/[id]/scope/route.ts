import { NextRequest, NextResponse } from 'next/server';
import { NIGERIAN_STATES } from '@/data/locations';
import { requireLiveMessagingSession } from '@/lib/messaging/auth';
import { pool } from '@/lib/messaging/service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireLiveMessagingSession(req, 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: 'Invalid user' }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const state = typeof body.state === 'string' ? body.state.trim() : '';
  const lga = typeof body.lga === 'string' ? body.lga.trim().slice(0, 100) || null : null;
  const ward = typeof body.ward === 'string' ? body.ward.trim().slice(0, 100) || null : null;
  if (!NIGERIAN_STATES.includes(state)) {
    return NextResponse.json({ error: 'A concrete Nigerian state is required' }, { status: 400 });
  }
  const result = await pool().query(
    `UPDATE tr_users
        SET state=$2,lga=$3,ward=$4,messaging_scope_verified_at=now(),updated_at=now()
      WHERE id=$1 AND role='subscriber' AND status='approved'
      RETURNING id,state,lga,ward,messaging_scope_verified_at`,
    [id, state, lga, ward],
  );
  if (!result.rowCount) {
    return NextResponse.json({ error: 'Eligible subscriber not found' }, { status: 404 });
  }
  await pool().query(
    `INSERT INTO tr_moderation_audit(actor_id,target_user_id,action,detail)
     VALUES($1,$2,'verify_subscriber_scope',$3)`,
    [auth.session.userId, id, JSON.stringify({ state, lga, ward })],
  );
  return NextResponse.json({
    ok: true,
    scope: result.rows[0],
  });
}