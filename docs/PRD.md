# SaveLoop — Product Requirements Document

Version: 2.0 | 26 December 2026 | Status: proposed MVP scope
Brand: SaveLoop (currency-neutral, not tied to 365; single configurable display name; domain not verified)
Target: personal launch on 1 January 2027 with a small, invited friends beta as soon as security and operational checks pass; open beta later.
Companion: docs/ARCHITECTURE.md defines scaling, tenancy, query contracts, indexes, concurrency, aggregates and optional cache. Implement only scoped phase.

## 1. Product overview

A mobile-first, cloud-synced savings challenge tracker that makes saving money enjoyable through flexible challenges, clear progress, reporting and gamification.

Users manually record amounts they have actually set aside elsewhere. The app does not store money, connect to bank accounts, move funds, offer investment advice or verify deposits.

The first challenge consists of 365 distinct amounts, from 1 to 365 in the selected currency. Unlike a rigid daily schedule, users can select amounts in any order, record multiple amounts on a single day, or skip days. The standard INR challenge totals ₹66,795.

### Goals

- Enable convenient tracking from a phone or PC using the same account.
- Help users develop a consistent savings habit without forcing daily deposits.
- Make progress trustworthy, understandable and encouraging.
- Keep the initial build free or low-cost and easy to maintain.
- Establish a foundation for future currencies, custom challenges and public users.

### Target users

- First cohort: the product owner, using an iPhone and Windows PC, plus invited friends with independent accounts and private data.
- Later users: people who want a flexible, manual savings challenge, regardless of country or currency.

### Success criteria

- A user can sign in on two devices and see the same saved entries.
- An entry recorded on one device appears after the other device loads or refreshes its data.
- Duplicate entries cannot occur, even with simultaneous requests.
- A user can identify progress and record an amount quickly on a phone.
- A new account cannot view or modify another user's financial tracking records, even through direct Data API/RPC requests or future report, export and cache routes.
- The initial user can track the 2027 challenge end to end without relying on local storage as the source of truth.

## 2. Scope and releases

| Priority | Release | Scope |
| --- | --- | --- |
| P0 | Personal MVP | Google sign-in, protected app, profile preferences, one standard challenge per user through UI, grid, add/undo entry, dashboard, history, cloud persistence, mobile UX, deployment |
| P1 | Insights | Daily, weekly, monthly, quarterly and yearly reports; pace indicators; data export |
| P1 | Gamification | Streaks, activity calendar, milestones and achievements, recommendations |
| P2 | PWA | Installable experience, optional notifications, reminder preferences |
| P2 | Public beta | Onboarding, custom amounts/durations, multiple challenges, privacy/account deletion, reliability, broader auth option |
| Out of scope | Initial releases | Bank connections, automated money movement, budgeting suite, paid plans, social leaderboards, native apps, AI APIs, complex offline synchronization |

Do not block personal launch on charts, notifications, badges, a final domain or the public landing page. Do not invite friends until two-account isolation tests, Google OAuth admission, basic privacy notice, support/deletion path and backup/export readiness are verified.

## 3. Technology and architecture

- Next.js App Router with JavaScript (not TypeScript for MVP).
- Tailwind CSS v4; minimal dependencies; Zod for input validation where useful.
- Supabase PostgreSQL, Auth and Data API; use current official Next.js SSR integration with `@supabase/supabase-js` and `@supabase/ssr`.
- GitHub repository with lockfile, SQL migrations and documentation.
- Vercel as initial deployment target; Netlify as an alternative; keep the app portable.
- Standard Node/npm workflow. No separate Express service, Docker, ORM or payment integration required initially.
- Server-side authenticated reads/mutations or correctly scoped Supabase client calls; database RLS is mandatory regardless of UI/server protection.
- Recharts may be introduced in the reporting phase, not required in MVP.
- Single centralized app brand/configuration, including display name and metadata. Never encode the brand or year into core schema or identifiers.

Supabase is the authoritative data source. Local state may support UI only; never silently replace backend data with local storage. Cross-device refresh on navigation, explicit refresh and return to foreground is enough for MVP; realtime subscriptions are optional later.

