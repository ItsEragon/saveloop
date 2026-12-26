# SaveLoop — Technical Architecture & Scaling Playbook

Version 1.0 | 26 December 2026 | Status: architecture target, not implemented
Companion documents: docs/PRD.md and root AGENTS.md.
Owner decision: SaveLoop is the brand; exact domain availability/trademark not verified.
Audience: a small invited cohort from initial launch, then open beta and possible 100K–1M registered users.

## 1. Executive architecture decision

Use a modular monolith: Next.js (App Router, JavaScript), Tailwind CSS, Supabase Auth + Postgres + Data API and a portable web deployment (initially Vercel; Netlify alternative). Start with a shared multi-tenant database, one independent workspace/account per user. All tenant data must be scoped to its authenticated owner by the database, not merely hidden by UI.

Use immutable challenge definitions, canonical deposit entries, SQL migrations, transactional commands, carefully chosen indexes, and derived read models from day one. Keep reporting/query contracts stable so we can add aggregate tables, Redis, background jobs or replicas later without rewriting the core data model. Avoid a separate database per account, microservices, event sourcing, Redis, partitioning or job infrastructure until there is a demonstrable need. Design for growth; do not claim that a free-tier deployment can sustain 1M users.

SaveLoop is a manual tracker, not a bank, wallet, or payment processor. There is no bank connection, custody, currency conversion, credit decision or automatic transfer.

## 2. System context and trust boundaries

```mermaid
flowchart TD
    A[PC or phone] -->|HTTPS| B[Next.js app]
    B -->|Google OAuth + session| C[Supabase Auth]
    B -->|User JWT / SSR session| D[Data API and constrained RPCs]
    D --> E[(Postgres source of truth)]
    E --> F[Derived read models - later]
    B -. later, server-only .-> G[(Redis cache)]
    E -. later, durable outbox .-> H[Worker / scheduled jobs]
    H --> I[Opt-in notifications]
```

- Browser and all input are untrusted. Browser cannot decide ownership, authoritative dates, final slot values or completion.
- Next.js handles UI, sessions, server routing and orchestration; reusable pure domain code is independent of React. Auth is delegated to Supabase.
- Postgres enforces permissions and integrity for every operation, including requests bypassing the web app.
- All private reads use a verified authenticated user context. No privileged backend client is necessary for the normal request path.
- Future cache/queue/worker are server-only, independently authenticated and scoped; correctness never depends on a cache hit.
- Keep region near primary audience (India initially) when practical. Evaluate latency, availability and cost before changing regions.

## 3. Multi-tenant data model (target, P0)

