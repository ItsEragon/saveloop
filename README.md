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
- [x] 1.2 Development Supabase connection
- [ ] 1.3 Google OAuth and session handling
- [ ] 1.4 Schema migrations and indexes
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