Free hosting/database tiers are suitable for testing, not a permanent capacity or uptime guarantee. Verify current limits and plan terms before public/commercial release, including project inactivity policies.

## 4. MVP experience and requirements

### FR-01 — Authentication and account isolation (P0)

- Provide Google sign-in, sign-out and persistent sessions across visits; each device signs in independently.
- Redirect unauthenticated users to sign-in and return them to the app after valid authentication.
- Support multiple distinct user accounts from day one. Use server-enforced invite/admission for the initial friends cohort, applied to database access as well as routes. No shared credentials, hardcoded owner or public signup until approved.
- Do not build passwords or store OAuth tokens yourself.
- Add email/password and verified recovery only when needed; configure appropriate email delivery before public email-based signup.
- On logout/session expiry, clear user-specific in-memory state and prevent stale private content.

Acceptance: two different accounts cannot read, insert, alter or remove each other's data, including through direct API calls.

### FR-02 — First challenge setup (P0)

- First login leads to a simple setup if no challenge exists.
- Defaults for the owner's first challenge: INR, Asia/Kolkata, 1 January 2027 through 31 December 2027.
- Default template: 365 distinct amounts. Generate the grid from the challenge definition.
- Select an ISO currency and time zone at setup; explain the resulting target before creation. Initial UI may offer a small supported currency list (e.g. INR, USD, EUR, GBP); not all currencies have two fractional digits.
- For other users, propose a start date of today and end date 364 calendar days later, with a clear summary.
- Create idempotently so double clicks or two tabs cannot produce duplicate default challenges.
- Currency, increment, dates and timezone are fixed after creation in MVP; display settings can change without altering historical amounts or reporting dates.
- Future custom challenge support must not require rewriting existing records. MVP UI supports only one active challenge per user; the data model supports multiple per user and many users.

Acceptance: challenge creation is persistent, target is correct, and returning users see their existing challenge rather than a new one.

### FR-03 — Savings grid (P0)

- Show all 365 unique amounts; show a clear saved/pending state and currency.
- Filter all, pending or saved amounts; optional range/sort filters if simple.
- Selecting an unused amount offers a clear action to record it as saved. Explain that recording does not move money.
- Multiple valid amounts may be recorded on the same date.
- Mark as saved only after successful write; disable pending submissions and show feedback. Send expected challenge revision, reject stale changed-state intents and refetch on conflict. Undo must target exact immutable entry ID so stale requests cannot delete a newer record.
- Undo via a clearly labeled action on a saved entry or history entry; confirm destructive undo. An undone amount becomes available again.
- Preserve entries when a day is skipped or an intended deadline passes.
- Before the start date, prevent new savings entries; after deadline allow continued progress with a past-due label, unless archived.
- Once all 365 entries exist, show completion and a celebration. If an entry is undone, recompute completion.

Acceptance: reload and sign in on another device; saved cells and totals match. A failed save stays pending/unsaved and offers retry; no false confirmation.

### FR-04 — Dashboard (P0)

Show:
- Challenge title and date range.
- Total recorded savings and total target.
- Amount remaining and percentage of monetary target.
- Completed amount count / total slot count (distinct from days saved).
- Interactive savings grid.
- Recent entries and link to history.
- Upcoming, active, past-due or completed state.

Keep the primary action visible and reachable on mobile. Counts and totals are derived from confirmed entries, not separate editable fields.

### FR-05 — History and correction (P0)

- List amount, effective saving date and optional time of record, newest first.
- User can undo an incorrect entry; no irreversible full reset in MVP.
- Default effective date is the current calendar date in the challenge time zone, derived on the server. No arbitrary date backdating in MVP; clearly explain this.
- Historical backdating/editing can be evaluated later with safeguards and recalculation of reports/streaks.
- No bank account details, notes about income or sensitive extra personal details are necessary.

### FR-06 — Settings and responsive design (P0)

