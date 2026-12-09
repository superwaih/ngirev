import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;
const environment = process.env.TRUSTED_RESULTS_SCHEMA_ENV;

if (!databaseUrl) {
  console.error('DATABASE_URL is required.');
  process.exit(1);
}
if (process.env.TRUSTED_RESULTS_APPLY_SCHEMA !== 'true') {
  console.error('Set TRUSTED_RESULTS_APPLY_SCHEMA=true to confirm this operator-run migration.');
  process.exit(1);
}
if (environment !== 'development' && environment !== 'production') {
  console.error('TRUSTED_RESULTS_SCHEMA_ENV must be development or production.');
  process.exit(1);
}

const schemaPath = fileURLToPath(
  new URL('../../src/lib/trusted-results/schema.sql', import.meta.url),
);
const schema = await readFile(schemaPath, 'utf8');
const client = new Client({ connectionString: databaseUrl });

try {
  await client.connect();
  await client.query('BEGIN');
  await client.query(`SELECT set_config('app.environment', $1, true)`, [environment]);
  await client.query(schema);
  const check = await client.query(
    `SELECT COUNT(*)::int AS table_count
     FROM information_schema.tables
     WHERE table_schema = current_schema()
       AND table_name = ANY($1::text[])`,
    [[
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
      'tr_incidents',
      'tr_incident_media',
      'tr_incident_review_events',
       'tr_users',
       'tr_socket_ticket_nonces',
       'tr_conversations',
       'tr_conversation_members',
       'tr_messages',
       'tr_message_attachments',
       'tr_message_reactions',
       'tr_message_receipts',
       'tr_calls',
       'tr_broadcasts',
       'tr_broadcast_deliveries',
       'tr_moderation_audit',
       'tr_election_candidates',
       'tr_result_declarations',
       'tr_result_declaration_events',
    ]],
  );
  if (check.rows[0]?.table_count !== 28) {
    throw new Error(`Schema verification found ${check.rows[0]?.table_count ?? 0} of 28 tables`);
  }
  await client.query('COMMIT');
  console.log(`Trusted-results schema applied for ${environment}.`);
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}