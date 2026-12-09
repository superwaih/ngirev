import { Pool, PoolClient } from 'pg';
import { getPool } from '@/lib/trusted-results/db';
import type { SessionPayload } from '@/lib/trusted-results/session';

export type Scope = { state: string | null; lga: string | null; ward: string | null };

/** Never accepts geography from a browser: witnesses get their live PU scope. */
export async function activeScope(db: Pool | PoolClient, session: SessionPayload): Promise<Scope> {
  if (session.role === 'super-admin' || session.role === 'administrator') return { state: null, lga: null, ward: null };
  if (session.role === 'eyewitness') {
    const r = await db.query(`SELECT pu.state,pu.lga,pu.ward FROM tr_reporter_assignments a
      JOIN tr_polling_units pu ON pu.id=a.polling_unit_id WHERE a.user_id=$1 AND a.active ORDER BY a.election_id, a.id LIMIT 1`, [session.userId]);
    return r.rows[0] ?? { state: null, lga: null, ward: null };
  }
  const r = await db.query('SELECT state,lga,ward FROM tr_users WHERE id=$1 AND status=$2 AND messaging_scope_verified_at IS NOT NULL', [session.userId, 'approved']);
  const scope = r.rows[0] ?? { state: null, lga: null, ward: null };
  return scope.state === 'National' ? { state: null, lga: null, ward: null } : scope;
}

export function scopesOverlap(a: Scope, b: Scope): boolean {
  // A null component is intentionally a broad/National scope, never an
  // arbitrary client supplied location.
  return (!a.state || !b.state || a.state === b.state)
    && (!a.lga || !b.lga || a.lga === b.lga)
    && (!a.ward || !b.ward || a.ward === b.ward);
}

export async function userScopes(db: Pool | PoolClient, userId: string): Promise<Scope[]> {
  const identity = await db.query(
    `SELECT role,state,lga,ward,messaging_scope_verified_at FROM tr_users WHERE id=$1 AND status='approved'`,
    [userId],
  );
  const user = identity.rows[0];
  if (!user) return [];
  if (user.role === 'administrator' || user.role === 'super-admin') {
    return [{ state: null, lga: null, ward: null }];
  }
  if (user.role === 'subscriber') {
    if (!user.messaging_scope_verified_at) return [];
    return [user.state === 'National'
      ? { state: null, lga: null, ward: null }
      : { state: user.state, lga: user.lga, ward: user.ward }];
  }
  const assignments = await db.query(
    `SELECT pu.state,pu.lga,pu.ward
       FROM tr_reporter_assignments a
       JOIN tr_polling_units pu ON pu.id=a.polling_unit_id
      WHERE a.user_id=$1 AND a.active`,
    [userId],
  );
  return assignments.rows;
}

export async function member(db: Pool | PoolClient, conversationId: string, userId: string): Promise<boolean> {
  const r = await db.query(`SELECT 1 FROM tr_conversation_members m JOIN tr_conversations c ON c.id=m.conversation_id
    WHERE m.conversation_id=$1 AND m.user_id=$2 AND m.left_at IS NULL AND c.status='open'`, [conversationId, userId]);
  return Boolean(r.rowCount);
}

export async function canAccess(db: Pool | PoolClient, id: string, session: SessionPayload): Promise<boolean> {
  if (session.role === 'super-admin') return true;
  if (!(await member(db, id, session.userId))) return false;
  const c = await db.query(`SELECT state,lga,ward FROM tr_conversations WHERE id=$1 AND status='open'`, [id]);
  if (!c.rowCount) return false;
  return (await userScopes(db, session.userId)).some(scope => scopesOverlap(scope, c.rows[0]));
}

export function messageJson(row: Record<string, unknown>) {
  const sender = { id: row.sender_id, displayName: row.display_name, name: row.display_name, role: row.role };
  return { id: row.id, conversationId: row.conversation_id, sender, senderId: row.sender_id, senderName: row.display_name,
    body: row.removed_at ? '' : row.body, kind: row.kind, replyTo: row.reply_to ?? row.reply_to_id,
    createdAt: row.created_at, removedAt: row.removed_at, receipts: row.receipts ?? [], reactions: row.reactions ?? [],
    attachment: row.attachment ?? null, status: row.message_status ?? 'sent' };
}

export function pool() { return getPool(); }