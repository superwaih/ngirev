# Trusted-results database deployment

Trusted results requires PostgreSQL. The API fails closed when `DATABASE_URL` is
missing, and `/api/trusted-results/health` returns `503` until all required
tables exist.

## Environment contract

Configure these as platform secrets/environment variables; never commit values:

- `DATABASE_URL`: PostgreSQL connection string for the target environment.
- `SESSION_SECRET`: long random signing secret.
- `TRUSTED_RESULTS_ADMIN_PASSWORD` and `TRUSTED_RESULTS_ADMIN_ACCESS_KEY`.
- `TRUSTED_RESULTS_SUPER_ADMIN_PASSWORD` and
  `TRUSTED_RESULTS_SUPER_ADMIN_ACCESS_KEY`.

For Vercel, configure them separately for Preview and Production in Project
Settings. For Replit, use the workspace development/production environment
settings. Do not copy a development connection string into production.

`TRUSTED_RESULTS_DEMO_BOOTSTRAP=true` is development-only. Never configure it in
Vercel Production.

## Apply the declarative schema

Schema changes are never run at application startup. An operator applies them
explicitly after attaching the target database:

```sh
TRUSTED_RESULTS_APPLY_SCHEMA=true \
TRUSTED_RESULTS_SCHEMA_ENV=production \
npm run db:trusted-results:migrate
```

Use `TRUSTED_RESULTS_SCHEMA_ENV=development` only for a development database.
The command runs `src/lib/trusted-results/schema.sql` in one transaction and
verifies all required tables before commit. It exits without connecting unless
the confirmation flag, environment, and `DATABASE_URL` are present.

After migration, verify:

```sh
curl -fsS https://your-host/api/trusted-results/health
```

The response must be `200` with `{"ok":true,"databaseConfigured":true,
"schemaReady":true}` before enabling reporter sign-in.