One physical Postgres database and shared tables hold all users' data. A UUID from auth.users is the ownership boundary. Each user can own multiple challenges; each challenge can own multiple entries. A user signs in on separate devices as the same identity, while each friend's account has a different identity. No shared account, global savings rows or hardcoded owner.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : owns
    AUTH_USERS ||--o{ CHALLENGES : owns
    CHALLENGES ||--o{ SAVINGS_ENTRIES : contains
    CHALLENGES ||--o| CHALLENGE_SUMMARY : "future projection"
    CHALLENGES ||--o{ DAILY_SAVINGS : "future projection"
    AUTH_USERS ||--o{ ACHIEVEMENT_AWARDS : "future"
    AUTH_USERS ||--o{ PUSH_SUBSCRIPTIONS : "future"
```

### 3.1 Canonical schema contract

| Table | Columns (logical contract) | Constraints |
| --- | --- | --- |
| profiles | id UUID; display_name nullable; preferred_currency; timezone; locale nullable; created_at timestamptz | PK id; FK auth.users(id); own profile only |
| challenges | id UUID; user_id UUID; name; template_key + template_version; currency ISO 4217; currency_exponent; timezone IANA; start_date; end_date; minimum_amount_minor bigint; increment_minor bigint; slot_count integer; origin_key nullable; revision bigint default 0; archived_at nullable; created_at timestamptz | PK id; FK user_id; positive bounds; end >= start; unique user_id + origin_key when non-null; revision >= 0 |
| savings_entries | id UUID; challenge_id UUID; slot_number integer; amount_minor bigint; saved_on date; created_at timestamptz | PK id; parent FK; unique challenge_id + slot_number; positive slots/amount, atomic bounds and amount validation against parent |

Use ON DELETE CASCADE or explicit, tested equivalent for user/challenge-owned data; avoid accidental delete privileges. Account deletion is not the same as archiving a challenge. Friends beta release requires a safe admin-assisted deletion path before full self-service.

Additional fields are additive migrations, not an excuse to populate unused tables. UUIDs are identifiers, not authorization secrets. User_id is canonical on challenges and inherited through entries; do not duplicate user_id on every entry just to simplify queries. If denormalizing tenant IDs later for measured RLS/query performance, enforce parent and user consistency with a composite FK and test both ownership paths.

No permanent per-slot rows for the standard sequence: generate values from challenge definition and overlay recorded entries. On an untouched account there is no reason to store 365 incomplete rows. No array of flags within a profile. No universal challenge shared between users.

Templates are versioned definitions (initially server-side constants) copied into each challenge, not mutable global settings. A future templates table may drive browsing. Editing templates cannot alter existing commitments.

### 3.2 Money and dates

- Money = integer minor units, never JS floating point; validate bigint serialization and safe arithmetic at boundaries. Store amounts as decimal strings on JSON boundaries where JS number precision is unsafe; choose explicit product bounds so normal amounts fit safe integers.
- Formula: slot n = minimum + (n - 1) × increment; target = N × (2 × minimum + (N - 1) × increment) / 2. Use exact arithmetic, currency exponent and ISO code for formatting.
- Standard INR parameters: min 100, increment 100, count 365; max 36,500 paise; target 6,679,500 paise = ₹66,795.
- Currency, exponent, timezone, sequence and dates are frozen on creation in P0. Preference changes affect future challenges only.
- Store UTC creation timestamps, effective saved_on as a trusted challenge-local date. Derive the date server/database-side from IANA timezone. Date rules are calendar-based (DST aware), never rely on device clocks. Default week begins Monday.
- Initial challenge for owner: Jan 1 to Dec 31, 2027. For friends: allow start today or chosen start date (not fixed year globally) and a 365-day inclusive interval. Show target and currency before confirmation.
- A standard 365-slot challenge is not a 365-unique-savings-days requirement; leap year is handled by start/end dates, not by generating an extra slot.
- No mixed-currency totals or exchange-rate conversion. Custom nonuniform amounts later may introduce challenge_slots and slot identities as additive model extension, not change the meaning of existing sequence entries.

### 3.3 Initial migration and index design

Migrations are executable, reviewed artifacts tracked in Git. This is the logical spec; do not blindly paste untested examples as production SQL.

1. Create profiles, challenges and savings_entries with PK/FK, CHECK and unique constraints.
2. Index challenges(user_id, created_at DESC, id DESC) for per-user listing and RLS ownership.
3. Unique savings_entries(challenge_id, slot_number) is a B-tree index for slot lookup/retry protection; do not also make an identical index.
4. Add savings_entries(challenge_id, saved_on DESC, created_at DESC, id DESC) for challenge history and date ranges; same stable sort fields for keyset cursor.
5. Unique (user_id, origin_key) allows idempotent initial creation; nullable origin_key allows normal multiple/custom challenges later. Server creates stable default key for onboarding, not hardcoded user ID.
6. RLS on every exposed table, explicit grants and controlled mutation RPCs; tests.
7. Seed test fixtures only in local/test environments; no private data in seed SQL.

Indexes have write/storage cost. Add more only with real query evidence (EXPLAIN ANALYZE, BUFFERS, pg_stat_statements, advisor). Foreign-key referencing columns should have a useful leading index for joins/deletion; existing composite indexes may satisfy that. Prefer keyset rather than deep OFFSET pagination. Use concurrent index creation on large live tables where appropriate and supported; cannot be executed inside an ordinary transaction block. Review migration tool behaviour before running it.

### 3.4 Access and role matrix

| Resource | Anonymous | Authenticated owner | Other authenticated user | Restricted worker/admin |
| --- | --- | --- | --- | --- |
| Public marketing/templates | Read approved public data | Read | Read | Manage as authorized |
| Profiles | No | Own selected fields, controlled updates | No | Only assigned support operation |
| Challenges | No | Own reads and controlled commands | No | Only approved operational task |
| Entries | No | Own reads, record/undo through command | No | Only approved operations |
| Aggregate/read model | No | Own projection reads | No | Maintenance only |
| Notification subscriptions | No | Own add/remove, read only needed fields | No | Delivery worker only |

Own profile/challenge policies verify auth.uid() is not null and matches owner; entry and projection policies check parent challenge ownership. Do not rely on UI filters, UUID obscurity, email domain, or caller-provided user IDs. RLS-enabled tables may still need explicit grants and constrained columns/operations. Use policy forms and indexes supported by current Postgres/Supabase; verify actual query plans under restricted test users.

Auth sign-in and beta authorization are distinct. Invite friends via explicit server-enforced approved account admission while beta is private; use Supabase auth access controls or a private admission table and ensure database RLS/RPCs also require admission. Allowlist should not be stored in public UI or exposed to unauthorized users. Limit admin capabilities to dedicated server tools/roles and audit admission/revocation. Google OAuth testing/publishing configuration and authorized redirect URLs must accommodate the invited friends. Never use shared credentials.

## 4. Command contracts, concurrency and retry safety

Implement a narrow domain interface early, even if it calls Supabase RPC functions directly. All state-changing commands validate session, beta admission, ownership, input and challenge rules on the trusted boundary; normal read/compute uses the user's context. No custom Express API required.

| Operation | Inputs (illustrative) | Result/semantics |
| --- | --- | --- |
| Get dashboard | challenge_id | challenge metadata, confirmed slots, totals or computed summary, revision |
| List history | challenge_id, bounded limit, opaque cursor | stable page and next cursor; default 25–50, max 100 |
| Create initial challenge | currency, timezone, start_date, stable origin key | one existing or new challenge; transaction enforces origin uniqueness |
| Record slot | challenge_id, slot_number, expected_revision | confirmed entry and new revision, already recorded or revision conflict |
| Undo entry | challenge_id, entry_id, expected_revision | exact existing record removed, new revision; stale/absent never undoes replacement |
| Archive | challenge_id, expected_revision | optional later; no loss of history |

### Record/undo flow (P0)

1. Authenticate user and verify admission/ownership in the database. Resolve only the owned challenge and acquire its row lock for mutations (per challenge, not global).
2. Verify expected revision for a changed state. If a stale record request targets an already-present slot, return current state as already recorded without creating a second entry; if that slot is now empty (e.g. user undid it elsewhere) return conflict, refetch and require fresh confirmation. Do not automatically replay a stale intent.
3. Check archived/pre-start rules, slot bounds, exact derived amount and safe numeric range. Compute saved_on using trusted date in challenge timezone, not supplied timestamp.
4. Insert with unique slot constraint; on actual insert increment challenge revision atomically. If summaries are introduced, update them in the same transaction.
5. Undo uses exact immutable entry ID; retry of an absent ID is a harmless no-op or conflict, never delete an entry created later for the same slot. Only actual removal increments revision.
6. Return committed result and current revision. UI updates or refetches on success. On timeout, query current state before retry; keep same intent/revision. Resolve conflict with current state instead of last-write-wins.

A revision field is a concurrency/version token, not an editable savings total. Per-challenge locking is reasonable for small individual challenges, minimizes races and is independent across tenants; measure lock waits later. RLS and transaction boundaries remain mandatory. Use invoker functions plus grants where clean, or carefully reviewed security-definer RPCs when a controlled write path needs privileges: fixed search_path, schema-qualified objects, explicit auth/ownership/admission checks, revoke default public/anon execute, grant only the needed authenticated role. Restrict direct INSERT/UPDATE/DELETE to prevent bypass. Test against actual API roles and malformed requests.

Realtime cross-device push is optional. P0 refetch on focus/reconnect/navigation/manual refresh; invalidate local query state on writes; never report success before database confirms. No periodic aggressive polling, no global realtime subscription, no silent offline writes.

## 5. Query/read design and bounded workload

For a single standard challenge there are at most 365 confirmed entries. It is cheap to fetch the small projection of needed slots/dates by indexed challenge_id and calculate totals, streaks or charts in memory or SQL. This scales with an individual challenge, not all users.

- Dashboard: one compact, authenticated query/RPC or bounded parallel queries, select needed fields only. Derive grid values locally. Prefer a single consistent snapshot for metadata/entries/summary or recheck revision.
- History: bounded keyset pagination using the indexed stable sort order; avoid fetching all challenges and entries.
- Reports: filter on challenge_id and saved_on date range; SQL GROUP BY or one small filtered data set for all relevant series. Never query once per calendar day/cell or one query per challenge row (N+1).
- Calendar: only fetch displayed range; fill zero days in pure code; no database rows for zeros.
- A challenge list should use a bounded query. Once many challenges exist, summaries can avoid aggregating history for each listing.
- If using direct SQL in serverless later, use suitable connection pooler and current provider guidance; do not open uncapped DB clients per request. The Supabase Data API already manages connections.
- SQL statements are parameterized; no string-interpolated SQL. Filter by owner even with RLS where useful to help query planner; measure with actual restricted contexts.
- Never fetch private data in build-time static pages, public CDN cache or shared route cache. Do not cache authenticated SSR responses publicly.

### Example logical query patterns (not migrations)

```sql
-- history: first page, scoped by challenge and RLS
select id, slot_number, amount_minor, saved_on, created_at
from savings_entries
where challenge_id = :challenge_id
order by saved_on desc, created_at desc, id desc
limit :limit;

-- subsequent page also matches (saved_on, created_at, id) < cursor tuple.
-- monthly/daily insights: start inclusive, end exclusive.
select saved_on, count(*) as deposit_count, sum(amount_minor) as total_minor
from savings_entries
where challenge_id = :challenge_id
  and saved_on >= :start_date and saved_on < :end_exclusive
group by saved_on order by saved_on;
```

## 6. Analytics, aggregate tables and read models

### 6.1 P0: canonical records only

Derive progress and simple daily/weekly/monthly/quarterly/yearly reports from existing entries. No independent editable totals. SQL aggregation over <=365 rows per typical challenge is inexpensive. Keep a domain/query contract so its implementation can change transparently later.

### 6.2 P1/P2: measured aggregate projections

After reporting traffic or many challenges makes repeated aggregation costly, add these optional tables:

| Projection | Key | Fields / purpose |
| --- | --- | --- |
| challenge_summary | challenge_id PK/FK | total_minor bigint; deposit_count; active_day_count; revision; updated_at |
| daily_savings | challenge_id + saved_on composite PK | total_minor, deposit_count, updated_at |
| achievement_awards | user_id + challenge_id + achievement_key + rules_version (unique for challenge-specific awards) | awarded_at, metadata, optional revoked_at |
| outbox_events (later) | event_id PK | challenge_id, revision, event_type, payload minimal, created_at, available_at, attempt_count, processed_at |

- Summary and daily projections contain *derived* data. Canonical savings_entries remain the final authority.
- Maintain totals, counts, daily rows and revision in the same DB transaction as the entry insert/delete. For each actual save/undo, increment/decrement exactly once under per-challenge serialization; insert/update daily row or remove it when count zero. Update active_day_count only on transition 0→1 / 1→0. A duplicate/no-op never changes projection.
- Enforce nonnegative counts/totals and parent FK. Projection RLS inherits challenge owner; client can read own, cannot write derived columns.
- Recalculate streaks from unique days (or daily projection); not a simple incremental counter that breaks after undo. Cache only if measured.
- Quarterly/annual reports can roll up daily rows. Do not pre-create per-day, monthly, quarterly, yearly totals unless a query profile proves necessary; fewer projections mean less inconsistency and write amplification.
- A materialized view is useful for non-real-time global/operational analytics; not appropriate for instant personal totals unless a refresh/freshness policy is acceptable. Avoid cross-tenant views exposed to end users. Keep internal analytics separate from private reports.

### 6.3 Safe evolution and reconciliation

Create new projection tables/indexes additively. Deploy mutation support/dual writes first, then backfill in bounded batches with per-challenge serialization or a revision-check/retry so live writes are not lost. Initialize from canonical aggregation; use verified revision, compare sums/counts/day counts, test empty and undone entries. Read from old query until backfill and reconciliation pass. Switch read contract gradually behind a flag; if inconsistent, fall back to canonical aggregation. Retain ability to rebuild projections; nightly or sampled consistency job at scale with alerts and bounded repair. No dropping legacy fields until clients migrated and recovery verified.

## 7. Cache strategy (do not start with Redis)

| Layer | P0 | Later |
| --- | --- | --- |
| Browser | render state, dedupe in-flight reads, refetch on focus and after writes; clear on logout | query cache with explicit stale time and invalidation |
| Next.js / CDN | static JS/CSS/public pages; only public assets shared | same; private data bypass public persistent cache |
| PostgreSQL | indexes, bounded queries, built-in page cache | summaries, tune measured queries/compute |
| Redis | not installed | server-only cache for expensive, frequently repeated, safe-to-cache reads with measurable hit rate |

Redis is not a second authoritative database. Most personal dashboards are user-specific and change on saves, so global cache reuse is low; cache can add cost, latency and consistency bugs. Prove query or traffic bottleneck first, then run an experiment with hit ratio/latency/error metrics.

### Optional cache-aside design

- Establish ownership and authorization using the trusted session + database before consulting a private cache; use scoped keys including environment, user_id, challenge_id, current revision, report interval and schema/version, e.g. saveloop:prod:v1:user:{uid}:challenge:{cid}:r{rev}:report:{start}:{end}.
- Current revision must come from a trusted current source; if it requires a cheap DB lookup, design intentionally (cheap indexed lookup vs expensive report), not promise zero DB queries. Never trust client revision to authenticate. Where stale reports are acceptable, set explicit short TTL and show as-of; current dashboard/deposits stay consistent.
- On mutation, update revision in the commit; serve new revision key after commit. Best-effort invalidation plus TTL removes old entries; versioned keys prevent stale refill from masquerading as fresh. If invalidation/cache fails, read Postgres. Don't block saving on Redis.
- Consider TTL 30–120 seconds with jitter for reports as an initial experiment, not a guarantee. Never cache bearer tokens, sessions or personalized pages in public caches. No shared key across tenants; purge/account deletion and retention policy must account for cache.
- Add timeout/fallback, per-key request coalescing or short bounded locks for expensive simultaneous cache misses; avoid infinite retry, cache stampede, unbounded keys and high-cardinality huge payloads.
- Metrics: cache hits/misses, eviction, bytes/memory, latency and stale data reports. Remove cache if it does not improve cost or performance. Redis may separately support distributed rate limits later; don't use it as sole identity/authorization gate.

## 8. Reporting, engagement and notification model

### Personal reports (P1)

Daily, ISO-style Monday weeks, calendar months/quarters/years, custom range if later approved. Reports obey challenge timezone, use inclusive start/exclusive end, handle partial periods, include date range, currency, amount, number of deposits and unique saving days. Avoid denominator ambiguity: average elapsed calendar days includes zero days; average saving-day amount is separately labeled. Pace = target * elapsed inclusive days / total challenge dates clamped; use exact integer/rational arithmetic. Remaining daily requirement divides by remaining dates including today while active; after expiry report remaining total/past-due state. Monetary % is not completed slots %.

### Gamification (P1)

- Streak: one active date regardless of deposit count; today or yesterday while today still open, missed full day breaks daily streak. Longest from consecutive distinct dates. Recalculate on undo; choose timezone once per challenge.
- Weekly consistency: at least one saving day per Monday–Sunday eligible week; never frame skipped days as failure. Freeze rules deferred until specified.
- Milestones: first recorded entry; 10 slots; 7-day streak; all slots 301–365 for standard template; 25/50/75/100% target. Compute deterministic rule definitions and version them. An achievement record can preserve awarded date and optionally mark revoked if qualifying data undone; distinguish historical achievement from current qualification. Unique constraint protects repeat popup/award delivery.
- Heatmap: calendar dates and amounts, zero days shown without fake rows; accessibility via labels.
- Amount recommendation: only unique unused slots, amount sum <= user-chosen budget, bounded simple algorithm. No auto-mutations. When budget below smallest pending, explain no qualifying amount. Avoid harmful pressure.
- Never make leaderboards/private history public by default. No global combined financial totals exposed to users.

### Reminders and async work (P2)

User opts in, chooses schedule/timezone/frequency/quiet hours; notifications can be disabled or revoked. Add preferences, push_subscriptions (unique endpoint per account, protect encryption keys), an outbox/queue and scheduled worker only when needed. App transaction may enqueue minimal event with unique event ID and mutation revision. Worker uses leased/locked batches, deduplication key (user + reminder type + date/window), bounded retries with jitter, dead-letter handling, observability and cleanup. Handle expired push endpoints and prevent duplicate sends. Never send income/deposit details to a third party unnecessarily. Do not claim push support until tested on actual installed PWA/mobile platforms. Timezone-aware recurrence, no DST double-send, consent and quiet hours are mandatory.

## 9. Performance, capacity and scaling stages

Registered users are not concurrent users. Define demand by daily active users (DAU), request mix, peak RPS, average entries, response sizes and actual resource usage. No provider plan is guaranteed to support a specific count.

Illustrative stress scenario, *not a forecast or capacity test*: 20% of registered users active daily, 5 authenticated read requests plus 1 write per active day, peak 10× daily mean. One completed 365-slot challenge per registered user is a worst-case entry count for this scenario; multiple years/custom challenges increase it.

| Registered | DAU assumption | Entries if all complete one challenge | Reads/day | Writes/day | Illustrative peak reads/s | Writes/s |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 20 | 36,500 | 100 | 20 | <1 | <1 |
| 10,000 | 2,000 | 3.65M | 10,000 | 2,000 | ~1.2 | ~0.23 |
| 100,000 | 20,000 | 36.5M | 100,000 | 20,000 | ~11.6 | ~2.3 |
| 1,000,000 | 200,000 | 365M | 1,000,000 | 200,000 | ~116 | ~23 |

Assumptions deliberately separated: all-complete entry storage vs current-day interaction load; not a billing estimate. Revenue/cost, row width (including indexes, TOAST), storage, backups, WAL, egress, login spikes, refreshes, serverless invocations, notification traffic and actual DB statements per request all matter. Estimate storage from staging with realistic rows and indexes using pg_total_relation_size, not unsupported fixed bytes/row. Benchmark the resulting queries at representative cardinality.

| Stage | Architecture additions only when justified | Gate / evidence |
| --- | --- | --- |
| 10–100 invited | modular monolith, standard indexes, RLS, concurrency, bounded queries, basic monitoring, tested restore/export | real users isolated, good phone UX, tested backup |
| 100–10K | production plan as needed, review compute, connection usage, Auth limits, SQL performance and cost; daily/summary projections if expensive | measured p95/error budget, realistic staging load, quota/cost alerts |
| 10K–100K | optional Redis for repeated expensive reports, async jobs for reminders/export, summary backfill, pool tuning, longer log retention | measured cache value, job throughput and retry tests, recovery drill |
| 100K–1M | larger Postgres compute/storage, connections and regional considerations; consider read replicas for non-critical reports with explicit lag, internal analytics pipeline, partitioning/archive only for demonstrated benefit | repeatable load test at anticipated peak + headroom; restore time and failover validated; provider/cost review |

Scale reads first through query simplification and projections; scale vertical compute/storage before unnecessary distributed infrastructure. Read replicas can lag: writes and read-after-write dashboards must use an authoritative primary path. Partitioning is a later evidence-based decision: a 365M-row scenario may justify lifecycle partitioning, but Postgres unique constraints on partitioned tables can require partition keys and migrations alter invariants. Evaluate partition key (e.g. hash challenge_id vs date lifecycle), routing and uniqueness explicitly before changing. Sharding only after a single database no longer meets measured demand; tenant-scoped access makes future migration easier, not automatic. Never re-create live tables merely to follow a fashionable architecture.

## 10. Observability and operation

Start with platform logs, Supabase health/advisors and lightweight request timing. Prefer structured logs with request ID, action, success/error class, latency and coarse resource metadata; no raw JWT, email, income, deposit amounts or sensitive payload. Keep PII out of external product telemetry by default. Monitor:
- p50/p95/p99 response time by dashboard/history/write/report; error and timeout rate, 401/403/429.
- Database CPU, memory, IO, disk growth, active/waiting connections, slow query counts, locks/deadlocks, transactions, autovacuum/dead tuples, index sizes, replication lag if applicable.
- Auth sign-in failure/latency and abuse; hosting/bandwidth/usage budgets; cache hit/eviction and worker lag when introduced.
- Product outcome metrics: aggregated active users, opt-in retention, challenge completion, feature error rates (minimize personal data).

Proposed engineering targets under expected peak in test/staging: p95 authenticated dashboard API <500 ms, p95 save/undo API <800 ms, <1% unexpected server errors, no cross-tenant access, no lost/duplicate confirmed writes; mobile end-to-end goal main interaction within ~2 s on typical connection. These are proposed targets, not measured guarantees; account for region/network/cold starts. Alert on sustained regressions/approaching configured quotas, e.g. p95 above target for 15 min or disk/connect saturation >70–80% sustained, tune baselines. On-call owner and cost alert thresholds before broader public launch.

Load test on staging using synthetic accounts and mixed operations at 1× then 2× projected peak, warm/cold reads, bursts and concurrent same-slot requests; validate data checks after run. Do not load-test production without approval. Track baseline and compare query plans before and after changes. Include auth/JWT refresh patterns without triggering unintended third-party abuse.

## 11. Reliability, data privacy and safe releases

### Day-one practices

- Versioned, forward SQL migrations; no manual undocumented production schema changes; isolated environments, test/synthetic records, no secrets in Git.
- Before inviting friends: validate tenant RLS with two distinct accounts on actual Data API, verify write invariants, OAuth settings and private admission; test cross-device behaviour, basic deletion/export path and share clear manual-tracker/privacy notice. Invite users by account, never send a shared login.
- Store only necessary names/account preferences and savings entries; no bank details, salary or unnecessary identifiers. No telemetry by default that reveals amounts.
- Prevent login open redirects, validate cookies/session using current framework docs, apply CSRF/origin safeguards for cookie-authenticated mutations, rate limits by authenticated identity (and IP when appropriate), bounded request sizes, input allowlists, abuse review, secure headers. OWASP principles; do not write custom auth.
- Supabase project and GitHub access least privilege; MFA on admin accounts; rotate secrets if exposed. No service role in browser. Keep privileged support operations audited and minimal.
- Cache, APIs, reports, exports and background jobs must preserve tenancy. Never bypass RLS for routine screens.

### Backups and deletion

Do not assume free plan has automatic recoverable backup guarantees. Use provider-supported backup/export appropriate to current plan, encrypt/restrict retention, test a restore into isolated project and document RPO/RTO. Proposed private beta RPO <=24h, RTO <=24h if operationally funded; for broader launch revise targets to fit tested backups/point-in-time recovery and budget. Check actual provider capabilities, not just pricing. Provide user CSV export (before broad beta, ideally invited launch) and admin-assisted deletion at invitation stage; self-service export/delete before open public launch. Deletion clears owned records/projections/subscriptions/cache, stops related jobs and removes auth identity using authorized privileged operation; explain backup retention separately. No destructive reset or direct DB editing without reviewed recovery.

### Release and incident workflow

- PR review for schema/RLS, CI lint/build/unit/integration tests, preview/staging with separate OAuth redirect config. Do not target production with automated tests.
- Use expand/backfill/contract for incompatible changes. Add columns safely, deploy backwards-compatible readers/writers, migrate data in bounded batches, verify, then remove old paths after retention window. Backups and roll-forward plan before irreversible changes; do not run unreviewed destructive migration.
- Feature flags for new report/cache/queue pathways if useful. Keep API/response contract stable when internal query/aggregate changes.
- Runbook: on slow DB inspect top queries/indexes, CPU/IO, connections and locks; reduce abusive traffic and disable heavy optional features; on data mismatch stop affected write/read model, compare canonical records, rebuild projection; on security incident revoke access/rotate relevant secrets, preserve safe logs, investigate, restore and follow appropriate notification obligations. Scope and verify; don't claim recovery before evidence.

## 12. Test gates and definition of done

| Area | Required evidence |
| --- | --- |
| Multi-tenant access | A/B test both directions for profile, challenges, entries, reads, writes, RPCs, guessed IDs, aggregate view if present, exports/cache; anonymous/revoked user blocked |
| Integrity | valid/invalid slot, amount derivation, duplicate request, same-slot concurrent save, retry after timeout, undo of exact entry, stale undo after re-save, complete then undo, impossible dates, two-device conflict |
| Date/currency | local midnight, leap year, DST timezone, zero/other fractional currencies where supported, safe bounds, no mixed totals, week/month/quarter/year edges |
| Reporting | canonical truth by date, report boundaries, zero and multiple deposits, progress vs slot count, undo, past due, date averages; compare projections after backfill and mutation |
| UI | accessible grid and feedback, mobile/desktop, network failure, no false success, empty/loading/error/expired session, clear logout state |
| Performance | bounded queries, no N+1, suitable indexes, realistic staging mix and repeatable measurement; later check cache hits and throughput |
| Readiness | CI checks, migration review, backup/restore exercise, OAuth callback/admission, privacy notice + deletion/export, secrets scan, status/monitoring |

## 13. Decisions deliberately deferred

Redis provider, cache library, ORM, direct SQL driver, event broker, background worker platform, read replica, partitioning, sharding, observability vendor, monetization, exact custom challenge shapes, native apps and public scale plan. Revisit with a short Architecture Decision Record (ADR) containing problem, measured evidence, alternatives, trade-offs, cost, migration/rollback and decision. Keep documentation current and avoid automatic provisioning or paid upgrades.

## 14. References

- Supabase connection options: https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase serverless drivers: https://supabase.com/docs/guides/database/connecting-to-postgres/serverless-drivers
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase production checklist: https://supabase.com/docs/guides/deployment/going-into-prod
- PostgreSQL indexes: https://www.postgresql.org/docs/current/indexes.html
- PostgreSQL materialized views: https://www.postgresql.org/docs/current/rules-materializedviews.html
- PostgreSQL performance plans: https://www.postgresql.org/docs/current/using-explain.html
- Redis caching documentation: https://redis.io/docs/latest/
- Next.js App Router: https://nextjs.org/docs/app

These documents specify design and proposed targets, not deployed or load-tested architecture. Verify current provider/runtime docs and plan limits before implementation.
