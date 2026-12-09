/*
 * This repository intentionally uses the canonical tr_* messaging tables.
 * Database constraints (especially the message client-id unique index) are the
 * final authority; Socket.IO only delivers committed rows.
 */
export class MessagingRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async authorizeIdentity(identity) {
    const { rows } = await this.pool.query(
      `WITH consumed AS (
         UPDATE tr_socket_ticket_nonces
            SET consumed_at=NOW()
          WHERE nonce=$3 AND user_id=$1 AND consumed_at IS NULL AND expires_at>NOW()
          RETURNING user_id
       )
       SELECT u.id,u.role,u.display_name
         FROM tr_users u
         JOIN consumed c ON c.user_id=u.id
        WHERE u.id=$1 AND u.role=$2 AND u.status='approved'
          AND (u.role<>'subscriber' OR u.messaging_scope_verified_at IS NOT NULL)`,
      [identity.userId, identity.role, identity.nonce],
    );
    return rows[0] ?? null;
  }

  async member(conversationId, identity) {
    const scopeClause = identity.role === 'eyewitness'
      ? `AND EXISTS (
           SELECT 1
             FROM tr_reporter_assignments a
             JOIN tr_polling_units pu ON pu.id = a.polling_unit_id
            WHERE a.user_id = m.user_id
              AND a.active
              AND (c.election_id IS NULL OR c.election_id = a.election_id)
              AND (c.state IS NULL OR c.state = pu.state)
              AND (c.lga IS NULL OR c.lga = pu.lga)
              AND (c.ward IS NULL OR c.ward = pu.ward)
         )`
      : identity.role === 'subscriber'
        ? `AND (
             c.state IS NULL
             OR u.state IS NULL
             OR u.state = 'National'
             OR c.state = u.state
           )
           AND (u.lga IS NULL OR c.lga IS NULL OR c.lga = u.lga)
           AND (u.ward IS NULL OR c.ward IS NULL OR c.ward = u.ward)`
        : '';
    const { rows } = await this.pool.query(
      `SELECT c.id
         FROM tr_conversations c
         JOIN tr_conversation_members m ON m.conversation_id = c.id
         JOIN tr_users u ON u.id = m.user_id
        WHERE c.id = $1 AND c.status = 'open'
          AND m.user_id = $2 AND m.left_at IS NULL
          AND u.status = 'approved'
           AND u.role = $3
           ${identity.role === 'subscriber' ? 'AND u.messaging_scope_verified_at IS NOT NULL' : ''}
          ${scopeClause}`,
      [conversationId, identity.userId, identity.role],
    );
    return Boolean(rows[0]);
  }

  async assertMember(conversationId, identity) {
    if (!(await this.member(conversationId, identity))) {
      const error = new Error('Conversation access is no longer permitted');
      error.code = 'FORBIDDEN';
      throw error;
    }
  }

  async authorizedConversationIds(identity) {
    const scopeClause = identity.role === 'eyewitness'
      ? `AND EXISTS (
           SELECT 1 FROM tr_reporter_assignments a
           JOIN tr_polling_units pu ON pu.id=a.polling_unit_id
          WHERE a.user_id=m.user_id AND a.active
            AND (c.election_id IS NULL OR c.election_id=a.election_id)
            AND (c.state IS NULL OR c.state=pu.state)
            AND (c.lga IS NULL OR c.lga=pu.lga)
            AND (c.ward IS NULL OR c.ward=pu.ward)
         )`
      : identity.role === 'subscriber'
        ? `AND u.messaging_scope_verified_at IS NOT NULL
           AND (c.state IS NULL OR c.state=u.state)
           AND (u.lga IS NULL OR c.lga IS NULL OR c.lga=u.lga)
           AND (u.ward IS NULL OR c.ward IS NULL OR c.ward=u.ward)`
        : '';
    const { rows } = await this.pool.query(
      `SELECT c.id FROM tr_conversations c
       JOIN tr_conversation_members m ON m.conversation_id=c.id
       JOIN tr_users u ON u.id=m.user_id
       WHERE m.user_id=$1 AND m.left_at IS NULL AND c.status='open'
         AND u.status='approved' AND u.role=$2 ${scopeClause}`,
      [identity.userId, identity.role],
    );
    return rows.map(row => String(row.id));
  }

  async isSuperAdmin(userId) {
    const { rows } = await this.pool.query(
      `SELECT 1 FROM tr_users WHERE id = $1 AND role = 'super-admin' AND status = 'approved'`,
      [userId],
    );
    return Boolean(rows[0]);
  }

  async insertMessage({ conversationId, senderId, body, clientId, replyToId = null }) {
    const inserted = await this.pool.query(
      `INSERT INTO tr_messages
        (conversation_id, sender_id, body, client_id, reply_to_id)
       SELECT $1, $2, $3, $4, $5::uuid
        WHERE $5::uuid IS NULL
           OR EXISTS (
             SELECT 1 FROM tr_messages reply
              WHERE reply.id=$5::uuid AND reply.conversation_id=$1
           )
       ON CONFLICT (sender_id, client_id) WHERE client_id IS NOT NULL DO NOTHING
       RETURNING id, conversation_id, sender_id, body, client_id, reply_to_id, created_at`,
      [conversationId, senderId, body.trim(), clientId, replyToId],
    );
    if (inserted.rows[0]) return { message: this.messageEvent(inserted.rows[0]), created: true };
    const existing = await this.pool.query(
      `SELECT id, conversation_id, sender_id, body, client_id, reply_to_id, created_at
         FROM tr_messages
        WHERE sender_id = $1 AND client_id = $2`,
      [senderId, clientId],
    );
    if (!existing.rows[0] || existing.rows[0].conversation_id !== conversationId) {
      const error = new Error(replyToId
        ? 'Reply message does not belong to this conversation'
        : 'clientId was already used for another message');
      error.code = replyToId ? 'INVALID_REPLY' : 'IDEMPOTENCY_CONFLICT';
      throw error;
    }
    return { message: this.messageEvent(existing.rows[0]), created: false };
  }

  messageEvent(row) {
    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      body: row.body,
      clientId: row.client_id,
      replyToId: row.reply_to_id,
      createdAt: row.created_at,
      status: 'sent',
    };
  }

  async messageById(messageId, conversationId) {
    const { rows } = await this.pool.query(
      `SELECT id,conversation_id,sender_id,body,client_id,reply_to_id,created_at
         FROM tr_messages
        WHERE id=$1 AND conversation_id=$2 AND removed_at IS NULL`,
      [messageId, conversationId],
    );
    return rows[0] ? this.messageEvent(rows[0]) : null;
  }

  async markRead({ conversationId, userId, messageId }) {
    const { rows } = await this.pool.query(
      `INSERT INTO tr_message_receipts (message_id, user_id, read_at)
       SELECT m.id, $2, NOW() FROM tr_messages m
         WHERE m.id = $3 AND m.conversation_id = $1 AND m.sender_id <> $2
       ON CONFLICT (message_id, user_id) DO UPDATE SET read_at = EXCLUDED.read_at
       RETURNING message_id, user_id, read_at`,
      [conversationId, userId, messageId],
    );
    const row = rows[0];
    return row ? {
      messageId: row.message_id,
      userId: row.user_id,
      readAt: row.read_at,
    } : null;
  }

  async createCall({ conversationId, callerId, agoraChannel }) {
    const { rows } = await this.pool.query(
      `INSERT INTO tr_calls (conversation_id, started_by, agora_channel, status)
       VALUES ($1, $2, $3, 'active')
       ON CONFLICT (conversation_id) WHERE status='active'
       DO UPDATE SET conversation_id=EXCLUDED.conversation_id
       RETURNING id, conversation_id, started_by, agora_channel, status, started_at, ended_at`,
      [conversationId, callerId, agoraChannel],
    );
    return rows[0];
  }

  async auditInspection({ conversationId, actorId, source }) {
    await this.pool.query(
      `INSERT INTO tr_moderation_audit(actor_id,conversation_id,action,detail)
       SELECT $1,c.id,'inspect_conversation',$3::jsonb
         FROM tr_conversations c WHERE c.id=$2`,
      [actorId, conversationId, JSON.stringify({ source })],
    );
  }

  async updateCall({ callId, conversationId, userId, status }) {
    const { rows } = await this.pool.query(
      `UPDATE tr_calls SET status = $4, ended_at = CASE WHEN $4 = 'ended' THEN NOW() ELSE ended_at END
        WHERE id = $1 AND conversation_id = $2
          AND EXISTS (SELECT 1 FROM tr_conversation_members WHERE conversation_id = $2 AND user_id = $3 AND left_at IS NULL)
       RETURNING id, conversation_id, started_by, agora_channel, status, started_at, ended_at`,
      [callId, conversationId, userId, status],
    );
    return rows[0] ?? null;
  }
}