# SaveLoop

SaveLoop tracks money people manually set aside. It never holds or transfers funds.

The [Vercel deployment](https://saveloop-green.vercel.app/) uses a temporary domain.

## Local development

Use Node.js 24 LTS or newer and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The welcome page works without Supabase credentials.
On Windows, use npm.cmd if PowerShell blocks npm.ps1.

Run `npm test` for configuration tests, `npm run lint` for ESLint and
`npm run build` for a production build. Run `npm start` after building.

## Supabase development setup

1. In the [Supabase dashboard](https://supabase.com/dashboard), use a Free
   organization and a dedicated development project. For a new project choose
   `saveloop-dev` and Mumbai if available. Save the generated database password
   in a password manager. Copy `.env.example` to `.env.local` only if missing.
2. Open Connect. Set `NEXT_PUBLIC_SUPABASE_URL` to the HTTPS project URL and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its sb_publishable_ key.
   Both values are public in browser builds. Never put a secret or service-role key here.
3. Restart the dev server after editing the file. Rebuild before serving production assets.

The development app callback is `http://localhost:3000/auth/callback`.
Google's redirect URI will be the callback supplied by Supabase, typically
`https://<project-ref>.supabase.co/auth/v1/callback`. Keep the Google client secret in Supabase only.

## Local Google sign-in

1. Use a development [Google web client](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
   with origin `http://localhost:3000` and the Supabase callback above. Enable Google
   in Supabase and allow exactly the local app callback. Keep nonce checks on.
2. Add `SAVELOOP_DEV_EMAILS` to `.env.local` with comma-separated Google test
   addresses. This server-only setting controls the development account page.
   Keep it out of public variables and Vercel. An empty list denies access.
3. Run `npm run dev` on port 3000 and visit http://localhost:3000/login.
   Use the same browser and hostname throughout. Supabase pairs a temporary
   verifier cookie with a single-use code (PKCE). Restart sign-in if it expires.
4. Verify that sign-in opens `/app`, reload keeps the session, and signing out
   returns to login. Check that opening `/app` again requires authentication.
   Test cancellation and an unlisted development account separately.

If sign-out feels slow, compare the development terminal's `[auth]` duration
with the total `POST /app` time. The former measures the server's Supabase
sign-out step. The latter includes Next.js preparing the login page.
Keep the session check behind `await io()` inside Suspense so Supabase checks
expiry at request time, outside prerendering.

Local verification included a real Google sign-in and sign-out. In one run,
the owner reported 8 ms for the sign-in action and 248 ms for the sign-out
action. These timings exclude the interactive Google flow. Isolated browser
tests with simulated Auth responses covered reload and post-logout redirects.

Production builds keep the public welcome page. The local check only restricts
the application screen. Supabase can still create Auth users. Before a friends
beta, enforce admission and revocation at the database boundary (ADR-043).

## Architecture

The App Router renders the welcome page as a Server Component. Brand metadata
lives in `src/config/app.js`. Tailwind v4 runs through Turbopack.

Under `src/lib/supabase`, import createClient from client.js for browser use or
await createClient from server.js inside a cookie-writable Server Action or
Route Handler. Configuration is checked only when creating a client.
Proxy refreshes cookies and the account page verifies the user with Supabase Auth.
Database row level security (RLS) will enforce which records each user can access.

See [requirements](docs/PRD.md), [architecture](docs/ARCHITECTURE.md) and
[decisions](docs/DECISIONS.md) (ADR-004 through ADR-010 and ADR-021).

## Project layout

- `src/` contains the App Router, components, shared configuration and libraries.
- `public/brand/` holds the logos and future maskable icons. Next.js serves the
  favicon and Apple touch icon from `src/app/icon.svg` and `src/app/apple-icon.png`.
- `docs/` contains the planning documents and [brand guide](docs/brand/README.md).
- `supabase/migrations/` contains versioned SQL. Automated checks live in `tests/`.

The welcome page follows the device colour scheme. Tailwind v4 provides white
and the custom deep-teal, jade, mint and gold colours in globals.css. DM Sans
is self-hosted via Fontsource so builds and visitors need no font CDN.

## Database development

Run `npm run test:db` from the repository root with PostgreSQL 16 installed.
The runner uses the Windows PostgreSQL 16 bin directory or binaries on PATH.
To override discovery set `PG_BIN` to the directory containing initdb, pg_ctl
and psql. Use a regular user account. No hosted credentials are required.

The [test runner](scripts/check-db.js) starts a temporary password-protected
PostgreSQL cluster on a free loopback port, verifies the data directory, and
applies the migrations in filename order to two empty databases. It prints
query plans and stops and removes its own cluster. The [fixtures](tests/db/fixture.sql)
stand in for Supabase Auth. Never run fixture or [test SQL](tests/db/schema.sql)
against a shared database. Tests include account deletion.

### Phase 1.4 schema

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : "may have"
    AUTH_USERS ||--o{ CHALLENGES : owns
    CHALLENGES ||--o{ SAVINGS_ENTRIES : contains
```

The [initial migration](supabase/migrations/20261228000100_initial_savings.sql)
defines the standard challenge, version 1. One account can own several
challenges. A nullable origin key prevents repeat onboarding when supplied.
The profile stores preferences. Each challenge keeps its own fixed terms.

- INR, USD, EUR and GBP each use 100 minor units per whole unit.
  Slot 37 records 3,700 minor units. The 365 distinct slots total 6,679,500.
- The deadline is 364 days after the start, counting both dates. The entry
  trigger locks the parent and derives the local date from the database clock.
  Archived and future challenges reject saves. A missed deadline still allows saves.
- RLS is enabled. Neither application role has table grants or policies yet.
  Phase 1.5 adds admission and owner access. Phase 1.6 adds revision checks,
  atomic save and exact-entry undo. No public mutation endpoint exists today.

Local PostgreSQL 16.15 passed both clean installations and the constraint,
role and cascade checks. The history query used its composite index. The
five-row challenge fixture used a sequential scan. These plans describe only
the local fixture.

### Supabase CLI workflow

Use the pinned CLI from the repository root. Run `npx supabase login` in your own
terminal. Keep verification codes, personal tokens and database passwords out of
Git, chat and command arguments. The app's publishable key cannot deploy SQL.

After confirming the development project in the dashboard, run
`npx supabase link --project-ref <development-ref>` with the project's actual
reference. Link state stays in Git-ignored CLI directories.

1. Compare local and hosted migration versions with `npx supabase migration list --remote`.
2. Preview with `npx supabase db push --remote --skip-vault --dry-run`.
   Stop for unexpected migrations, history mismatches or existing conflicting objects.
3. Only after review and authorization, apply with `npx supabase db push --remote --skip-vault`.
   Do not include seeds or roles. Recheck migration history.
4. Inspect metadata using `npx supabase db query --remote --read-only --file tests/db/inspect-schema.sql`.
   At Phase 1.4 expect three tables, RLS enabled, zero policies and no table
   privileges for either application role. Never run fixture.sql or schema.sql remotely.

### Phase 1.4 hosted verification

On 2026-12-28 the development project received migration `20261228000100`.
Local and hosted versions matched and a second dry run found nothing pending.
The catalog showed three RLS-enabled tables, seven indexes, four application
triggers, zero policies and no table grants to anon or authenticated.
Zero-row anonymous Data API reads returned HTTP 401 with SQLSTATE 42501 for
each table. Authenticated API and two-user isolation tests remain in Phase 1.5.

### Before any hosted migration

1. Review the SQL and confirm the intended development project, existing
   migration history, backup and recovery path. Resolve schema conflicts first.
2. Before pushing migration files, check the connected Supabase GitHub
   integration for automatic deployments and preview branches. Keep database
   deployment under separate owner approval.
3. Apply only reviewed versioned migrations through one migration workflow.
   Never apply the local Auth stubs or reset an existing project.
4. Verify the migration history, keys, indexes, triggers, policies and grants
   on the target. Test actual API denial before opening access. Use a reviewed
   corrective migration for drift. Keep real two-user tests for Phase 1.5.

## Foundation checklist

- [x] 1.1 Local scaffold, client factories and development checks
- [x] 1.1.1 Brand assets, colour tokens, typography and app icons
- [x] 1.1.2 Repository cleanup and brand asset verification
- [x] 1.2 Development Supabase connection
- [x] 1.3 Google OAuth and session handling (local development)
- [x] 1.4 Schema migrations and indexes (verified locally and on development Supabase)
- [ ] 1.5 Invite enforcement and isolation tests
- [ ] 1.6 Atomic commands and foundation verification

ESLint 9 satisfies the peer ranges of the bundled React, accessibility and import plugins. Recheck these ranges before upgrading. Next.js agent file generation is disabled to preserve the project instructions.

## Verify the development connection

Run `npm run check:supabase` from the project root. The command reads
`.env.local`. Existing shell variables take precedence, so clear any overrides
before checking a different project. Keep development settings off Vercel.

The command uses the same configuration validator as the app. It sends one
read-only GET to `/auth/v1/settings` with the publishable key in the `apikey`
header. Redirects are rejected. Exit code 0 means the Auth endpoint returned
HTTP 200 and a JSON object with an external provider map. Google can still be
disabled. This check cannot establish database access, OAuth or row isolation.

| Failure (exit code 1) | What to check |
| --- | --- |
| Invalid configuration | Check both variable names, the HTTPS project URL and the `sb_publishable_` prefix. |
| HTTP 401 or 403 | Confirm the URL and publishable key belong to the same project. Keep access controls intact. |
| Timeout or network error | Check connectivity and project status. Retry after the project is ready. The timeout is 10 seconds. |
| Unexpected status, invalid JSON or settings | Check that the URL is the project base URL and that Auth is available. |

Keep credentials and response bodies out of logs and support requests.
`npm test` uses simulated responses and needs no cloud access. The live development Auth check passed for Phase 1.2.

### Dashboard orientation

- **Authentication** shows users and sign-in providers. **API Keys** identifies
  the client application. A publishable key does not identify a signed-in user.
- **Table Editor** displays rows. **Database** describes schemas, constraints
  and indexes. **SQL Editor** runs statements against the selected project.
- **Logs** help diagnose requests. For this phase, inspect only. No provider
  changes, SQL statements or user records are required.
