# SaveLoop

SaveLoop tracks money people manually set aside. It never holds or transfers funds.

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

## Supabase setup for the next increment

1. Use a dedicated development project. Copy `.env.example` to `.env.local` if the local file does not exist.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the HTTPS project URL and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its sb_publishable_ key.
   Both values are public in browser builds. Never put a secret or service-role key here.
3. Restart the dev server after editing the file. Rebuild before serving production assets.

The planned local app callback is `http://localhost:3000/auth/callback`.
Google's redirect URI will be the callback supplied by Supabase, typically
`https://<project-ref>.supabase.co/auth/v1/callback`. Neither flow is active yet.

## Architecture

The App Router renders the welcome page as a Server Component. Brand metadata
lives in `src/config/app.js`. Tailwind v4 runs through Turbopack.

Under `src/lib/supabase`, import createClient from client.js for browser use or
await createClient from server.js inside a cookie-writable Server Action or
Route Handler. Configuration is checked only when creating a client.
Session refresh and verified identity checks must be added before protected pages.
Database row level security (RLS) will enforce which records each user can access.

See [requirements](docs/PRD.md), [architecture](docs/ARCHITECTURE.md) and
[decisions](docs/DECISIONS.md) (ADR-004 through ADR-010 and ADR-021).

## Foundation checklist

- [x] 1.1 Local scaffold, client factories and development checks
- [ ] 1.2 Development Supabase connection
- [ ] 1.3 Google OAuth and session handling
- [ ] 1.4 Schema migrations and indexes
- [ ] 1.5 Invite enforcement and isolation tests
- [ ] 1.6 Atomic commands and foundation verification

ESLint 9 satisfies the peer ranges of the bundled React, accessibility and import plugins. Recheck these ranges before upgrading. Next.js agent file generation is disabled to preserve the project instructions.

## Phase 1.2 plan for verifying the development connection

**Goal** Verify that the configured development project accepts the publishable
key without reading private records or changing cloud data (ADR-007, ADR-021).

1. Confirm the owner-selected development project and follow the setup steps
   above. Keep project values local. Check that Git ignores .env.local.
2. Add an opt-in `npm run check:supabase` script using Node's environment file
   support and the existing getSupabaseConfig helper. Send a read-only GET to
   the Supabase Data API root (/rest/v1/) with the publishable key in the apikey
   header. Reject redirects, time out after 10 seconds and discard the response
   body. Require a successful OpenAPI response from the intended endpoint.
3. Report only the failure category and HTTP status. Distinguish configuration
   errors, rejected access, unavailable API metadata and network failures.
   If schema metadata is disabled, leave verification pending and keep the
   project's access controls intact.
4. Test success, invalid configuration, access denial, unexpected content and
   timeout with mocked requests. Keep npm test offline. Rerun lint and build
   without credentials, then run the explicit check against development.

Mark 1.2 complete only after the live check passes and the welcome page still
works without credentials. Record the result without project identifiers.
This verifies Data API connectivity only. OAuth, session refresh, migrations,
and two-user row isolation remain separate milestones.
