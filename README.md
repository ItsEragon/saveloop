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

## Project layout

- `src/` contains the App Router, components, shared configuration and libraries.
- `public/brand/` holds the logos and future maskable icons. Next.js serves the
  favicon and Apple touch icon from `src/app/icon.svg` and `src/app/apple-icon.png`.
- `docs/` contains the planning documents and [brand guide](docs/brand/README.md).
- `supabase/migrations/` is reserved for versioned SQL. Automated checks live in `tests/`.

The welcome page follows the device colour scheme. Tailwind v4 provides white
and the custom deep-teal, jade, mint and gold colours in globals.css. DM Sans
is self-hosted via Fontsource so builds and visitors need no font CDN.

## Foundation checklist

- [x] 1.1 Local scaffold, client factories and development checks
- [x] 1.1.1 Brand assets, colour tokens, typography and app icons
- [x] 1.1.2 Repository cleanup and brand asset verification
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
   the Supabase Auth settings endpoint (/auth/v1/settings) with the publishable key in the apikey
   header. Reject redirects, time out after 10 seconds and require HTTP 200
   with a JSON external provider settings object. Never log the payload.
3. Report only the failure category and HTTP status. Distinguish configuration
   errors, rejected access, unexpected responses and network failures.
   Keep access controls intact and leave verification pending on failure.
4. Test success, invalid configuration, access denial, unexpected content and
   timeout with mocked requests. Keep npm test offline. Rerun lint and build
   without credentials, then run the explicit check against development.

Mark 1.2 complete only after the live check passes and the welcome page still
works without credentials. Record the result without project identifiers.
This verifies Auth API connectivity only. Database checks, OAuth, session refresh, migrations,
and two-user row isolation remain separate milestones.
