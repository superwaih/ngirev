# Trusted Results realtime service

Run separately from the Next.js process:

```sh
node app/realtime/server.mjs
```

Required environment variables: `DATABASE_URL`, `SESSION_SECRET`, and
`SOCKET_ALLOWED_ORIGINS` (a comma-separated, exact origin allow-list). Optional:
`PORT` (default `3001`) and `PGSSLMODE=disable` for local non-TLS PostgreSQL.
Never place `SESSION_SECRET` in browser configuration or logs.

The Next.js app must publish a browser-accessible `MESSAGING_REALTIME_URL`.
The standard Replit workflow uses
`https://$REPLIT_DEV_DOMAIN:8080`; bootstrap derives the same development URL
when the explicit variable is absent. Vercel/production must set the explicit
HTTPS endpoint for its separately deployed persistent realtime service.

The client passes an application-issued, short-lived ticket as
`auth.ticket`: `base64url(JSON).hmac-sha256-hex`. Claims are `userId`, `role`,
`displayName`, `exp` (seconds), and `nonce`; the service verifies all of them
before a database active-user check.

## Database contract

This service is aligned to the installed messaging schema:

* `tr_users(id, role, status, display_name, state, lga, ward)`, where an
  enabled user has `status = 'approved'`
* `tr_conversations(id, status, state, lga, ward)`, where a sendable
  conversation has `status = 'open'`
* `tr_conversation_members(conversation_id, user_id, left_at)`; membership is
  active exactly when `left_at IS NULL`
* `tr_messages(id, conversation_id, sender_id, body, client_id, reply_to_id,
  created_at)`, with the schema's unique partial `(sender_id, client_id)` key
* `tr_message_receipts(message_id, user_id, received_at, read_at)`
* `tr_calls(id, conversation_id, started_by, agora_channel, status,
  started_at, ended_at)`, whose persisted states are `active` and `ended`

PostgreSQL authorizes and persists every operation. Every member operation
checks the current user approval status, `left_at`, conversation `open` status,
and the same server-derived geography scope used by the backend service. The
socket server does not accept client-supplied sender or geography. Super-admin
monitoring is explicit (`admin:monitor`) and is re-authorized against
`tr_users`.

Subscriber scope is deliberately fail-closed during migration. Existing and
new subscribers remain pending (`messaging_scope_verified_at IS NULL`) until a
Super Admin reviews their claimed geography in Messaging Monitoring and
approves a concrete state, with optional LGA and ward. Historical self-reported
locations are never backfilled or silently promoted to trusted scope.

Focused unit tests run without a database:

```sh
node --test app/realtime/*.test.mjs
```

With both standard Replit workflows running, exercise real HTTP sessions,
Socket.IO clients, room isolation, and call invite/answer with:

```sh
cd app && npm run test:messaging:live
```