- Show signed-in user, currency, timezone, sign-out and challenge information.
- Make privacy and manual-tracker status discoverable.
- Responsive layout for small iPhone screens through desktop, visible focus and keyboard navigation, adequate touch targets, readable contrast, and non-color-only status indicators.
- Mobile bottom navigation may be used once additional screens merit it; desktop can use top/side navigation.
- Include loading, empty, offline/error and expired-session states.
- Avoid filler, excessive decoration and nonfunctional placeholder controls.

## 5. Reporting and gamification (after MVP)

### FR-07 — Reports (P1)

- Daily, weekly, monthly, quarterly and yearly totals; allow period navigation.
- Default week: Monday–Sunday; monthly/quarterly/yearly reports use calendar periods in the challenge timezone.
- Show actual amounts, number of entries, unique saving days, average daily amount, and target comparisons.
- Average daily amount uses elapsed calendar days, including zero-deposit days; mark the denominator clearly.
- Pace target is linear by elapsed calendar days through the challenge period: target × elapsed inclusive days / total days, clamped from zero to full target.
- Required daily savings = remaining target / remaining calendar days (including today while active); after deadline show remaining total, not division by zero.
- For partial reporting periods state the covered interval; don't imply inactive days are completed.
- Chart periods and CSV export use the same effective dates. Never sum mixed currencies without explicit conversion; no conversion in MVP.

### FR-08 — Streaks and calendar (P1)

- Saving day = at least one confirmed entry on a calendar date; duplicates and multiple deposits do not inflate a streak.
- Current streak = consecutive eligible saving days ending today, or yesterday if today is still in progress. A fully missed day breaks the daily streak.
- Longest streak = maximum consecutive saving days in the challenge.
- Weekly consistency can be a separate optional metric (e.g. one saving day per week); make its rule explicit.
- Activity heatmap uses recorded total per date, with accessible labels. Calculate streaks from unique dates and recalculate after undo.
- No penalty for missed days. Streak freeze mechanics are deferred until rules are approved.

### FR-09 — Milestones and suggestions (P1)

- Initial milestones: first entry, 10 entries, seven consecutive saving days, all slots 301–365 completed (standard template), 25/50/75/100% of monetary target.
- Derive achievements from canonical entries; avoid repeat celebratory popups; specify persistence/revocation behaviour when implementing.
- Recommendation input = user's available budget. Suggest one or more distinct pending amounts whose sum is at most that budget; never select used slots or recommend borrowing.
- If no qualifying amounts remain, explain and offer no forced deposit. Suggestions are not financial advice or automatically saved.

### FR-10 — PWA and notifications (P2)

- Installable PWA with manifest, icon, HTTPS and appropriate service worker.
- Notifications: optional daily reminder, streak-risk reminder, milestones and weekly/monthly summary. Permission requested only after explicit user opt-in; settings include timezone, schedule, frequency and disable.
- Verify mobile platform requirements and actual delivery before promising support. No push infrastructure or background job in MVP.
- Offline read/write synchronization is postponed; MVP must never report a successful save without a confirmed backend write.

### FR-11 — Public beta (P2)

- Clear landing page, onboarding, multiple active/archive challenges and custom amount sequence/duration.
- Currency-neutral UI, accurate formatting for supported currencies, and no implicit cross-currency totals.
- Account export and deletion, privacy notice, terms, consent/preferences, feedback channel and support path.
- Before public launch, verify auth abuse protections, user isolation, deployment limits, monitoring, recovery/export and hosting terms. Review data retention/deletion and privacy language.
- Validate user demand before adding subscriptions, ads or social features.

## 6. Data design (initial schema contract)

Use versioned SQL migrations. Names may be adjusted consistently before implementation. Use UTC timestamptz for creation timestamps and date for effective challenge-local calendar dates.

| Table | Key fields |
| --- | --- |
| profiles | id UUID PK FK auth.users(id); display_name nullable; preferred_currency ISO code; timezone IANA; created_at |
| challenges | id UUID PK; user_id FK auth.users(id); name; template_key; template_version; currency ISO code; currency_exponent; timezone; start_date; end_date; minimum_amount_minor bigint; increment_minor bigint; slot_count int; origin_key nullable; revision bigint default 0; archived_at nullable; created_at |
| savings_entries | id UUID PK; challenge_id FK challenges(id); slot_number int; amount_minor bigint; saved_on date; created_at |

