# SaveLoop

SaveLoop tracks money people manually set aside. It never holds or transfers funds.

The [live deployment](https://saveloop.tecknoking.com/) runs on Vercel with the
Supabase project in Mumbai (`ap-south-1`); the older `saveloop-green.vercel.app`
alias remains as a fallback.

## Local development

Use Node.js 24 LTS or newer and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The welcome page works without Supabase credentials.
Set `SAVELOOP_AUTH_ENABLED=true` and `SAVELOOP_APP_ORIGIN=http://localhost:3000` in
`.env.local` to enable sign-in and the authenticated app; with the flag unset or
false, `/` serves the welcome page and app routes redirect there. `.env.example`
shows the placeholders. On Windows, use npm.cmd if PowerShell blocks npm.ps1.

Run `npm test` for offline application tests, `npm run test:db` for the disposable PostgreSQL tests,
`npm run lint` for ESLint and `npm run build` for a production build. Run `npm start` after building.

## Supabase development setup

1. In the [Supabase dashboard](https://supabase.com/dashboard), use a Free
   organization and a dedicated development project. For a new project choose
   `saveloop-dev` in Mumbai (`ap-south-1`). Save the generated database password
   in a password manager. Copy `.env.example` to `.env.local` only if missing.
2. Open Connect. Set `NEXT_PUBLIC_SUPABASE_URL` to the HTTPS project URL and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to its sb_publishable_ key.
   Both values are public in browser builds. Never put a secret or service-role key here.
3. Restart the dev server after editing the file. Rebuild before serving production assets.

The development app callback is `http://localhost:3000/auth/callback`.
Google's redirect URI will be the callback supplied by Supabase, typically
`https://<project-ref>.supabase.co/auth/v1/callback`. Keep the Google client secret in Supabase only.

## Local Google sign-in and beta approval

1. Use a development [Google web client](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
   with origin `http://localhost:3000` and the Supabase callback above. Enable Google
   in Supabase and allow exactly the local app callback. Keep nonce checks on.
2. Run `npm run dev` on port 3000 and visit http://localhost:3000/login. Use the
   same browser and hostname throughout. Supabase pairs a temporary verifier cookie
   with a single-use code (PKCE). Restart sign-in if it expires.
3. A first-time Google account creates a Supabase Auth user but is not authorized
   yet. `/` redirects it to `/pending`, which shows its Supabase user ID and a
   sign-out button. No private tables are readable by that account.
4. The owner approves or revokes that user ID in the Supabase SQL Editor:

   ```sql
   -- Approve after the first Google sign-in
   insert into public.beta_admissions (user_id)
   values ('<supabase-user-uuid>');

   -- Revoke access without deleting saved records
   update public.beta_admissions
   set revoked_at = clock_timestamp()
   where user_id = '<supabase-user-uuid>';

   -- Restore access
   update public.beta_admissions
   set revoked_at = null
   where user_id = '<supabase-user-uuid>';
   ```

   Copy the UUID from `/pending` or from **Authentication -> Users**. UUIDs are
   identifiers, not secrets; never share passwords or tokens in chat.
5. After approval, refreshing `/pending` opens `/` without another Google
   sign-in. Reload keeps the session, and signing out returns to login. Opening
   `/` while signed out requires authentication.
6. Revocation hides all application rows immediately through RLS. The next `/`
   request returns the account to `/pending`; its Supabase Auth session remains
   valid until sign-out or expiry.

If sign-out feels slow, compare the development terminal's `[auth]` duration
with the total POST time for the current page. The former measures the server's Supabase
sign-out step. The latter includes Next.js preparing the login page.
Keep the session check behind `await io()` inside Suspense so Supabase checks
expiry at request time, outside prerendering.

Local verification included a real Google sign-in and sign-out. In one run,
the owner reported 8 ms for the sign-in action and 248 ms for the sign-out
action. These timings exclude the interactive Google flow. Isolated browser
tests with simulated Auth and admission responses cover pending, approved,
revoked, unavailable and signed-out routes. No email allowlist is used; approval
is stored in PostgreSQL (ADR-045).

Authenticated routes are controlled by the explicit `SAVELOOP_AUTH_ENABLED=true`
flag, not `NODE_ENV`. Without it (or without `SAVELOOP_APP_ORIGIN`), production
serves the welcome page and protected routes redirect to `/`. Supabase can still
create Auth users; only database admission and RLS authorize application records.
OAuth redirects use the configured `SAVELOOP_APP_ORIGIN`; request host headers are
never used to build redirect destinations (ADR-048).

## Architecture

The App Router renders the welcome page as a Server Component. Brand metadata
lives in `src/config/app.js`. Tailwind v4 runs through Turbopack.

Under `src/lib/supabase`, import createClient from client.js for browser use or
await createClient from server.js inside a cookie-writable Server Action or
Route Handler. Configuration is checked only when creating a client.
Proxy refreshes cookies. Protected pages verify the user with Supabase Auth and
call the security-invoker `public.is_admitted()` function. Database RLS enforces
which rows each authenticated user can access.

See [requirements](docs/PRD.md), [architecture](docs/ARCHITECTURE.md) and
[decisions](docs/DECISIONS.md) (ADR-004 through ADR-010, ADR-021, ADR-045, ADR-047/048, ADR-050/051 and ADR-052–069) and the [operations runbook](docs/OPERATIONS.md).

## Project layout

- `src/` contains the App Router, components, shared configuration and libraries.
- `public/brand/saveloop/` holds the finalized Glass Loop logos, favicons, Apple touch
  icon and PWA maskable icons served under `/brand/saveloop/`. Browser icons and the
  manifest are declared centrally in `src/app/layout.js` and `src/app/manifest.js`.
- `docs/` contains the planning documents and the [brand integration brief](docs/SAVELOOP-BRAND.md).
- `supabase/migrations/` contains versioned SQL. Automated checks live in `tests/`.

The welcome page follows the device colour scheme. Tailwind v4 provides white
and the custom deep-teal, jade, mint and gold colours in globals.css. DM Sans
is self-hosted via Fontsource so builds and visitors need no font CDN.

Liquid glass surfaces use Liqui's MIT-licensed `@liqui-design/glass` kernel and
Base UI Tabs (`@base-ui/react`), wrapped in plain JavaScript components under
`src/components/ui/` (`BrandLogo`, `GlassSurface`, `GlassPill`, `GlassTabs`, `glassStyles`).
`globals.css` maps Liqui's `--lq-*` tokens to SaveLoop's light and dark palette
(`prefers-color-scheme`) and provides `.app-ambient`, a fixed single-hue teal
studio-light gradient with fine grain so glass has tone and edges to refract.
The Pending/Saved/All filter (Pending selected by default) is a Base UI tablist whose active lens is a Liqui
glass capsule travelling on `translate` only (260 ms shared ease-out, disabled
under reduced motion). Cards, dialogs (same glass recipe, showing the dimmed
page through), auth/privacy screens, secondary/back buttons (header actions,
Reset trigger, dialog cancel, Go to the grid, Try again, Back to SaveLoop) and
the filter use glass. Destructive confirm buttons (Reset challenge, Undo saving)
are red-tinted liquid glass pills driven by Apple's dynamic `systemRed` token
(`#FF383C` light / `#FF4245` dark) with a deeper lower gradient stop for
white-label contrast; positive primaries (Create challenge, Mark as saved,
Continue with Google) stay solid jade/white and form inputs stay solid native
controls. Chromium renders live backdrop refraction; Safari and Firefox
use Liqui's frosted fallback. Corner radii use theme tokens instead of raw
`rounded-*` utilities: `rounded-surface` (24px glass surfaces), `rounded-inset`
(16px fields/inset tiles/alerts/tooltips), `rounded-compact` (12px nested option rows
and compact controls), `rounded-pill` (full pills/circles); Liqui's numeric radius
props read the matching `radii` constants in `src/config/radius.js` (ADR-059).
Icon-pack glyphs were evaluated and removed from the filter tabs after visual review,
so no icon-pack assets are vendored (ADR-051).

## Database development

Run `npm run test:db` from the repository root with PostgreSQL 16 installed.
The runner uses the Windows PostgreSQL 16 bin directory or binaries on PATH.
To override discovery set `PG_BIN` to the directory containing initdb, pg_ctl
and psql. Use a regular user account. No hosted credentials are required.

The [test runner](scripts/check-db.js) starts a temporary password-protected
PostgreSQL cluster on a free loopback port, verifies the data directory, and
applies the migrations in filename order to two empty databases. It prints
query plans and stops and removes its own cluster. The [fixtures](tests/db/fixture.sql)
stand in for Supabase Auth and set a local `auth.uid()` claim stand-in. Never run
fixture or [test SQL](tests/db/schema.sql) against a shared database. Tests include
account deletion, schema constraints, role-based RLS checks in
[tests/db/rls.sql](tests/db/rls.sql), command contract checks in
[tests/db/commands.sql](tests/db/commands.sql) and a two-connection same-slot race.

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
- The initial migration enables RLS and revokes all application-role access.
  Phase 1.5 adds approved-user reads through the admission migration below.
  Phase 1.6 adds controlled write RPCs for revision checks, atomic save and
  exact-entry undo. Direct table writes remain revoked.

Local PostgreSQL 16.15 passed both clean installations and the constraint,
role and cascade checks. The history query used its composite index. The
five-row challenge fixture used a sequential scan. These plans describe only
the local fixture.

### Phase 1.5 beta admission and read-only RLS

The [admission migration](supabase/migrations/20261228000200_beta_admission_rls.sql)
adds the following:

- `public.beta_admissions`: `user_id` PK/FK to `auth.users(id)` with cascade,
  `admitted_at`, optional `revoked_at` constrained to be at or after admission.
  It stores status only, not an email or display name.
- A self-only SELECT policy on `beta_admissions`: authenticated users can see
  only their own admission row, never the list of other users.
- `public.is_admitted()`: a stable, security-invoker SQL function with
  `search_path = ''`. It checks `auth.uid()` against an active admission row.
  Execute is granted only to `authenticated`; anonymous callers are denied.
- `private.admission_events`: an RLS-enabled audit table with no client grants or
  policies. A trigger records `approved`, `revoked` and `reapproved` events with
  timestamp and database role. The app roles cannot access the `private` schema.
- SELECT-only grants and own-row policies on `profiles`, `challenges` and
  `savings_entries`. Entries require ownership of their parent challenge.
  Authenticated users have no INSERT, UPDATE or DELETE grants; those mutations
  are reserved for the controlled commands in Phase 1.6.

The new `supabase/migrations/20261228000200_beta_admission_rls.sql` file is additive;
the existing migration is unchanged. Our local tests cover approved A/B tenants,
unapproved and revoked users, guessed IDs, anonymous denial, attempted writes,
audit events, admission cascade and the standard schema checks.

The local PostgreSQL suite passed on both fresh databases. The development
Supabase project received migration `20261228000200` on 2026-12-28; local and
hosted histories matched and a follow-up dry run reported up to date. The hosted
catalog showed four public tables with RLS and one policy each, plus the private
audit table with RLS and no policies. Anonymous Data API reads of all four public
tables and the anonymous `is_admitted` RPC returned HTTP 401 with SQLSTATE 42501.

Live two-account API verification also passed using two approved Google accounts
and marked temporary rows. Each account saw only its own admission row, profile,
challenge and savings entry; guessed IDs returned no rows. Direct insert, update
and delete attempts returned HTTP 403 with no data changed. Revoking account B
removed its reads while account A remained unaffected; re-approving B restored
its access. All temporary challenges, entries and profiles were removed
afterwards (zero remained). The test accounts remain approved and the private
audit table retains the approval, revocation and re-approval events.

### Phase 1.6 atomic commands

The [command migration](supabase/migrations/20261228000300_atomic_savings_commands.sql)
adds three narrow write RPCs while direct `INSERT`, `UPDATE` and `DELETE` grants stay
revoked. Each is `security definer` because callers still have no table write grants;
each uses `set search_path = ''`, explicitly checks `auth.uid()` and active
`beta_admissions`, checks ownership through the challenge, and has EXECUTE revoked
from `PUBLIC`/`anon` and granted only to `authenticated`.

| RPC | Behaviour |
| --- | --- |
| `create_initial_challenge(p_name, p_currency, p_timezone, p_start_date, p_origin_key)` | Validates inputs, inserts a standard 365-slot challenge with server-fixed terms and computes `end_date = start_date + 364`. Repeating the same user + origin key returns the existing challenge without changing it. On first creation it also upserts the caller's profile currency/timezone. Returns the challenge fields as JSON. |
| `record_savings_entry(p_challenge_id, p_slot_number, p_expected_revision)` | Locks the owned challenge row `FOR UPDATE`, validates the slot, returns existing entries as `already_recorded` even for a stale retry, returns `conflict` for stale changed state, `archived` or `not_started` when applicable, and only then inserts. The existing entry trigger derives the amount and challenge-local date; the function increments `revision` once. Returns `{status, challenge_revision, entry}`. |
| `undo_savings_entry(p_challenge_id, p_entry_id, p_expected_revision)` | Locks the owned challenge, targets only the exact entry ID under that challenge, returns `already_undone` for an absent ID, `conflict` for a stale revision, and otherwise deletes only that row and increments revision once. Never removes a newer replacement entry. |

The lock serializes concurrent saves and undos for one challenge without locking
other users. `invalid input` uses SQLSTATE `22023`; unapproved callers get `42501`.

Local verification passed on both fresh databases: idempotent challenge/profile
creation, invalid inputs, duplicate slot, stale revision, future/archived rejection,
exact-entry undo, stale undo after re-save, already-undone retries, cross-tenant and
unapproved/anonymous denial, function privilege and `search_path` checks. A separate
two-connection race test verified that only one of two simultaneous records of slot 7
returns `recorded`; the other returns `already_recorded`, with one entry and revision 1.

The development Supabase project received migration `20261228000300` on 2026-12-28;
migration histories matched and the follow-up dry run reported up to date. Hosted
catalog checks showed all three command functions are `security definer` with
`search_path=""`, EXECUTE granted to `authenticated` only and denied to `anon`;
direct table writes remain revoked. Anonymous RPC calls were rejected. A live
two-account RPC test then verified idempotent challenge creation and profile
preferences, record/duplicate/conflict/invalid-input responses, exact-entry undo,
old-entry undo after re-save, cross-tenant `not_found` results, direct table insert
denial, and revoked-account denial with no state change. Restoring admission allowed
commands again. All temporary challenges, entries and profiles were removed
afterwards (0 remained); the two test accounts remain approved and the audit table
retains the test revocation/re-approval events.

### Phase 2 core MVP UI (local development)

The authenticated app now has four main routes:

| Route | Behaviour |
| --- | --- |
| `/setup` | First-login form for name, currency (INR/USD/EUR/GBP), start date (defaults to today in the selected time zone, refreshes across midnight while open; past dates are disabled and rejected server-side) and searchable time zone. Previews the target (`₹66,795` equivalent) before creating the standard 365-slot challenge via `create_initial_challenge`. |
| `/` | Authenticated home when `SAVELOOP_AUTH_ENABLED=true` (public welcome when disabled). Dashboard summary (progress ring, milestone track, next milestone, streak stats, saved/target/remaining and status), filterable slot grid, confirmation dialogs for **Mark as saved** and **Undo saving**. Account email/sign-out live in the avatar menu and time zone in the challenge header. Redirects to `/setup` when no active challenge exists; anonymous visitors redirect to `/login`; pending accounts redirect to `/pending`. When zero entries exist, an action deletes the empty challenge. |
| `/history` | Newest-first saved entries with exact-entry undo and a calm empty state. |
| `/reports` | Insights derived from canonical entries: custom glass progress chart with `7D / 15D / 1M / 3M / 6M / All` range, linear pace comparison, calendar period report (`Day / Week / Month / Quarter / Year`) with previous/next navigation, and authenticated CSV export at `/reports/export`. |

Old `/app`, `/app/setup` and `/app/history` URLs redirect to `/`, `/setup` and
`/history`. Server Components read through the cookie-scoped Supabase client, so RLS
applies. Create/reset Server Actions in `src/app/actions.js` validate hidden form
fields, check session and admission, call the Phase 1.6 RPCs and revalidate `/`
plus `/history` and `/reports`; record/undo call `createActionClient()` and rely on the
security-definer savings RPCs for session, admission and ownership checks (42501/401
redirects to `/pending`, which sends anonymous sessions to `/login`). No UI state
reports a save until the database response arrives. Record/undo revalidation is scheduled
after the response (`after()`), the dialog closes on the confirmed write, and the client
calls `router.refresh()` in the background to reload server data; lightweight `[timing]`
logs report RPC, auth/admission and query durations. Page auth and admission checks run in
parallel, and dashboard/history load challenge plus entries in one embedded query
(ADR-052). The client only handles grid filters, dialogs, form state and pending labels.

Reusable form components in `src/components/ui/fields.js` wrap native text inputs
with consistent labels, hints, error linkage and dark-mode styling. The Currency and
Time zone fields both use the reusable searchable combobox (`SearchableSelect`) so
dropdown surfaces, highlights, chevrons and the themed `.app-scrollbar` match in light
and dark mode. Currency options show the code and formatted unit; timezone options
show `Zone (GMT offset)`, filter by city, region, offset or aliases such as `In` →
`Asia/Kolkata (GMT+5:30)`, and support arrow keys, Enter, Escape and click-outside.
Start date uses a themed `DatePicker` calendar with past days disabled (minimum is
today in the selected time zone), keyboard navigation, and a hidden `YYYY-MM-DD` input.
`SetupForm` re-checks the local date every 30 seconds and when the tab regains focus or
visibility, so the picker, disabled days, default start date and "Runs …" preview roll
over at midnight in the selected time zone. The default follows today until the user
picks a date; a chosen date is kept unless today passes it. Changing Time zone runs the
same check immediately. `validateChallengeSetup` rejects a past start date server-side.
Currency formatting uses deterministic locales per supported currency to avoid
server/client hydration mismatches, and date-only values are formatted in UTC.

Verified locally on 2026-12-28 with 26 offline tests, two fresh disposable PostgreSQL
databases (schema, RLS, commands and the concurrent same-slot race), lint and a
production build. A real Chrome run on the development Supabase project using the
second test account covered: setup defaults and preview, inline validation error,
searchable timezone selection (Dubai by city, Kolkata by `In`), challenge creation,
365 pending slots, Escape-cancel dialog, All/Pending/Saved filters, record slot 37
and slot 1 (`$38` total, 2/365), cancel/confirm undo leaving the other entry intact,
reload persistence, mobile 5-column and desktop 10-column layouts in light/dark,
keyboard dialog focus/close, history reload and undo, and empty-state return to the
grid. Temporary challenge/profile/entry rows were removed afterwards (0 remained);
the temporary browser window was kept open for further testing. Production still
serves the welcome page until Phase 3 deployment.

### Phase 4 insights (local implementation, testing deferred)

`/reports` is served from the existing bounded challenge+entries query with no schema
change, projection or cache. Pure helpers in `src/lib/savings/reports.js` derive
day/week (Monday–Sunday)/month/quarter/year periods in challenge-local date strings,
period totals, entry counts, unique saving days, averages, linear pace and required
daily savings. The custom SVG `ProgressChart` sits in the existing glass surface:
`All` shows cumulative savings against a dashed linear pace line; shorter ranges show
cumulative savings inside the window with a clear window total. Touch, mouse and
keyboard inspection share one tooltip; line/area draw-in respects reduced motion.
Report range, calendar period and the home slot filter all share `GlassTabs` (Base UI
Tabs + the travelling Liqui glass indicator): range and period use link mode for
URL-driven navigation, counts stay optional, and labels share equal-width slots. Every
tab group uses the same full-slot pill glass lens with 3px track padding, so the lens
corners stay concentric with the outer pill and match the home dashboard filter.
Calendar period navigation is URL-driven (`period`, `anchor`, `range`) so refresh and
back navigation keep state. `/reports/export` returns the selected period's canonical
entries as CSV with RLS-scoped auth and `private, no-store`; amounts are exact decimal
strings, not floating-point math. Verified with lint, 53 Node tests (16 new reporting
tests covering period boundaries, partial periods, averages, pace, chart series, undo
recalculation and CSV parity) and a production build, plus a synthetic visual pass at
desktop, 390px and 320px in light/dark. Signed-in browser click-through and physical
iPhone interaction checks remain.

### Phase 5 gamification (local): streaks, milestones and budget planner

`src/lib/savings/activity.js` derives streaks and the calendar heatmap directly
from canonical entries. A saving day is any challenge-local date with at least one
entry; duplicate deposits count once. Current streak counts consecutive saving days
ending today, or yesterday while today is open; longest streak preserves the best
run and undo recalculates both. Entries outside the challenge or after today are
ignored. No streak freeze is added in this slice (PRD defers it; the no-penalty
current/longest rules keep missed days calm). `/reports` now shows an Activity card
with current/longest streak stats and a month heatmap with URL-driven month
navigation (`month=YYYY-MM`), exact accessible cell labels, a single-accent
five-level scale, shared glass circle arrows and a two-column desktop/tablet layout.
Verified with 7 new activity tests (60 total), lint/build and responsive checks at
320/390/640/768/1024/1280/1440px in light/dark.

Phase 5 slice 2 adds live-derived milestones and a budget planner. `milestones.js`
defines eight versioned milestones (first saving, 10 entries, 7-day streak, slots
301–365, and 25/50/75/100% of target); earned dates are derived chronologically from
canonical entries, undo revokes them naturally, and no popup or persistence table is
added yet. `suggestions.js` parses budget input exactly to minor units and greedily
suggests distinct pending slots in descending amount order without auto-saving; the
Next saving card shows up to 12 chips plus a “+N more slots” total and calm empty/error
states. Both cards live on `/reports` using the shared glass surface, inset tiles,
radius tokens and input field styling. Verified with 11 additional tests (71 total),
lint/build and responsive checks at 320/390/640/768/1024/1280/1440px in light/dark
including exact-fit, no-fit, invalid and large-budget planner states.

### Account avatar menu and display name

The header's top-right account entry is a 44px circular avatar button (initial
from the saved display name or Google name, or a generic person icon) that opens a
Base UI Menu glass popover with the name, email, **Account settings** link and
**Sign out**. The standalone Sign out pill and footer Account link were removed;
the single avatar entry replaces them on mobile and desktop.

Display name is optional and non-unique: `profiles.display_name` wins, then Google
`given_name` or the first word of `full_name`/`name`. The Dashboard eyebrow greets
with **Welcome back, {name}** when available, falling back to **Savings challenge**.
Account settings has a Profile card with the email and a display-name form; saving
calls `update_profile_display_name(text)` (migration `20261229000200`, applied to
Mumbai), which normalizes whitespace, allows clearing, caps at 80 characters and
keeps direct table writes revoked. Unique usernames were intentionally skipped for
this private tracker.

Verified with 4 new account helper tests (80 total), lint/build, disposable
PostgreSQL account tests and a hosted rolled-back RPC check. Temporary previews
(removed) checked avatar menu, profile card, menu open/close, keyboard arrows and
Escape focus return, and widths 320/390/768/1024/1280/1440px in light/dark with no
overflow; menu items and trigger are 44px, menu stays inside the viewport at 320px,
footer no longer has the hidden Account link. Signed-in browser check of saving a
display name and the Dashboard greeting remains manual.

### Small polish and operational hardening

- `/pending` now includes a **Copy account ID** button (`CopyIdButton`, clipboard API with failure fallback and live status) so approval requests are easier to send over Telegram.
- `/support` FAQ adds iOS Safari / Android Chrome Add-to-Home-Screen instructions.
- Dashboard shows a **Scheduled challenge started** prompt (with **Make active**) when a future challenge reaches its start date and the current active challenge is completed or past-due.
- `/challenges` can **Archive** completed challenges and **Unarchive** them (`set_challenge_archived` RPC, migration `20261229000600`); archiving the active challenge falls back to the newest non-archived challenge. A per-user trigger caps challenges at 50 (aligned with backup restore limits); the creation action shows a clear limit message.
- `docs/OPERATIONS.md` records the pre-beta checklist, rate-limit/abuse review, logging/monitoring/cost checks and read-only operational queries.
- Verification: 87 Node tests (archive behavior covered in `tests/db/archive.sql` on both disposable databases, including cross-tenant denial, statuses, cap trigger and metadata), lint/build pass; migration `20261229000600` applied to Mumbai. Temporary preview checks covered the 0% track label, archive buttons, scheduled-challenge prompt and Copy ID at 320/390/768/1024/1280/1440px light/dark; live signed-in checks remain manual.

### Phase 6 PWA slice 1: installable shell and offline fallback

The manifest now includes a stable `id: "/"`, language/direction and the existing
192/512 any + maskable icons. `layout.js` adds `appleWebApp` metadata, `viewportFit:
cover` and light/dark `themeColor` values. `public/sw.js` precaches only
`/offline.html`, the manifest, logo SVGs and app icons; it caches `/_next/static/*`
only when the response is immutable, caches public brand assets, and never caches
navigation HTML, authenticated pages, API responses or cross-origin/Supabase
requests. Navigation stays network-first with a cached offline fallback.
`ServiceWorkerRegistrar` registers `/sw.js` in secure contexts. `public/offline.html`
is a branded light/dark fallback explaining that SaveLoop needs a connection and
nothing was changed; there are no offline writes or queued saves. Verified with 2
PWA asset/manifest tests (73 total), lint/build, and a production `next start`
browser run: manifest served as `application/manifest+json`, service worker active
and controlling, cache entries contained only static assets (no `/login`, `/`,
`/privacy`, `/reports`, `/history` or API paths), online navigation still hit the
app, and stopping the server made `/reports` render the offline page with cached
logos. The offline page itself was also checked at 320/390/768/1024/1280/1440px in
light/dark (card fits, 48px retry target, logo loads, no overflow). On the deployed
HTTPS origin the owner installed SaveLoop on a physical iPhone 16 from Safari
(Share → Add to Home Screen), launched it standalone from the Home Screen and
confirmed the branded offline fallback appears in Airplane Mode. Chrome on iOS does
not offer standalone PWA installation; Safari is the iPhone install path.

### Phase 6 account data controls (slice 2): backup, restore and deletion grace

`/settings` (Account settings, opened from the account avatar menu in the header) provides
self-service controls:

- **Download backup**: `/settings/export` downloads a versioned JSON document
  (`saveloop-backup` v2) containing the profile preferences, every challenge and all
  entries with their original `saved_on`/`created_at` timestamps plus the active
  challenge selection. Legacy v1 single-challenge backups remain accepted on restore.
- **Restore**: upload that JSON on `/settings` or via the setup link when the signed-in
  account has no challenges. Restore only works into an empty account and never merges
  or overwrites existing data. `restore_savings_backup(jsonb)` validates the
  format/templates/slots/amounts/timestamps and atomically creates the profile,
  challenges, active selection and entries through a restore-only trigger mode; direct
  table writes stay revoked. Historical saving dates and timestamps are preserved so
  reports, streaks and milestones stay accurate.
- **Delete account**: `request_account_deletion()` schedules deletion 30 days later
  and signs the browser out with a login notice. Signing in during the grace period
  still shows all progress, with a scheduled-deletion notice on Dashboard, Setup and
  Account settings and an explicit **Keep my account** button (`cancel_account_deletion`)
  so signing in to export a backup does not silently cancel deletion. After 30 days
  `private.purge_due_account_deletions()` removes the auth user, cascading profiles,
  challenges, entries, admissions and the pending request; private `account_events`
  retain only the random account ID, action and timestamp.
- **Inactive empty-account cleanup**: `private.purge_inactive_empty_accounts()` removes
  accounts with no challenge and no recent sign-in after 6 months; accounts with
  challenges/savings data are never auto-deleted for inactivity. Accounts already
  scheduled for deletion are excluded from this cleanup.

Migration `20261229000100_backup_restore_account_lifecycle.sql` is applied to Mumbai.
`pg_cron` is enabled with daily job `saveloop-account-cleanup` at 03:15 UTC calling
`private.run_account_cleanup()`. Private tables have RLS and no client grants; the
four new public RPCs are `security definer`, empty `search_path`, EXECUTE limited to
`authenticated`. `privacy` explains the 30-day deletion grace, audit retention and
6-month empty-account cleanup. Local verification: 3 backup-format tests (76 total),
disposable PostgreSQL account tests on both fresh databases, lint and production
build pass. Hosted Mumbai verification confirmed migration/cron metadata and a
rolled-back transaction exercising restore with historical dates, deletion
request/cancel and due purge on the real auth schema. Temporary preview checks covered
`/settings` states (challenge present, empty/restore form, scheduled deletion) and the
History and Settings wide-layout alignment at 320/390/768/1024/1280/1440px in
light/dark. Signed-in
browser click-through for backup download/upload, schedule deletion and Keep my
account remains manual.

### Phase 6 multi-challenge templates and extension

Migration `20261229000300_templates_and_multi_challenge.sql` (applied to Mumbai) adds
fixed challenge templates and multiple challenges:

- **Templates:** 30, 60, 90 and 365 days (`starter_30`, `builder_60`, `stretch_90`,
  `standard`). A template has the same number of slots as days, amounts 1..N in
  currency units, and `end_date = start_date + slots - 1`. Existing 365-slot rows stay
  `standard`. Templates are defined in `src/config/challenges.js` and mirrored by DB
  constraints.
- **Setup / new challenge:** `/setup` and `/challenges/new` show a 4-option Duration
  picker (30 / 60 / 90 / 365 days) with no duration preselected; the Preview card shows
  the target and dates once a duration is chosen. The Name field starts empty and fills
  with the default ("30-Day Savings", "60-Day Savings", "90-Day Savings", "365-Day
  Savings") unless the user edits it.
- **Challenges page:** the avatar menu now links to `/challenges`, grouping In progress,
  Upcoming, Past due, Completed and Archived cards with progress, Set active, Extend,
  Open dashboard, Archive and Delete (empty challenges only) actions. Timeline status
  chips read **In progress**; the selected challenge is shown by its Open dashboard
  action instead of a second status chip.
  `profiles.active_challenge_id` stores the single dashboard-active challenge
  (backfilled for existing challenges); Dashboard, History, Reports and CSV all follow
  it.
- **Starting rules:** `create_challenge` blocks a new challenge while any open
  (not completed/past-due) challenge's end date is on/after the new start date. You can
  schedule a future challenge in advance starting after the open challenge ends.
  Completed-early and past-due challenges do not block a new start. If the previously
  active challenge is completed/past-due, the new challenge becomes active; otherwise
  the current active challenge stays until changed manually.
- **Extension:** `extend_challenge(challenge_id, expected_revision)` moves a challenge
  up the ladder (30→60→90→365) anytime through its last day (`today <= end_date`),
  adds new slots while keeping every existing saved entry/date, updates `end_date`,
  and renames only default template names (custom names are kept). It returns
  `expired` after the last day, `not_extendable` at 365, `conflict` on stale revision.
  The Challenges page keeps the Extend action available while eligible; the Dashboard
  only shows it once Progress is at least 80% (still on/before the last day), so the
  home page stays quiet early in the challenge. Completed/past-due dashboard callouts
  offer **Start another challenge**.
- **Empty cleanup:** `delete_empty_challenge` removes any owned zero-entry challenge
  and falls back the active selection to the latest remaining challenge (or setup).
- **Milestones:** the top-65-slots milestone is hidden for templates under 365 slots;
  target percentages and other milestones remain.
- **Verification:** 3 new/changed backup + template tests (83 total), lint and build
  pass; disposable PostgreSQL suites (`tests/db/templates.sql`) cover template terms,
  creation blocking, completed/past-due starts, extension (default/custom names,
  conflict, expired, custom), set-active ownership, empty deletion/fallback,
  unapproved/anonymous denial, v2 multi-challenge restore and v1 compatibility.
  Hosted Mumbai migration/metadata and rolled-back create/extend/delete/restore v2
  checks passed. Temporary previews (removed) verified template picker switching and
  preview targets, all challenge card groups/actions, extend/delete dialogs, avatar
  menu Challenges entry and widths 320/390/768/1024/1280/1440px in light/dark with no
  overflow. Signed-in live click-through of creating/extending challenges remains
  manual.

### Phase 6 trust pages, Telegram support and enriched login

- Public `/support`: FAQ plus a **Chat on Telegram** button pointing to
  `https://t.me/itseragon` (`target="_blank"`, `rel="noopener noreferrer"`). Copy
  explains Telegram is a separate service, SaveLoop does not store those chats, and
  users should not send passwords or bank details. No feedback table, RPC, email
  provider or migration was added.
- Public `/terms`: plain-language beta terms (manual tracker/no financial advice,
  account and acceptable use, data/export/deletion/inactivity, support via Telegram,
  availability/as-is note). Owner review still recommended; not formal legal advice.
- `/privacy` now covers Telegram support and links Privacy · Terms · Support.
  One shared `AppFooter` (logo, tagline, 44px trust links and
  `© <current year> SaveLoop · Made with ♥ for calmer saving.`) is used at the same
  `max-w-5xl` width on every page — app pages, `/privacy`, `/terms`, `/support`,
  `/login`/pending and the auth-disabled welcome screen. `PublicFooterLinks` is the
  shared trust-link row inside that footer only; the login/welcome cards no longer
  carry separate footer links. The same `AppHeader` (logo + avatar account menu) is
  used on every app page and on `/privacy`, `/terms` and `/support` (`active="public"`),
  so signed-in users get the account menu on legal/support pages too.
- `/login` signed-out view is enriched with a short **How it works** list (choose a
  duration, pick amounts at your pace, see progress), a manual-tracker/private note,
  and trust links; pending/error/signed-in states remain compact. The pending screen
  now points to Support to send the account ID.
- Verification: 2 new public-page tests (85 total), lint and build pass. Temporary
  previews/checks at 320/390/768/1024/1280/1440px in light/dark confirmed no overflow,
  Telegram link attributes, 48px CTA, 44px trust links, FAQ count and login welcome
  content. Temporary preview route removed.

### Phase 7 gamification polish: challenge board, quests and milestone celebrations

- **Template identities:** 30/60/90/365 days carry subtle nicknames (Starter, Builder, Climber,
  Marathon) through `TemplateBadge` (`Starter · 30 days`), while Duration pickers keep the simple
  day labels.
- **Dashboard challenge board:** `ChallengeSummaryCard` replaces the plain summary with a
  `ProgressRing` (% complete), a 25/50/75/100% `MilestoneTrack`, a **Next milestone** callout,
  saved/target totals, slots/amount left and compact current/longest streak stats. Saved slots
  briefly pop with a reduced-motion-aware `saved-slot-pop` animation after a confirmed save.
- **Quest-like challenge cards:** `/challenges` cards use `TemplateBadge`, a small progress ring
  and milestone track, status badges (Completed/Past due highlighted) and the existing
  active/extend/delete actions.
- **Milestone celebrations:** Dashboard shows a glass `MilestoneCelebration` dialog (medal icon,
  “Milestone reached”, one or many milestones, **Keep going**) once for newly achieved milestones.
  Acknowledgement persists in `public.milestone_acknowledgements` via migration
  `20261229000500` (applied to Mumbai): primary key per challenge+milestone, RLS select-own policy,
  SELECT-only grants for authenticated and a narrow `acknowledge_milestones(uuid, text[])` RPC
  (security definer, empty search_path, active admission + challenge ownership, duplicate-safe).
  Deleting a challenge or account cascades acknowledgements; undo/re-earned milestones remain
  acknowledged once seen.
- **Login preview:** the signed-out welcome replaces feature bullets with a small 30-day challenge
  preview (Starter badge, `7 / 30 saved`, mini slot grid) and “Pick a challenge. Save at your
  pace.”, keeping the single manual-tracker note and trust links in the shared footer.
- **Verification:** 87 Node tests (nicknames, next/unacknowledged milestone helpers), lint and
  build pass; disposable PostgreSQL `tests/db/milestones.sql` covers own-only reads,
  duplicate-safe acknowledgements, cross-tenant `not_found`, invalid keys, unapproved/anonymous
  denial, direct-write denial, cascade and function/RLS grants; migration applied to Mumbai with
  metadata/rolled-back hosted RPC checks. Temporary preview (removed) checked Dashboard summary,
  quest cards, login preview and celebration dialog at 320/390/768/1024/1280/1440px light/dark
  with no overflow, 44px controls and 48px dialog action. Signed-in live click-through of a newly
  achieved milestone remains manual.

### Phase 3 deployment and MVP polish

Live deployment (2026-12-29): `https://saveloop.tecknoking.com` on Vercel
Production (Functions in Mumbai, `bom1`) with Supabase `saveloop-dev` in Mumbai
(`ap-south-1`). The custom subdomain uses a Hostinger CNAME (`saveloop` →
`4f2e53e15d7608f8.vercel-dns-017.com`), `SAVELOOP_APP_ORIGIN` is the custom
origin, and Supabase Site URL + Redirect URLs include
`https://saveloop.tecknoking.com/auth/callback` alongside the localhost callback.
The earlier Ireland project was deleted after the fresh project was verified
(ADR-053). `saveloop-green.vercel.app` remains as a fallback alias.

Hosted RLS gate status on Mumbai (2026-12-29): local and remote migration histories
match (`20261228000100`–`20261228000400`). Read-only catalog inspection showed RLS
enabled on all four public tables with one SELECT policy each, the private audit
table with RLS and no policies, no anon table access, no direct authenticated table
writes, and the four command RPCs as `security definer` with `search_path=""` and
EXECUTE granted only to `authenticated` (`is_admitted` remains security invoker).
Anonymous Data API reads of all four public tables and the `is_admitted` RPC
returned HTTP 401 with SQLSTATE 42501.

Two-account isolation then passed with two approved Google accounts (owner plus a
second test account), each signed in and owning a profile, challenge and entries.
Hosted database role/claims simulation as `authenticated` in rolled-back
transactions confirmed that each user sees only their own admission, profile,
challenge and entries; explicit requests for the other user's IDs, challenge and
entries return zero rows; direct `INSERT`, `UPDATE` and `DELETE` attempts are denied;
and cross-tenant `record_savings_entry`, `undo_savings_entry` and
`reset_empty_initial_challenge` return `not_found`. The rolled-back checks left both
accounts' data unchanged. Remaining Phase 3 launch gates: backup → disposable-project
restore drill, account deletion cascade drill and authenticated iPhone flow.

Prepared in code:

- `SAVELOOP_AUTH_ENABLED` and `SAVELOOP_APP_ORIGIN` replace all `NODE_ENV` checks in
  pages, proxy, actions and the OAuth callback. Both are server-only env vars.
- `signIn` and the callback build redirect destinations from `SAVELOOP_APP_ORIGIN`,
  rejecting missing/non-HTTPS origins (loopback HTTP allowed) and keeping the fixed
  `/auth/callback` path; request host headers are not trusted.
- `/privacy` provides the manual-tracker/privacy notice; app pages include a footer
  notice and link, and the welcome page links to it. No analytics/trackers exist.
- Mobile form fixes: shared fields use `w-full min-w-0 max-w-full`; Currency, Time
  zone and Start date use shared custom controls (`SearchableSelect`, themed
  `DatePicker`) with consistent dark/light surfaces, themed scrollbar and jade/mint
  highlights. Start date defaults to today in the chosen time zone, disables past
  days and is validated server-side. Verified field widths at 320px/390px and the
  picker/dropdown interactions locally; recheck on the physical iPhone after deployment.
- Glass control layout fixes: `GlassPill` inner content now stretches with stretched pills, so dialog buttons are centered and the entire visible pill is clickable. Mobile section navigation uses the shared full-width `GlassTabs` bar (matching the home filter lens) beneath the logo/sign-out row; tab labels and counts share a text baseline. Report `Export CSV` sits with the period prev/next arrows (stacked below `md`, inline at `md+`); Record/Undo/Reset dialogs share `DialogActions` with side-by-side equal-width buttons on mobile and right-aligned actions on wider screens; History Undo buttons are explicitly flex-centered. All standalone glass-pill actions (Sign out, desktop section links, Reset trigger, Export CSV, Try again, Go to the grid, Privacy back) share `glassPillButtonClass`: 44px min-height, 20px horizontal padding and 14px labels. The glass pill radius was restored to Liqui's original numeric `999` and the CSS pill token to `calc(infinity * 1px)` so the home lens is pixel-identical to the previous version. Verified at 320/390/640/768/1024/1280/1440px in light/dark; the mandatory responsive UI rule is recorded in `AGENTS.md`.
- Motion polish: shared `--ease-ios` curve, native dialog open/close via `dialog` +
  `@starting-style`, popover fade-rise, calendar month slide, notice fade and subtle
  press-scale feedback on controls. The progress bar animates `transform: scaleX`
  instead of width, `prefers-reduced-motion` disables the motion, and money/count
  figures use `tabular-nums` with slot numbers at an 11px minimum.
- Loading polish: app pages render `AppHeader` and `AppFooter` immediately outside
  Suspense and stream the dynamic content behind a layout-matching skeleton instead of
  a blank “Checking your access…” screen. `/login` and `/pending` use a branded
  `AuthSkeleton` instead of plain centered “Checking your session…” text.
- Route collapse: authenticated home is `/` (signed in → dashboard, no challenge →
  `/setup`, pending → `/pending`, anonymous → `/login`; auth disabled → welcome).
  Setup is `/setup`, history is `/history`; old `/app*` URLs redirect. This keeps URLs
  short for a single-dashboard app and avoids the extra `/app` segment.
- Liquid glass UI: Liqui `@liqui-design/glass` surfaces plus a Base UI filter tablist
  with a travelling glass lens, mapped to SaveLoop's palette for light/dark and backed
  by a quiet single-hue studio-light `.app-ambient` with fine grain. Glass covers cards,
  dialogs (same card recipe over a lighter scrim), auth/privacy screens, header/secondary/
  back CTAs (including Go to the grid, Try again and Back to SaveLoop) and the filter;
  destructive confirm buttons (Reset challenge, Undo saving) are red-tinted glass pills
  driven by Apple `systemRed` (`#FF383C` light / `#FF4245` dark), while positive primary
  buttons and form fields stay solid. Text-only filter labels/counts replaced the
  short-lived icon-pack glyphs. Chrome checks at 1440/1965, 390 and 320px covered
  light/dark, no overflow or clipped tab text, 44px header pills, keyboard arrow
  activation, focus rings, reduced motion, danger-button hover contrast, dialogs and
  unchanged save/undo/history/reset actions.
- Branding and install assets: Glass Loop logos (`BrandLogo` light/dark
  horizontal + stacked variants), header/auth/loading/privacy/footer placement,
  favicon/Apple touch icon metadata, and a minimal PWA manifest
  (`src/app/manifest.js`) using the Mumbai project assets under
  `/brand/saveloop/`. Phase 6 adds the service worker and offline fallback.
- Save-path performance: record/undo RPCs are the only foreground Supabase call;
  revalidation runs in `after()` and dialogs call `router.refresh()` after closing,
  with `[timing]` logs for RPC/auth/query duration. Owner logs on local dev showed
  warm save RPCs of 73–178 ms and dialog POSTs of 87–191 ms (ADR-052).
- [Reset migration](supabase/migrations/20261228000400_reset_empty_initial_challenge.sql)
  adds `reset_empty_initial_challenge(p_challenge_id, p_expected_revision)`: owner +
  active admission + row lock + revision match + zero entries required; only the
  `initial` challenge is eligible. The dashboard shows a **Reset challenge** dialog
  only when zero entries exist. Once any entry exists, challenge terms remain
  immutable; multiple/additional challenges remain deferred.
- Local verification:
  - Flag disabled: `/` and `/privacy` return 200; `/login`, `/pending`, `/setup`,
    `/history` and `/auth/callback` redirect to `/`.
  - Flag enabled with `SAVELOOP_APP_ORIGIN=http://localhost:3000`: `/` and the
    protected routes reach `/login` in Chrome, `/login` shows Google sign-in,
    `/privacy` is public, and `/auth/callback?error=access_denied` returns 303 to
    `http://localhost:3000/login?error=cancelled` with no-store/referrer headers.
  - `npm test` 31/31, `npm run test:db` on both fresh databases, lint and both
    production builds passed. Disposable reset SQL tests cover reset success, stale
    revision conflict, non-empty refusal, cross-tenant not_found, non-initial refusal,
    unapproved/anonymous denial and definer/search-path/execute metadata.
  - Chrome on the local test account verified the reset dialog cancel/confirm flow,
    redirect to `/setup`, cleanup with zero leftover rows, consistent field widths,
    old `/app*` redirects, dashboard at `/`, `/history` links, Privacy → Back returning
    directly to `/`, and anonymous `/login` without bare checking text.
  - Migration `20261228000400` was applied to the development Supabase project;
    history matches and `reset_empty_initial_challenge` is security definer with
    `search_path=""` and EXECUTE only for `authenticated`.

#### Vercel environment variables

Add these in Vercel → Project Settings → Environment Variables for **Production**
(and Preview if desired), then trigger a new deployment because `NEXT_PUBLIC_*`
values are embedded at build time:

| Variable | Production value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | development Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publishable key (`sb_publishable_...`) |
| `SAVELOOP_AUTH_ENABLED` | `true` |
| `SAVELOOP_APP_ORIGIN` | `https://saveloop.tecknoking.com` |

Never add a secret/service-role key, database password, or `SAVELOOP_DEV_EMAILS`.
When changing the production domain, update `SAVELOOP_APP_ORIGIN`, Supabase URL
Configuration and Google OAuth together, then redeploy.

#### Supabase and Google OAuth for the live origin

1. Supabase → Authentication → URL Configuration: Site URL is
   `https://saveloop.tecknoking.com`; add
   `https://saveloop.tecknoking.com/auth/callback` as a redirect URL and keep
   `http://localhost:3000/auth/callback` for local development. The old
   `https://saveloop-green.vercel.app/auth/callback` entry can be removed once the
   alias is retired.
2. Google Cloud → Auth Platform → Clients → the SaveLoop web client: add
   `https://saveloop.tecknoking.com` (and keep `https://saveloop-green.vercel.app`
   while the alias is in use) to **Authorized JavaScript origins**. The authorized
   redirect URI remains the Supabase callback
   (`https://<project-ref>.supabase.co/auth/v1/callback`). While the consent screen
   is in Testing, test accounts must remain listed.
3. Redeploy Vercel after saving env vars. Open the live URL and verify `/` redirects
   to `/login` while signed out, Google sign-in reaches `/pending` or `/`, and
   `/privacy` loads.
   The two approved test accounts should work; any new account needs owner approval
   in `beta_admissions` as before.

#### Data safety before inviting friends

Users now have self-service **Account settings** controls at `/settings`, opened from
the avatar menu in the header: update a display name, download a JSON backup, restore
it into an empty account, or request deletion with a 30-day **Keep my account** grace
period. Owner-operated database backup/restore remains a
separate full-project recovery operation; never expose destructive database restore
in the app. User restore uses only the user's own JSON backup file.

1. **Test cross-device persistence:** use the same approved account on iPhone and
   Windows, reload both, save and undo an entry, and confirm totals match.
2. **Backup before any risky change:** create a `backups/` folder (Git-ignored via
   `.gitignore`). From the repository root, with Supabase CLI logged in and linked, run
   a dry run first, then a data dump (enter the database password at the prompt; never
   save it in shell history):

   ```sh
   npx supabase db dump --remote --data-only --dry-run
   npx supabase db dump --remote --data-only --file backups/saveloop-data-<date>.sql
   ```

   This app-table dump is **not a complete Auth restore**: Google/Supabase Auth
   identities live in `auth.users` and may require the provider backup or dashboard
   Auth export available on your plan. Check the Supabase dashboard backup/restore
   features for your current project and plan; do not assume automatic backups exist.
   Store dumps encrypted/private, never in Git or chat.
3. **Restore drill:** restore the full data dump into a separate disposable Supabase
   project (never over live data) and verify `profiles`, `challenges`, `savings_entries`,
   `beta_admissions` counts/ownership and that RLS still blocks another user. Only
   then treat the operator backup as recoverable; this is separate from a user's
   JSON backup restore into an empty account. The account deletion cascade drill was
   completed on Mumbai (deleting a test user removed its profile, challenge, entries
   and admission while retaining private audit rows), and self-service scheduled
   deletion/purge is covered by the new account tests and hosted rollback check.
4. **Privacy/support:** confirm the `/privacy` notice, feedback/support contact and
   monitoring/error logs are adequate for the invited cohort. Public terms and
   broader beta onboarding remain for a later release.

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
   After Phase 1.5 expect four public tables with RLS and one policy each, the
   private audit table with RLS and no policies, and SELECT-only access for
   authenticated users. For Phase 1.6 also run
   `npx supabase db query --remote --read-only --file tests/db/inspect-commands.sql`
   and expect the write command functions (including
   `reset_empty_initial_challenge`) to be `security definer` with a `search_path`
   config and EXECUTE granted only to `authenticated`; `is_admitted` remains security
   invoker. Never run fixture.sql, schema.sql, rls.sql, commands.sql or reset.sql
   remotely.

### Phase 1.4 hosted verification

On 2026-12-28 the development project received migration `20261228000100`.
Local and hosted versions matched and a second dry run found nothing pending.
The catalog showed three RLS-enabled tables, seven indexes, four application
triggers, zero policies and no table grants to anon or authenticated.
Zero-row anonymous Data API reads returned HTTP 401 with SQLSTATE 42501 for
each table. Authenticated API and two-user isolation tests remained for Phase 1.5.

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
   corrective migration for drift. Keep real two-user tests for the hosted
   verification step.

## Foundation checklist

- [x] 1.1 Local scaffold, client factories and development checks
- [x] 1.1.1 Brand assets, colour tokens, typography and app icons
- [x] 1.1.2 Repository cleanup and brand asset verification
- [x] 1.2 Development Supabase connection
- [x] 1.3 Google OAuth and session handling (local development)
- [x] 1.4 Schema migrations and indexes (verified locally and on development Supabase)
- [x] 1.5 Invite enforcement and isolation tests (local, hosted migration and two-account API verified)
- [x] 1.6 Atomic commands and foundation verification (local, hosted migration and live RPC verified)
- [x] 2 Core MVP UI: setup, dashboard/grid, save/undo, history and summary (local dev + real browser verified)
- [ ] 3 MVP polish and deployment (live at https://saveloop.tecknoking.com with Mumbai Supabase `ap-south-1` and Vercel Functions `bom1`; auth/origin/privacy/mobile-fix/reset/root-route-collapse/auth-skeleton/liquid-glass/Glass Loop branding/PWA manifest/custom domain verified; save path decoupled and timed; old Ireland project removed; Mumbai migration/catalog/anonymous-denial and authenticated two-account RLS checks plus account deletion cascade drill passed; operator backup/restore drill and authenticated iPhone save/undo/reports check pending)
- [ ] 4 Insights: reports, pace, chart ranges and CSV export (implemented; 16 reporting tests pass with lint/build; signed-in CSV click-through confirmed by owner; physical iPhone verification pending)
- [ ] 5 Gamification: streaks, saving calendar, live milestones and budget planner (implemented locally with 18 new tests; milestone persistence/popups and weekly consistency deferred; physical iPhone verification pending)
- [ ] 6 PWA and beta: installable PWA shell and offline fallback; self-service backup/restore and 30-day deletion grace plus 6-month empty-account cleanup; header avatar menu and display-name profile settings plus account default currency/time zone; fixed 30/60/90/365-day templates, multiple challenges with active selection, extension and empty-challenge cleanup; public Privacy/Terms/Support pages with Telegram support and enriched login welcome; gamified challenge board, quest cards and persistent milestone celebrations; copy-ID pending button, PWA install FAQ, scheduled-challenge prompt, archive/unarchive with 50-challenge cap, completion summary, simplified dashboard and consolidated settings, solid muted text tokens and security headers/CSP (slice 1 verified locally and on deployed HTTPS with a physical iPhone 16 Safari install, standalone launch and Airplane Mode offline fallback; migrations through `20261230000100` applied to Mumbai with pg_cron cleanup; 90 tests; axe clean on public surfaces and preview in light/dark; owner terms review, Supabase/Vercel dashboard rate-limit/monitoring/cost checks, signed-in milestone/archive/backup-v2 click-through and notifications pending)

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
- **Logs** help diagnose requests. For Phase 1.5, approval and revocation are
  performed in the SQL Editor as the project owner; the app roles cannot edit
  `beta_admissions` or access the private audit schema.