### Integrity rules

- Amounts are positive integer minor units (e.g. INR 100 paise = ₹1); use safe integer checks in JavaScript or exact parsing where needed. Never use floating-point currency calculations.
- For a slot n (1-indexed), amount_minor = minimum_amount_minor + (n - 1) × increment_minor.
- For standard INR template: min 100, increment 100, count 365; highest 36500; target 6,679,500 paise = ₹66,795. Currency exponent defines display precision; other supported currencies have their appropriate minor-unit scale.
- Unique (challenge_id, slot_number); positive amount and slot bounds validated atomically against the parent challenge. A unique amount follows from positive increments; no need to trust the amount sent by the client.
- Check start_date <= end_date, positive minimum/increment/count and sensible upper bounds (including safe arithmetic). Derive target using the arithmetic series; store neither duplicated totals nor mutable streak counts.
- Once created, challenge financial parameters and timezone are immutable during MVP. Challenge state is derived from dates, archive flag and current entry count.
- Parent ownership is determined by authenticated identity; never trust a submitted user ID.
- Ensure initial challenge creation is idempotent (unique user_id + stable origin_key for default onboarding). Use per-challenge revision and transaction/row lock for concurrent saves and undo; increment only when state changes. Preserve data on logout.
- Ensure each table has RLS plus appropriate least-privilege grants. Profile access is own user only. Challenge access is owner only. Entry access requires its parent challenge to belong to that user.
- Use security-invoker database functions or constrained server operations with a signed-in user context for record/undo. Enforce amount and effective date in the database with a transaction/function and reject direct writes that bypass the invariant. Revoke unnecessary table write grants if using a privileged RPC; any security-definer RPC must have fixed search_path, explicit auth/ownership checks and tightly scoped EXECUTE grants. Prefer simplest secure implementation.
- Handle duplicate submissions idempotently or report already recorded and refetch; reject stale intents when no longer valid. Deletion/undo targets a specific immutable owned record, not all records. See ARCHITECTURE.md for exact behavior and index requirements.
- Plan deletion cascade or explicit cleanup for account deletion before public release. Do not use destructive migrations on live data without review.

## 7. Navigation

| Route concept | Purpose |
| --- | --- |
| / | Sign-in or redirect to app; public marketing page later |
| /login | Sign-in |
| /auth/callback | OAuth callback, with safe redirect validation |
| /app | Dashboard/challenge grid |
| /app/setup | First challenge |
| /app/history | Recorded entries |
| /app/settings | Account and data preferences |
| /app/reports | P1 |
| /app/achievements | P1 |

Routes are illustrative; follow Next.js App Router conventions. Don't expose dead links to unbuilt pages.

## 8. Non-functional requirements

- Security: RLS, server/session validation, input validation, no secret/service-role keys in browser bundles, no secrets in logs or Git, rate-limit/abuse review before public launch.
- Privacy: collect only essentials, no bank credentials or financial telemetry by default; account isolation is mandatory. No sensitive content in analytics or logs.
- Reliability: clear error states, retry-safe writes, source of truth in cloud, no silent local fallback, database migrations reviewed and versioned.
- Performance: efficient indexed per-user/challenge reads, no N+1, bounded/keyset history, render 365 cells without heavy dependencies; avoid unnecessary round trips. Apply measured growth plan in ARCHITECTURE.md; staged aggregates/Redis are optional, not day-one prerequisites. Test typical mobile connection.
- Accessibility: semantic controls, keyboard/focus visibility, meaningful labels, contrast, reduced-motion handling and readable touch targets.
- Maintainability: clear separation of auth, database access, domain calculations, and UI; no hardcoded brand/currency/year in core logic.
- Deployment: env example without secrets, separate local/test/prod configuration, reviewed OAuth redirect URLs, HTTPS, reproducible build. Use staging or local database for tests, not real user data.

## 9. Acceptance test checklist

- [ ] New user signs in and creates the standard INR challenge; target exactly ₹66,795.
- [ ] Returning user opens existing challenge on both phone and PC.
- [ ] Save ₹365 then ₹1 on the same day; total ₹366, two slots complete, one saving day.
- [ ] Attempt same slot twice concurrently; one confirmed entry only.
- [ ] Try an invalid index/amount, direct unauthorized write and another account's ID; all rejected without modifying data.
- [ ] Reload/log out/log in and verify totals and history persist; no previous account data leaks.
- [ ] Undo ₹1; total ₹365 and slot 1 is available; other entries untouched.
- [ ] Simulate failed write and expired session; no false success or duplicated retry.
- [ ] Test time zone boundary (Asia/Kolkata midnight) and start/end rules.
- [ ] Test all slots completed, then undo; status recomputes correctly.
- [ ] Test small mobile viewport, touch, keyboard navigation and desktop.
- [ ] Production build/lint and appropriate tests pass; deployment supports OAuth callback.
- [ ] P1 tests: multiple deposits same day, consecutive dates, skipped day, undo last entry on day, month/year boundaries, zero remaining days, CSV/period consistency.

## 10. Implementation plan

| Order | Milestone | Definition of done |
| --- | --- | --- |
| 1 | Foundation | Scaffold, git, env example, auth setup, schema migrations, private data security tests |
| 2 | Core app | Setup, one challenge, grid CRUD, history and accurate progress |
| 3 | MVP polish | Responsive UX, cross-device testing, error handling, deployment and README |
| 4 | Insights | Reports, pace, export and calculation tests |
| 5 | Gamification | Streaks, calendar, achievements, recommendations |
| 6 | PWA and beta | Opt-in reminders, custom challenges, public onboarding, privacy/reliability checklist |

Target personal launch is 1 January 2027, not a guarantee. If time is short, defer styling extras, reporting and offline features, never auth/data integrity.

## 11. Scaling vision and release gates

- The shared database must support many independent authenticated users from initial launch, with owner-scoped access in RLS, controlled commands and test evidence. Never use a separate DB per user or rely on UI filtering.
- Long-term scope is up to 100K–1M registered accounts as an aspirational design scenario, not verified capacity. Use workload-based estimates and staging load tests; scale database/hosting plans based on actual traffic and budget.
- Day-one: correct normalized canonical schema, indexes, row-level isolation, per-challenge concurrency token, bounded queries, no N+1, validated money/date rules, migrations, monitoring baseline, recovery plan.
- Later as measured: transactional daily and challenge summary projections, versioned private cache, async reminders/outbox, pool and storage tuning, read replica/partition evaluation. Preserve canonical entries, never blindly rewrite live tables.
- Invited pilot: validate independent accounts, actual RLS isolation, OAuth/admission, clear feedback pathway, backup/export and support/deletion mechanism. Open public beta requires formal privacy/terms, self-service deletion/export, abuse protection and measured readiness.
- For exact schema/index/read model, cache invalidation, consistency, safety, operational and capacity guidance, follow docs/ARCHITECTURE.md; implementation is phased and optional infrastructure requires measured justification.

## 12. Open decisions

- SaveLoop name selected. Verify domain/subdomain and trademark availability before marketing/public release.
- Final look and feel, logo, color palette and whether to add dark mode in MVP.
- Public authentication options and hosting budget after personal trial.
- Exact custom challenge types, reminder defaults, and streak freeze mechanics.

The PRD specifies requirements and design decisions, not a completed implementation or verified deployment.

## 13. Implementation references

- Next.js App Router: https://nextjs.org/docs/app
- Supabase Next.js: https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase pricing: https://supabase.com/pricing
- Supabase Auth SMTP: https://supabase.com/docs/guides/auth/auth-smtp
- Vercel Hobby: https://vercel.com/docs/plans/hobby
- Netlify pricing: https://www.netlify.com/pricing/
