# SaveLoop — Engineering Decisions & Learning Guide

Version 1.0 | 26 December 2026 | Status: proposed design and learning plan
Companion: docs/PRD.md, docs/ARCHITECTURE.md, and root AGENTS.md.

## How to use this document

This is a living architecture decision record (ADR) ledger for meaningful product, technology, security, data, performance, and workflow decisions. It is not a list of universal best practices. Each decision has a problem, rationale, alternatives and trade-offs, and a condition for revisiting it. When building a feature, explain relevant decisions in normal language, connect them to actual code and tests, and record new significant decisions as they arise.

Status: **Adopt** = agreed design for the indicated phase, subject to implementation verification; **Defer** = explicitly not part of the current phase; **Proposed** = needs further validation or owner agreement. None of the decisions imply that the feature is already implemented, secure in practice, or load-tested. PRD describes what users need; ARCHITECTURE defines technical contracts; this document explains why. When they conflict, raise the issue with the owner and reconcile rather than inventing a new requirement.

## A. Product and technology decisions

### ADR-001 — SaveLoop as the brand [Adopt]
- Problem: a name tied to rupees or 365 limits future product direction.
- Decision: a currency-neutral brand, centralized display name and metadata.
- Why: the core identity is a repeated saving habit, not a single challenge.
- Alternative/trade-off: Save365 is descriptive but narrower; SaveLoop is broader but needs a clear tagline. Name, trademark and domain availability remain unverified.
- Revisit when: collision checks, beta feedback or future positioning reveal an issue.

### ADR-002 — Manual savings tracker, not a financial institution [Adopt]
- Problem: a tracking challenge does not require custody or transfers.
- Decision: record self-reported amounts only; clearly label this in the UI.
- Why: no need to collect bank credentials, handle money, integrate payments or build financial transaction reconciliation.
- Alternative/trade-off: bank integration could improve verification but adds sensitive data, cost, security and regulatory obligations. Manual entries are not proof of actual savings.
- Revisit when: an explicitly requested integration has a validated need and appropriate compliance/security review.

### ADR-003 — Flexible slots rather than chronological daily deposits [Adopt]
- Problem: rigid daily amounts can pressure users when cash is limited.
- Decision: select any unused slot, multiple in a day, skip days, continue past deadline, undo mistakes.
- Why: the goal is 365 distinct completed amounts, not 365 consecutive saving days. For INR, 1 through 365 totals ₹66,795 using the arithmetic-series formula.
- Alternative/trade-off: sequential schedules simplify progress rules but reduce flexibility. Flexible ordering needs uniqueness, date history and clear streak semantics.
- Revisit when: custom challenge modes add distinct rules; don't rewrite existing challenges.

### ADR-004 — Next.js App Router with JavaScript [Adopt]
- Problem: the owner wants cross-device web development and to learn Next.js.
- Decision: use Next.js for routing, rendering, protected pages and server operations; JavaScript now; runtime validation where needed.
- Why: aligns with React/Next learning while reducing the need for a second independent backend. JavaScript lowers the initial language barrier.
- Alternative/trade-off: SvelteKit matches existing work experience, plain React needs additional routing/server choices, TypeScript reduces certain static errors but adds learning/setup. JavaScript requires discipline, tests and validation; JSDoc is optional where it helps.
- Revisit when: code complexity or recurring type defects justify incremental TypeScript adoption; no wholesale rewrite.

### ADR-005 — Tailwind CSS; accessible mobile-first UI [Adopt]
- Problem: the tracker must be convenient on iPhone and PC.
- Decision: responsive Tailwind utilities, reusable primitives, semantic controls, accessible feedback and touch targets.
- Why: familiar tooling, fast iteration, shared design conventions; a grid with clear status has high utility.
- Alternative/trade-off: bespoke CSS or a heavy design-system dependency can provide more customization or ready-made widgets; extra dependencies and inconsistent classes can become maintenance costs. Use tokens/components when repetition becomes meaningful.
- Revisit when: repeated components warrant a tested reusable component system.

### ADR-006 — Modular monolith [Adopt]
- Problem: building and maintaining a separate service per feature is unnecessary for the first users.
- Decision: one deployable Next.js application with separate auth, challenge, savings, reporting and future notification modules.
- Why: simpler deployment, debugging, code review and transactions; clear boundaries allow components to be replaced as demand evolves.
- Alternative/trade-off: microservices enable independent scaling/deployment but add network failures, service discovery, queues, observability and distributed consistency. A monolith shares a deployment and can suffer coupling if boundaries are ignored.
- Revisit when: measurable independent scaling or team ownership needs outweigh operational complexity.

### ADR-007 — Supabase Postgres and Auth over MongoDB/custom backend [Adopt]
- Problem: persistence, relations, reporting, authorization and secure auth are required from day one.
- Decision: managed PostgreSQL, Supabase Auth and Data API/RPCs.
- Why: foreign keys, unique constraints, SQL aggregates, transactions and RLS align with challenge ownership and reporting. Managed auth avoids implementing password/session infrastructure.
- Alternative/trade-off: MongoDB can store the same domain and aggregate data, but adds separate auth/authorization work for this design; a DIY Express backend adds maintenance. Supabase has platform quotas, potential inactivity pauses, some provider-specific auth/RPC integration and migration considerations. Postgres data/SQL remain portable, but migration is not effortless.
- Revisit when: measured workload, compliance, cost or portability needs justify alternatives. Use current provider docs for plan limits.

### ADR-008 — Cloud persistence, not LocalStorage [Adopt]
- Problem: an owner/friend may save from multiple devices.
- Decision: database is authoritative; local browser state is UI-only.
- Why: LocalStorage is per browser and can be cleared; it cannot enforce multi-user data integrity.
- Alternative/trade-off: offline-first sync improves availability but introduces conflict resolution, local sensitive data, retries and replay. MVP requires network and visible failure.
- Revisit when: real users need offline recording and conflict semantics are approved.

### ADR-009 — Google OAuth for MVP [Adopt]
- Problem: secure login and recovery are hard to implement correctly.
- Decision: delegate Google sign-in and session management to Supabase; invited friends sign in separately.
- Why: fewer password/email workflows and lower initial friction; no password hashes or token systems to maintain ourselves.
- Alternative/trade-off: email/password, magic links, passkeys or other providers improve accessibility but add setup, deliverability and abuse controls; Google-only excludes users without a supported account.
- Revisit when: public beta needs more login options; configure email verification, custom SMTP and recovery properly.

### ADR-010 — Invited cohort before open registration [Adopt]
- Problem: a public deployment is not the same as a safely operated public product.
- Decision: server-enforced beta admission, including database authorization, for the owner and invited friends; plan independent accounts from day one.
- Why: real feedback while controlling abuse, access, cost, privacy and support.
- Alternative/trade-off: open registration grows faster but requires readiness for unknown traffic and abuse; allowlists create access administration and must not be UI-only.
- Revisit when: isolation, privacy, export/deletion, monitoring, support and auth-abuse controls pass the open-beta gate.

### ADR-011 — Vercel initially, Netlify alternative; portable deployment [Adopt]
- Problem: deploy the web app quickly without hosting complexity.
- Decision: choose one hosting provider, standard Next.js, environment-based config, GitHub and lockfile; preserve ability to use alternative hosting/VPS.
- Why: free/low-cost pilot, CI deploy workflows, HTTPS and easy previews; avoids unnecessary infrastructure.
- Alternative/trade-off: self-hosting provides control but adds patches, uptime, routing, backups and security. Vercel/Netlify quotas/terms vary; personal free tiers may not support commercialization or future capacity.
- Revisit when: pricing, terms, data location, resource limits or operational needs change. Do not assume a free plan scales to 1M users.

## B. Data model and integrity decisions

### ADR-012 — Shared multi-tenant schema, not one database per account [Adopt]
- Problem: many accounts need privacy and independently owned data.
- Decision: shared tables with canonical owner UUID on challenges and ownership inherited by savings entries.
- Why: simpler schema, migrations, management and indexed access for thousands of tenants; privacy enforced at DB boundary.
- Alternative/trade-off: database/schema per tenant gives stronger physical/lifecycle isolation in some enterprise contexts but significantly increases operational complexity; shared tenancy has blast radius risk if auth/RLS is wrong.
- Revisit when: enterprise/legal isolation or measured noisy-neighbour requirements justify a different approach; test current tenant isolation before any invites.

### ADR-013 — Normalize profiles, challenges and entries [Adopt]
- Problem: a user may have multiple independent historical or future challenges.
- Decision: one profile per authenticated user, many challenges per owner, many entries per challenge; PKs/FKs and ownership.
- Why: clear relationships, no duplicated ownership or embedded arrays to rewrite, simpler analytics and referential integrity.
- Alternative/trade-off: storing arrays/JSON flags in user profiles is quick but complicates partial updates, history, reporting and concurrent edits. Normalized joins add query/index design.
- Revisit when: measurement proves selective denormalization helps; enforce parent/owner consistency if duplicating user IDs.

### ADR-014 — Generated slots instead of 365 incomplete database rows [Adopt]
- Problem: every user would otherwise allocate unused data before saving anything.
- Decision: generate sequence from immutable min/increment/count and overlay actual recorded entries.
- Why: no 365 empty rows/account, reduced storage/network writes, flexible ranges and templates.
- Alternative/trade-off: pre-generated rows can support custom nonuniform slots and slot-specific metadata; they add storage and creation overhead. Standard arithmetic sequence is enough initially.
- Revisit when: custom nonuniform amounts require challenge_slots or equivalent additive schema.

### ADR-015 — Immutable challenge parameters and template snapshots [Adopt]
- Problem: changing a template, currency or timezone should not rewrite history.
- Decision: retain template key/version and copied challenge parameters; preferences apply to future challenges.
- Why: saved amounts, reports and targets remain reproducible; users can safely change future settings.
- Alternative/trade-off: live references to one mutable template reduce duplication but can silently corrupt existing commitments. Immutability makes mid-challenge edits less flexible.
- Revisit when: explicit migration or challenge-edit feature defines how historical entries should behave.

### ADR-016 — Integer minor units plus ISO currency and exponent [Adopt]
- Problem: binary floating point cannot represent many decimal currency values exactly.
- Decision: store integer minor units (100 paise per INR rupee) and use exact calculations, validated bounds and currency-specific formatting.
- Why: deterministic arithmetic, constraints and reporting; avoids accumulated rounding errors.
- Alternative/trade-off: SQL numeric/decimal also supports exact math and may suit fractional units; JS floats are unsuitable for authoritative money totals. Bigint transport/formatting needs careful handling.
- Revisit when: new instruments/currencies need supported precision beyond current bounds; no implicit conversion between currencies.

### ADR-017 — UTC timestamp plus challenge-local effective date [Adopt]
- Problem: users across time zones and midnight boundaries need consistent history/streaks.
- Decision: trusted UTC creation timestamp plus local calendar saved_on derived from challenge IANA timezone.
- Why: event time and user-facing calendar answer different questions; DST and midnight handled consistently.
- Alternative/trade-off: browser timestamps are convenient but can be wrong; UTC-only dates misclassify some local activity. Storing effective date requires clear timezone policy and backdating decisions.
- Revisit when: travel or actual historical backdating needs explicit product behaviour; don't silently mutate past dates.

### ADR-018 — Database constraints as the final guard [Adopt]
- Problem: UI validation can be bypassed and parallel requests can race.
- Decision: PK/FK, bounds, amount validation, unique challenge_id + slot_number, stable origin key for initial setup.
- Why: two devices cannot record the same slot twice simply because both UI states looked available.
- Alternative/trade-off: checking existence before insert in JavaScript is susceptible to a time-of-check/time-of-use race. Constraints add small write cost and require migration review.
- Revisit when: changed challenge rules need a new constraint while preserving historical invariants. Never remove constraints merely to fix a test.

### ADR-019 — Transactional writes, revision and exact-entry undo [Adopt]
- Problem: stale retries, simultaneous saves, and undo after re-save can corrupt intent.
- Decision: narrow database commands, per-challenge serialization and revision token; undo by immutable entry ID, not just slot.
- Why: small transaction ensures save/undo and related data changes are all-or-nothing. Unique index handles duplicates; version detects stale intent. Example: phone removes entry A after PC re-recorded slot as B; stale request for A must not remove B.
- Alternative/trade-off: last-write-wins is easy but may discard intent; global locks unnecessarily serialize all users. Per-challenge locking can cause contention on unusually hot challenges and may require refetch on conflict.
- Revisit when: measured lock waits or new simultaneous-edit requirements justify different concurrency semantics.

### ADR-020 — Derive progress and status from confirmed entries [Adopt]
- Problem: storing mutable total alongside entries creates two values that can diverge.
- Decision: calculate counts, money, completion and remaining from confirmed canonical entries; revision is concurrency metadata.
- Why: correct after undo, duplicate requests and recovery; small per-challenge data set makes this practical.
- Alternative/trade-off: materialized summary can improve read performance but needs atomic maintenance, backfill and reconciliation.
- Revisit when: expensive report/list queries justify projections (ADR-028).

## C. Security and trust decisions

### ADR-021 — RLS plus least-privilege grants [Adopt]
- Problem: logged-in does not mean authorized to access every row.
- Decision: owner-based RLS on exposed tables, parent ownership on entries, controlled mutations, anon and other tenants denied, backend session verification.
- Why: direct API requests cannot bypass UI restrictions; defense-in-depth even if a route has a bug.
- Alternative/trade-off: server-only authorization can work when DB access is tightly closed but each endpoint must enforce it correctly. RLS adds policy design/testing and can need indexes for performance.
- Revisit when: additional roles/sharing are truly needed; add scope with explicit access tests instead of broadening all policies.

### ADR-022 — Constrained database commands, no routine service-role access [Adopt]
- Problem: exposing arbitrary table mutations or a bypass credential defeats invariants/RLS.
- Decision: authenticated user context; prefer invoker security or narrowly audited definer RPC where required; restrict direct writes, validate ownership and inputs, fixed search_path and limited execute grants.
- Why: one trusted mutation path for financial tracking logic; clients cannot self-assign owner, amount or date.
- Alternative/trade-off: a privileged admin client is easy to use but bypasses RLS and creates severe exposure risk. SQL RPCs require careful grants and test coverage; Next.js services still need authorization.
- Revisit when: genuinely authorized administrative/background tasks require minimal separately scoped privilege.

### ADR-023 — Explicit audit and privacy baseline [Adopt]
- Problem: savings data are private, and logging/analytics can accidentally leak them.
- Decision: collect minimal account info, no bank credentials, no raw tokens/amounts/emails in operational logs; redact errors; export and deletion path; restrict admin access.
- Why: reduced sensitive storage, blast radius and support obligations; user's trust.
- Alternative/trade-off: verbose telemetry may simplify debugging but requires retention, access control and careful consent; minimal logs can require controlled reproducible debugging.
- Revisit when: operational incident analysis needs a justified, privacy-preserving data point; avoid silently adding third-party analytics.

## D. Performance and scalability decisions

### ADR-024 — Index real query paths early [Adopt]
- Problem: account filters, date history and ownership joins must not scan every other tenant.
- Decision: composite owner/date index, unique challenge/slot index, challenge/date/time/id index; measure using actual query plans.
- Why: B-tree leading columns match common equality and sorting/range filters; prevents avoidable table scans.
- Alternative/trade-off: no indexes beyond PK may suffice tiny data; indexing everything reduces read cost for some paths but increases storage/write cost and maintenance.
- Revisit when: EXPLAIN/BUFFERS, slow-query metrics and actual filters show a missing index; remove redundant unused indexes only after verification.

### ADR-025 — Bounded reads and keyset pagination [Adopt]
- Problem: fetching all users, all years, or N+1 queries wastes resources.
- Decision: select required fields, scoped queries, stable sorted cursors for history, bounded list queries, batch data for visible screens.
- Why: predictable per-request effort; keyset avoids deep OFFSET cost and unstable pagination under insertions, provided sort/cursor are consistent.
- Alternative/trade-off: OFFSET is simpler for small static lists and numbered pages; keyset requires cursor design and cannot jump directly to arbitrary page without additional logic.
- Revisit when: UX truly needs random page access or query shapes change.

### ADR-026 — No aggressive polling; explicit synchronization [Adopt]
- Problem: frequent requests multiply cost without improving a rarely changed dashboard.
- Decision: fetch on load, focus/reconnect, navigation and after a mutation; user can refresh.
- Why: each device sees latest data when needed without persistent connections or repeated idle queries.
- Alternative/trade-off: real-time subscriptions give instant remote updates but add connections, authorization and event handling. UI may briefly be stale until focus/refetch.
- Revisit when: users need live cross-device updates or collaboration; scope subscriptions to authorized challenge.

### ADR-027 — SQL aggregation before precomputation [Adopt]
- Problem: reports require sums/counts by date, and individual standard challenge has <=365 recorded entries.
- Decision: use indexed per-challenge aggregation or one bounded data set, fill zero days locally.
- Why: database is built for aggregation; no duplicate mutable state and no need for per-day queries.
- Alternative/trade-off: precomputed monthly totals reduce read effort when many expensive reports repeat, but add write amplification and consistency complexity.
- Revisit when: query timing and repeated reads show a genuine bottleneck.

### ADR-028 — Daily and challenge summary tables, introduced additively [Defer until evidence]
- Problem: large or frequently repeated reports/list summaries may repeatedly scan historic records.
- Decision: optional daily_savings and challenge_summary with parent keys, counts/totals/revision and RLS; update in same transaction for actual insert/delete; backfill safely and reconcile.
- Why: reads can become cheaper; daily rollups support week, month, quarter, year. Canonical entries allow rebuild.
- Alternative/trade-off: materialized views are useful for delayed analytics but refresh may not provide immediate personal totals; caching raw query output doesn't solve expensive cold queries. Summary tables create extra writes and consistency/recovery work.
- Revisit when: report/query metrics, load tests and cost demonstrate benefit. Test duplicate writes and undo transitions before switching reads.

### ADR-029 — Redis cache-aside only after measurement [Defer]
- Problem: repeated expensive immutable/read-mostly results can waste DB capacity.
- Decision: when justified, private server-side cache keys scoped by owner, challenge, trusted revision and interval; ownership check first; TTL, version invalidation and DB fallback.
- Why: reduces repeated expensive work; revision prevents old results being mistaken for current state. Cache is disposable, never authoritative.
- Alternative/trade-off: Postgres page cache, indexes and bounded queries may already be faster/cheaper. Redis adds latency, invalidation, eviction, cost and cross-tenant leak risk. User-specific dashboards often have low cross-user hit reuse.
- Revisit when: measured hit rate/latency/cost experiment demonstrates improvement; remove cache if not worthwhile.

### ADR-030 — Managed connection pooling, no uncontrolled SQL clients [Adopt/Defer]
- Problem: serverless instances can rapidly exhaust direct Postgres connections.
- Decision: use Supabase Data API initially; if direct SQL later, choose appropriate managed pooler/driver and cap connections.
- Why: reuse sessions/connections and avoid opening one new DB session per incoming request.
- Alternative/trade-off: persistent server can manage a local pool; transaction pooling has restrictions, and provider-specific details need verification.
- Revisit when: direct query workloads or connection saturation justify architecture changes; measure actual pool usage.

### ADR-031 — Scale by workload, not headline account count [Adopt]
- Problem: registered users alone do not reveal concurrency or infrastructure need.
- Decision: capacity model based on daily active users, requests, peak RPS, query costs, storage/backup growth and target latency; load test staging.
- Why: 1 million accounts can mean very different demand levels; prevent unjustified cost and false promises.
- Alternative/trade-off: designing for worst-case immediately can avoid some emergency upgrades but wastes resources and learning time before demand exists.
- Revisit when: measured traffic or future launch changes assumptions; update the architecture model and paid-plan decision.

### ADR-032 — Vertical scaling before replicas, partitioning or sharding [Defer advanced infrastructure]
- Problem: large row counts and peak requests may eventually exceed comfortable single-DB capacity.
- Decision: start one database; optimize SQL/projections, then compute/storage/pooling; read replicas only for acceptable freshness, partition/shard only after evidence.
- Why: simpler consistent writes and operational recovery; tenant-scoped schema and additive changes preserve options.
- Alternative/trade-off: replicas introduce lag; partitioning can affect constraints and migrations; sharding introduces routing and cross-shard complexity. Higher compute costs money.
- Revisit when: real metrics show bottlenecks and tests show the next option improves them. 100K/1M support is an aspiration, not proven capacity.

## E. Reporting, gamification and engagement decisions

### ADR-033 — Calendar reports and transparent denominators [Adopt]
- Problem: users need meaningful daily, weekly, monthly, quarterly and yearly insights.
- Decision: challenge-local dates, Monday-start weeks, calendar boundaries, clearly labeled date intervals, unique active days and zero-inclusive elapsed-day averages.
- Why: comparable, reproducible reports; don't confuse deposit count with days or slot progress with monetary progress.
- Alternative/trade-off: rolling 7-day/30-day views may be useful but answer a different question; extra options can clutter UX.
- Revisit when: beta requests custom intervals or configurable week start.

### ADR-034 — Streaks based on unique saving days [Adopt for P1]
- Problem: multiple deposits should not inflate a consistency streak or create pressure.
- Decision: at least one confirmed entry per date; today or yesterday while today is open; missed full day breaks; undo may change streak; optional separately defined weekly consistency.
- Why: measures habit, not volume; deterministic from canonical dates.
- Alternative/trade-off: consecutive slots are easy to count but wrong for flexible challenges; cached streak counters can be invalid after undo. Streak freeze adds special rules and is deferred.
- Revisit when: feedback reveals daily streak is too punitive or freeze requirements are clear.

### ADR-035 — Deterministic, versioned achievements [Adopt for P1]
- Problem: users should receive achievements once and understand why.
- Decision: explicit milestone rule definitions with unique identities and optional durable awards; distinguish historic award vs current qualification.
- Why: repeatable tests, no duplicated notification/award, undo can be handled consistently.
- Alternative/trade-off: compute all badges live is initially easy; persisting awards remembers dates but needs revocation rules.
- Revisit when: award display, notifications and undo semantics are finalized.

### ADR-036 — Budget-bound suggestions without an AI service [Adopted, planner UI superseded by ADR-071]
- Problem: user wants help choosing remaining amounts within a daily budget.
- Decision: deterministic bounded selection of distinct available slots with sum <= user-entered amount; no automatic saving.
- Why: arithmetic logic is cheaper, testable, explainable and avoids external AI cost/data sharing.
- Alternative/trade-off: exact subset-sum optimization can get expensive with extreme ranges; simple greedy or bounded solution may not maximize every budget but should show honest suggestion and limits.
- Revisit when: real challenge shapes require a better tested algorithm; never recommend borrowing or exceeding user budget.

### ADR-037 — Opt-in PWA and async reminders after MVP [Defer to P2]
- Problem: streak reminders and installability improve convenience, but mobile push is not universal.
- Decision: PWA manifest/service worker, permission only on opt-in, configurable timezone/quiet hours; later durable outbox, retries and deduplicated workers.
- Why: native-like phone experience without separate apps; reminder processing remains reliable and distinct from core saving writes.
- Alternative/trade-off: synchronous notifications block user operations; native app adds platform development; service worker can cache stale assets; browser/OS permissions and delivery vary.
- Revisit when: MVP is trusted and devices are tested; don't promise push delivery without platform verification.

## F. Engineering process and operation

### ADR-038 — SQL migrations, additive schema evolution [Adopt]
- Problem: manually changing production tables makes environments inconsistent and upgrades risky.
- Decision: versioned migrations reviewed in Git; expand/backfill/contract for major changes; backups and rollback/roll-forward plan.
- Why: reproducibility, safer evolution; existing user records stay intact.
- Alternative/trade-off: ad hoc dashboard changes are quick but untraceable; migration planning takes time and some changes lock tables.
- Revisit when: schema changes; document potential locks, backfill safety and compatibility.

### ADR-039 — Tests as proof of behaviour, not as decoration [Adopt]
- Problem: UI can look correct while authorization, retries, dates or arithmetic are wrong.
- Decision: pure domain unit tests, actual A/B account RLS/API integration tests, browser/device manual/end-to-end checks, staging load tests as needed.
- Why: detect regressions, demonstrate isolation and concurrency, let owner confidently review AI-generated code.
- Alternative/trade-off: manual-only testing is quick but not repeatable; exhaustive test suites can become brittle. Prioritize critical invariants and meaningful edge cases.
- Revisit when: bug or incident reveals an uncovered invariant; add a regression test.

### ADR-040 — Observability, backups and recovery before friends beta [Adopt]
- Problem: real users depend on data and need reliable recovery/error feedback.
- Decision: minimal safe logs/metrics, cost alerts, recovery/export/deletion path, protected backups and tested restore based on plan capability.
- Why: understand actual bottlenecks, respond to incidents and avoid silent loss or runaway cost.
- Alternative/trade-off: advanced observability/backup paid tools may improve guarantees but add cost and data handling; free plans may offer insufficient recovery guarantees. Never represent an untested backup as recoverable.
- Revisit when: beta/public scope expands, cost/recovery objectives change or incidents require improvements.

### ADR-041 — CI and staged releases [Adopt]
- Problem: unreviewed AI-generated changes can break production.
- Decision: lockfile, lint/build/tests, review diffs, local/staging test data, controlled deployments and feature flags when useful.
- Why: repeatable changes and safer migration. No automatic public release or destructive operations without owner approval.
- Alternative/trade-off: deploying every change directly is fast but higher risk; too many environments are expensive early.
- Revisit when: release frequency and user scale warrant stronger staged rollout/rollback.

### ADR-042 — AI as pair programmer and mentor [Adopt]
- Problem: AI can generate working code while the owner learns very little.
- Decision: teach decisions before large changes, explain actual code after, offer meaningful optional hands-on exercises, validate and track learning.
- Why: owner develops practical system design, backend, debugging and review skills; future maintainability is better.
- Alternative/trade-off: full automation is faster in a deadline; full tutorial mode slows delivery. Balanced default teaches one or two consequential concepts without explaining every line.
- Revisit when: owner requests a faster or more guided mode. Learning remains collaborative, not a mandatory quiz gate.

## G. Learning syllabus tied to development phases

| Milestone | What to learn | Suggested hands-on task | Proof of understanding |
| --- | --- | --- | --- |
| Foundation | App Router, client/server components, env vars, auth vs authorization, OAuth/session flow | Create project/Supabase settings; trace one log-in request | Explain where session is checked and where RLS protects rows |
| Database | PK/FK, normalized schema, indexes, constraints, migrations, SQL and RLS | Write/review one SELECT policy or migration in local sandbox | Attempt allowed/denied reads with A and B |
| Core challenge | Pure functions, safe money arithmetic, validation, transaction and concurrency | Implement or test target calculation and slot bounds | Explain why two simultaneous clicks yield one entry |
| UI + cross-device | State vs server state, loading/errors, focus refetch, accessibility | Implement a filter or an error state; test phone and PC | Explain what happens after a failed write and stale state |
| Analytics | SUM, GROUP BY, date ranges, query plans, averages and pagination | Write daily report query and run EXPLAIN on staging or local | Compare canonical entry sum to daily breakdown |
| Gamification | Streak algorithms, edge cases, versioned rules, unit tests | Implement streak calculation or add undo test | Explain why five deposits on same day count as one streak day |
| Scaling | Read models, cache-aside, invalidation, connection pooling, load and observability | Compare indexed query plans; rebuild summary on synthetic data; simulate cache miss | Explain trade-offs, measure before/after and validate correctness |
| PWA + public release | permissions, scheduled jobs, retry/idempotency, privacy and recovery | Test notifications and restore/export using test data | Describe failure and recovery paths, no unsupported guarantees |

Exercises are optional and adapt to the owner's current knowledge. Never ask the owner to share secrets, run unsafe SQL, test against other people's production data or do routine boilerplate solely to prove learning.

## H. Decision record template for future changes

Append a concise record with a stable next ID. Do not rewrite history; if a decision changes, mark it superseded and link the new ID.

```markdown
### ADR-NNN — <decision title> [Proposed | Adopt | Defer | Superseded]
- Date / phase:
- Problem / context:
- Decision:
- Why (requirements, assumptions, evidence):
- Alternatives considered:
- Trade-offs and failure modes:
- Security, privacy, data and cost implications:
- Verification plan / actual results:
- Migration or rollback plan, if needed:
- Revisit trigger:
- Learning takeaway / relevant files:
```

Record significant decisions, not every CSS class, variable name or routine implementation detail. If uncertain, label the assumption and say how to verify. A new dependency, schema/authorization change, architectural choice, business-rule interpretation, paid service or meaningful performance change should generally have an ADR. Use official docs and real test/metric evidence for current APIs or performance decisions. If a design differs from approved requirements, ask the owner before making material changes.

### ADR-043 ? Development Google sign-in and temporary admission [Adopt; temporary email admission superseded by ADR-045]
- Phase 1.3, 2026-12-28. Validate OAuth before the schema and invitation tables exist.
- Keep sign-in development-only. Use Supabase SSR PKCE with a fixed localhost callback and fixed destinations. Proxy refreshes cookies. The account page calls getUser and checks a confirmed Google identity against a private development email list.
- Google test users alone cannot enforce application admission. A verified token alone can outlive a revoked session. The extra Auth request adds latency and denies access during outages.
- The list cannot prevent Supabase Auth account creation or grant database access. Use local-scope sign-out so another device stays signed in. Never log callback codes or personal details.
- Verify with offline policy tests, a signed-out browser and a real sign-in, reload and sign-out. Empty the list to close development access.
- Replace the list with database admission and revocation enforced by RLS and RPCs before beta. Review callback origins separately before enabling production.
- Phase 1.5 update: the email allowlist was removed and replaced by database admission in ADR-045. The local-only OAuth guard and fixed redirect rules remain in force.

### ADR-044 ? Standard challenge v1 and local migration verification [Adopt]
- Phase 1.4, 2026-12-28. Apply ADR-013 through ADR-018, ADR-021, ADR-024 and ADR-038 before opening application access.
- Limit v1 to INR, USD, EUR and GBP with exponent 2, 365 slots, one-unit minimum and increment, and 365 inclusive calendar days. A leap day counts like any other date. The owner?s preferred dates are onboarding inputs.
- A row check validates a single challenge. Entry amounts and dates depend on another row, so an invoker trigger locks that challenge, checks its state, and derives both values using its terms and the database clock. Entries are immutable. The later command layer must still verify ownership and revision before writing.
- Fixed v1 checks avoid a general currency catalogue or mutable template table. Add supported currency/exponent pairs and new template versions in reviewed migrations without changing existing commitments.
- A disposable PostgreSQL cluster avoids a Docker dependency and keeps synthetic deletes away from hosted data. Both local installs passed, including application role denial. The Auth stub cannot verify hosted grants, API behaviour or real tenant isolation. Require those checks during the hosted rollout.

### ADR-045 — Database-enforced beta admission and read-only RLS [Adopt]
- Phase 1.5, 2026-12-28. Replace the server-only email allowlist with admission tied to the Supabase Auth user UUID, because sign-in and authorization are separate decisions and every private table must be protected at the database boundary.
- `public.beta_admissions` stores one row per approved UUID with `admitted_at` and optional `revoked_at`. The owner approves after the first Google sign-in, using the UUID shown on `/pending` or in Supabase Auth. Only privileged project SQL can insert or update admission rows. Trigger-written `private.admission_events` records approval, revocation and re-approval with timestamp and database role.
- `public.is_admitted()` is a security-invoker SQL function with fixed empty search_path, no parameters and `auth.uid()` as its only identity input. The admission table's RLS lets an authenticated user read only their own row, so the function needs no elevated privilege. Execute is granted only to `authenticated`.
- Authenticated users receive SELECT only on the admission table and the three application tables. RLS policies require admission and ownership; entries additionally require ownership of the parent challenge. Writes remain closed until Phase 1.6 commands create a controlled path. The callback no longer checks email or signs out unapproved users; protected pages route them to `/pending`.
- Alternatives considered: keeping the email allowlist (not enforced by the database, stale on email change, requires deployment to edit); a security-definer helper (unnecessary privilege when RLS can expose the caller's own admission row); approving by email before first sign-in (requires knowing the account email in advance and couples access to mutable contact data); an admin UI or service-role client (larger attack surface, deferred). The chosen approach requires manual UUID handling and still allows unapproved accounts to exist in Supabase Auth, but they receive no application rows.
- Revocation hides reads immediately on the next database request and sends the next `/app` request to `/pending`; it does not delete Auth identity, saved data or immediately expire an already-issued Auth session. The audit log captures the database role rather than a named human because approval runs through the project owner's Supabase tooling. Review this when an admin workflow is added.
- Verified locally with disposable PostgreSQL 16.15: both clean installs passed schema constraints, approved A/B isolation in both directions, unapproved and revoked empty results, anonymous denial, write denial, re-approval and audit rows. The development project received migration `20261228000200`; catalog checks showed RLS and one policy on each public table, and anonymous API reads/RPC returned 401/42501. Mocked browser checks covered pending, approved, revoked, database failure and signed-out routes.
- Live two-account verification on 2026-12-28 used two approved Google test accounts and marked temporary profile, challenge and entry rows. Direct Data API requests confirmed own-only admission/profile/challenge/entry reads, empty results for guessed cross-tenant IDs, HTTP 403 on every direct write attempt with no data change, and immediate loss of reads for a revoked account while the other tenant stayed unaffected; re-approval restored access. Every temporary challenge, entry and profile was removed (zero remained). The private audit log retains the test's approval, revocation and re-approval events, and both test accounts remain approved for development.
- Revisit when an admin approval workflow, public beta onboarding or additional authenticated roles are introduced. Keep database checks authoritative wherever approval is changed.

### ADR-046 — Narrow security-definer RPCs for savings writes [Adopt]
- Phase 1.6, 2026-12-28. Direct table grants remain SELECT-only after Phase 1.5, but the app needs to create the initial challenge, record an entry and undo an exact entry without exposing bypassable table writes.
- Add three fixed command functions: `create_initial_challenge`, `record_savings_entry` and `undo_savings_entry`. Each is `security definer`, pins `search_path = ''`, derives the user from `auth.uid()`, explicitly checks active admission and ownership, validates inputs and is executable only by `authenticated`. Trigger-derived amounts/dates and existing constraints remain the final validators.
- Save and undo acquire `FOR UPDATE` on the owned challenge row. Entry existence is checked before revision conflict so a stale retry for an already-recorded slot returns `already_recorded`; stale changed-state commands return `conflict`; undo targets an immutable entry ID and never touches a replacement.
- Why security definer: granting direct INSERT/UPDATE/DELETE would expose a second write path that could bypass revision checks and idempotency rules. Why not all security invoker: invoker functions cannot write while direct grants stay closed. Why not a privileged backend: routing writes through a service-role Next.js server would add a secret and bypass RLS, contrary to ADR-022.
- Trade-offs/failure modes: definer functions run with the migration owner's privileges, so any future edit must preserve the explicit admission/ownership checks, empty search path, schema qualification and narrow execute grants. They live in the exposed `public` schema as intended RPCs; `anon`/`PUBLIC` have no execute grant. A failed trigger rolls back the statement and revision bump together. Command functions return JSON status plus data for expected outcomes, while invalid input raises SQLSTATE `22023` and unadmitted callers raise `42501`.
- Verification: disposable PostgreSQL 16.15 passed command contracts on both fresh databases, including idempotent challenge creation/profile preferences, invalid inputs, duplicate/slot/revision cases, future/archived statuses, exact undo/re-save isolation, cross-tenant and unapproved/anonymous denial, catalog privilege/search-path checks and a two-connection same-slot race producing exactly one entry and one revision bump. The development project received migration `20261228000300`; hosted catalog checks confirmed definer/search_path/execute-grant settings and read-only table grants. Live two-account RPC tests passed against the Data API for creation, duplicate/conflict/invalid slot cases, exact undo/re-save isolation, cross-tenant not_found, direct table insert denial (403), revoked-account denial (403) and restored access; temporary rows were cleaned up with zero remaining.
- Revisit when archive/delete commands, custom challenges or additional roles arrive. Keep direct table writes revoked and add new narrow commands rather than broadening grants.

### ADR-047 — Server-authoritative core UI and reusable native-based form controls [Adopt]
- Phase 2, 2026-12-28. Turn the verified read/RPC foundation into the core personal MVP screens without adding new tables or loosening database access.
- Server Components load the signed-in user's initial challenge (`origin_key = "initial"`), profile and at most 365 entries through the cookie-scoped Supabase client, so RLS applies. Server Actions re-check session/admission, validate form fields, call the existing Phase 1.6 RPCs and revalidate `/app` and `/app/history`. The client grid/list only handle filters, dialogs and form state; no successful save is shown before the database confirms and refreshed server data renders.
- Reusable form components wrap native `<input>`, `<select>` and `<input type="date">` with consistent labels, hints, error linkage, touch sizing and focus rings. Dark-mode correctness comes from `color-scheme` and explicit native option colors rather than a custom calendar. Only the timezone selector is a custom searchable combobox: it shows `Zone (GMT offset)`, filters and ranks city/region/alias/offset matches (for example `In` ranks `Asia/Kolkata (GMT+5:30)` first), canonicalizes legacy aliases and supports arrow keys, Enter, Escape, Tab and click-outside.
- Money display uses deterministic per-currency locales (INR `en-IN`, USD `en-US`, EUR `en-IE`, GBP `en-GB`) and integer minor-unit arithmetic so server and client render identical strings; date-only values are formatted in UTC. Rich user-locale preferences remain a future settings concern.
- Alternatives considered: client-side Supabase writes would duplicate session/admission checks and fragment error/revalidation handling; optimistic updates conflict with the product rule to wait for confirmed writes; custom date/select widgets for every field add substantial keyboard, mobile, ARIA and parsing risk for little MVP value; hardcoded `Asia/Kolkata` text input failed discoverability and GMT context.
- Trade-offs/failure modes: each write requires a server roundtrip and revalidation before the UI updates; the custom timezone combobox is the main interactive component requiring regression coverage; the UI exposes only the `initial` challenge and bounded 365 entries even though the schema supports more; timezone offset labels reflect the current date, not a selected future date.
- Verification: 26 Node tests cover currencies/formatting, slot/target arithmetic, progress, dates/timezones, statuses, validation, action parsers and timezone choices. Disposable PostgreSQL suite, lint and build passed. A real Chrome run on the development Supabase project using the second approved account verified setup validation, timezone search (city and `In` alias), challenge creation, grid filters, confirmation/undo dialogs, refresh persistence, mobile/desktop and light/dark layouts, keyboard dialog focus/Escape, history undo and cleanup with zero temporary rows left. Production deployment remains Phase 3.
- Revisit when adding settings/localization, multiple or custom challenges, pagination beyond the standard challenge, or a broader custom design-system widget library.

### ADR-048 — Explicit auth flag, configured OAuth origin and discoverable privacy notice [Adopt]
- Phase 3, 2026-12-28. Prepare the app for the temporary Vercel deployment without exposing authenticated routes until deployment configuration is deliberate.
- Replace all `NODE_ENV` route guards with `SAVELOOP_AUTH_ENABLED === "true"`. `SAVELOOP_APP_ORIGIN` supplies the trusted public origin for OAuth `redirectTo` and callback destinations; it accepts HTTPS origins or loopback HTTP for local development and rejects credentials, paths, queries and fragments. Sign-in fails closed with the setup error when the origin is missing; the callback returns 500 when misconfigured. Request host headers are never used to build redirects.
- Add `/privacy` with plain-language manual-tracker/privacy content, a footer notice/link on authenticated app pages and a welcome-page link. No analytics or trackers are added. README documents Vercel env vars, Supabase redirect URLs, Google OAuth origins, deployment verification and data-safety steps before inviting friends.
- Alternatives considered: using `NODE_ENV` (couples a product/security switch to framework mode and cannot deliberately enable previews or disable a production deploy); deriving the callback from `request.nextUrl.origin`/Host (host-header/open-redirect risk); hardcoding the Vercel URL (temporary domain and environment drift); always enabling auth routes (would expose a half-configured flow before env/OAuth setup).
- Trade-offs/failure modes: enabling or changing the origin requires environment updates and a redeploy; `NEXT_PUBLIC_*` variables are embedded at build time; the current production deployment still uses the development Supabase project and its free-tier limits; a misconfigured origin shows the setup error rather than falling back to a host header. Public beta still needs self-service export/deletion, terms and abuse controls.
- Verification: 28 Node tests (including explicit flag and origin validation) pass; lint passes. Production-mode checks passed locally: flag disabled serves welcome/privacy and redirects app routes home; flag enabled reaches login/protected redirects in Chrome, renders Google sign-in, serves privacy, and callback errors redirect to the configured origin with no-store/referrer headers. Hosted Vercel env/OAuth/Supabase redirect configuration, live URL sign-in, cross-device persistence and backup/deletion drills remain owner-verified rollout steps.
- Revisit when a custom domain or production Supabase project replaces the temporary development deployment, or when self-service account export/deletion and formal privacy terms are introduced.

### ADR-049 — Zero-entry challenge reset and mobile/loading polish [Adopt]
- Phase 3 polish, 2026-12-28. A live owner created the default 1 Jan 2027 challenge before its start date and could not test saving or correct setup without editing immutable challenge terms; mobile setup fields also overflowed on iOS and every route flashed a full-screen Suspense fallback.
- Keep challenge terms immutable once savings exist, and keep multiple/additional challenges deferred. Add one narrow `reset_empty_initial_challenge(p_challenge_id, p_expected_revision)` security-definer RPC (fixed empty search_path, authenticated EXECUTE only) that requires active admission, ownership of the `initial` challenge, matching revision, row lock and zero entries. The dashboard shows a confirmed **Reset challenge** action only when zero entries exist; success returns to `/app/setup`. Any existing entry blocks reset with `not_empty`.
- Shared field wrappers now enforce `w-full min-w-0 max-w-full`, selects use `appearance-none` with a custom chevron, and iOS Safari gets an appearance/width guard for date inputs. App headers/footers render statically outside Suspense and dynamic content streams behind a layout-matching skeleton; login/pending fallbacks share the app background.
- Alternatives considered: allowing arbitrary date/currency edits (would break immutable history once entries exist); allowing delete from UI with entries (data loss risk); adding multiple challenges now (P2 scope, more UI/schema work); fully custom date/select widgets (a11y/mobile risk); caching auth reads to hide fallback (stale/security risk).
- Trade-offs/failure modes: a zero-entry reset deletes the challenge row and returns to setup, losing only its name/preferences; the profile remains; users cannot reconfigure a challenge once the first entry exists; the loading skeleton still appears briefly on dynamic navigation but no longer blanks the screen; iOS fixes need confirmation on a physical iPhone.
- Verification: disposable PostgreSQL tests on both fresh databases cover reset success, stale conflict, non-empty refusal, cross-tenant not_found, non-initial refusal, unapproved/anonymous denial and function privileges/search_path; migration `20261228000400` is applied to development Supabase with matching history. Chrome local test verified 231px equal field widths at 320px and 301px at 390px, no overflow, reset dialog cancel/confirm, redirect to setup, and zero leftover test rows. Production builds and 28 unit tests/lint passed. Manual backup/restore/deletion runbook added to README using Supabase CLI/dashboard; live iPhone recheck and backup/deletion drills remain owner actions.
- Revisit when first-entry immutability UX needs clearer explanation, when multiple/custom challenges arrive, or if the manual backup drill shows a need for an in-app export action.

### ADR-050 — Root `/` as authenticated home and branded auth skeleton [Adopt]
- Phase 3 follow-up, 2026-12-28. `/app` added an unnecessary segment for a single-dashboard personal app and the root `/` redirected signed-in users through `/login`, so Back from `/privacy` flashed the bare “Checking your session…” fallback.
- Use `/` as the home: when `SAVELOOP_AUTH_ENABLED=true`, signed-in admitted users with a challenge see the dashboard; no challenge goes to `/setup`; pending goes to `/pending`; anonymous goes to `/login`. When auth is disabled, `/` remains the public welcome screen. Setup is `/setup`, history is `/history`; `/login`, `/pending` and `/privacy` stay. Old `/app`, `/app/setup` and `/app/history` URLs redirect via `next.config.mjs`.
- Server actions move to `src/app/actions.js` and revalidate `/` and `/history`; the OAuth callback returns `/`; the proxy matcher includes `/`, `/setup` and `/history` and only redirects protected paths when auth is disabled. `/login` and `/pending` use a branded `AuthSkeleton` (logo + card skeleton + screen-reader status) instead of bare centered checking text.
- Alternatives considered: keeping `/app` for a future public landing page (premature; no marketing page yet); `/dashboard` (equally extra for a single dashboard; revisit if `/` becomes public marketing); rendering sign-in directly at `/` (couples anonymous and authenticated shells; explicit `/login` is simpler for tests and OAuth redirects).
- Trade-offs/failure modes: old bookmarks rely on redirects; root `/` behavior is selected at deploy time from `SAVELOOP_AUTH_ENABLED`, so changing the flag requires a redeploy; app/loading skeletons can still appear briefly on dynamic navigation but now match layout and preserve header/footer; public welcome exists only when auth is disabled.
- Verification: 28 Node tests (OAuth callback expected `/`), disposable database suite and lint pass; local Chrome checks confirmed old `/app*` redirects, `/` → `/setup` for a signed-in account without a challenge, setup → dashboard at `/`, header/History links to `/history`, Privacy → Back returning to the dashboard at `/`, reset returning to `/setup`, cleanup with zero leftover rows, and fresh anonymous `/login` rendering the sign-in form without bare checking text. Production-mode local checks passed in both modes: disabled serves welcome/privacy and redirects protected/old paths home; enabled sends `/login`, `/`, `/setup`, `/history`, `/pending` and old `/app*` routes to the login screen in Chrome, with callback errors targeting the configured origin. Live Vercel redeploy verification remains in the deployment checklist.
- Revisit when a public marketing homepage is introduced (then move the app to `/app` or `/dashboard` or a separate host) or if route-level loading needs further optimization.

### ADR-051 — Liqui liquid-glass surfaces and Base UI filter tabs [Adopt]
- Phase 3 follow-up, 2026-12-28. The flat white/deep-teal UI felt static, and the request was iOS-like liquid glass for the filter motion and surfaces without adopting TypeScript or the shadcn CLI.
- Install `@liqui-design/glass` (MIT refraction kernel) and `@base-ui/react`; port Liqui's Tabs anatomy to plain JavaScript (`GlassTabs.js`) and wrap reusable surfaces and pills (`GlassSurface.js`, `GlassPill.js`, `glassStyles.js`). No shadcn CLI, TypeScript, backend or data-model changes.
- `globals.css` imports Liqui's tokens and overrides `--lq-*` for SaveLoop's light/dark palette (`prefers-color-scheme`); `.app-ambient` adds a fixed single-hue teal studio-light gradient with fine SVG grain (fixed pseudo-elements, so it stays behind viewport content without scroll jitter). Filter tabs are a Base UI tablist with `activateOnFocus`, real tab semantics, equal-width segments and a Liqui glass capsule indicator transitioning only `translate` (260 ms `cubic-bezier(0.3,1.05,0.35,1)`; `motion-reduce` disables travel). Labels/counts stay text-only; selected icon-pack glyphs were removed after visual review because they added noise at 18–20px, so no icon-pack assets are vendored.
- Glass covers summary/callout/reset/history/setup/privacy/auth cards, record/undo/reset dialogs (card recipe, `elevated`, lighter dimming scrim so the page refracts through), header History/Sign out actions, the Reset trigger, dialog cancel pills, History empty-state **Go to the grid**, **Try again** and the Privacy **Back to SaveLoop** pill. Destructive confirm buttons (**Reset challenge**, **Undo saving**) are red-tinted liquid glass pills via `GlassPill tone="danger"` with white text. `globals.css` defines the dynamic `--system-red` token (`#ff383c` light / `#ff4245` dark, also mapped to `--lq-danger`); the pill's top tint stop uses it directly (`--danger-glass-hi`) and the lower stop (`--danger-glass-lo`) is a `color-mix` with deep red so white labels keep contrast at frost 0.84. Positive primary actions (**Create challenge**, **Mark as saved**, **Continue with Google**) and form inputs stay solid for contrast and usability. Radius scale: 24px glass surfaces, 16px fields/inset tiles/alerts, full-pill controls and tabs. Chromium renders live refraction; Safari/Firefox receive Liqui's frosted fallback.
- Alternatives considered: the earlier custom CSS/WAAPI droplet approximation (less convincing, weaker Safari support); `liquid-glass-react` (Chromium-only displacement, another dependency); installing Liqui's TSX via shadcn (violates JavaScript/no-shadcn constraints); keeping icon-pack glyphs (dropped after review); glass inputs (hurt typing and autofill contrast).
- Trade-offs/failure modes: each glass surface adds backdrop-filter/SVG-filter work; the long history card is the heaviest surface, so its row Undo buttons and the 365 grid slots stay plain, and low-end mobile jank should trigger a frosted/clear downgrade. The ambient studio light is tuned for the centered content column and uses a grain data URI; a new layout or loud display could make it look busy. `AppHeader` must import class strings from the non-client `glassStyles.js` so Next.js does not replace them with a client reference. Production glass uses `color: var(--lq-text)` from Liqui's base layer; token overrides stay in `globals.css` after Liqui's token import. The earlier gold confirm buttons turned white-on-white on dark hover; destructive actions now use systemRed glass pills with white labels, fixed padding and dark-safe hover overlays. Pure `#ff383c`/`#ff4245` with white text is only ~3.5–3.6:1, so the bright hex is the token/highlight stop and the lower gradient stop is deepened; if brand ever requires a flat literal systemRed fill, switch the light label to dark ink to stay readable.
- Verification: 28 Node tests, lint and production build pass; a local production server rendered `/setup` with two visible refracting glass surfaces and no console errors. Chrome covered 1280/1965px desktop and 390/320px mobile in light/dark: no horizontal overflow or tab clipping, History/Sign out 44px pills, padded Reset trigger, keyboard arrow activation, focus-visible rings, reduced motion, indicator landing exactly (dx=dw=0), glass Go to the grid / Try again / Back to SaveLoop CTAs, dialog glass recipe at 0.625 tint opacity, danger pills at 48px height with 20px padding and no text overflow, `--system-red` resolving to `#ff383c` (light) / `#ff4245` (dark) with `--danger-glass-hi` equal to it and readable hover overlays, record/undo/history/reset flows, and zero leftover test-account rows with the owner challenge intact. Live Vercel deployment and physical iPhone visual check remain in the deployment checklist.
- Revisit when heavier glass pages show jank on low-end phones (downgrade large lists or use `material="clear"`), when Safari ships backdrop refraction, or when the layout stops being centered.

### ADR-053 — Fresh Mumbai Supabase project and custom production domain [Adopt]
- 2026-12-29. The original Supabase project was created in West EU (Ireland) by mistake while the owner is in India. Even after cutting round trips (ADR-052), saves still paid cross-continent latency locally and on Vercel (Vercel Functions were in `iad1`, the database in `eu-west-1`). The owner also wanted a real subdomain of their own domain instead of the `saveloop-green.vercel.app` alias.
- Create a fresh Supabase project `saveloop-dev` in Mumbai (`ap-south-1`), apply the four existing migrations with the pinned CLI (`npx supabase db push --remote --skip-vault`), configure Google OAuth on the new project (adding the new Supabase callback URI in Google Cloud), sign in once, approve the owner's new user UUID in `beta_admissions`, and start with fresh data. The owner chose not to migrate the old test challenge/entries (one test challenge with 5 entries). Delete the old Ireland project after verifying the new one.
- Set Vercel Functions Region to Mumbai (`bom1`) and redeploy. Move the production origin to `https://saveloop.tecknoking.com`: Hostinger DNS CNAME `saveloop` → Vercel's project-specific target `4f2e53e15d7608f8.vercel-dns-017.com` (generic `cname.vercel-dns.com` initially worked but showed a “DNS Change Recommended” warning), Vercel Domains adds only the subdomain to Production, `SAVELOOP_APP_ORIGIN` becomes the custom origin, and Supabase URL Configuration sets Site URL `https://saveloop.tecknoking.com` with redirect URLs for the custom domain and `http://localhost:3000/auth/callback`. Google OAuth's redirect URI remains the new project's Supabase callback; the blog's apex/`www` DNS records are untouched.
- Alternatives considered: keeping the Ireland project (no migration work but permanent latency from India); changing the region in place (Supabase projects are region-bound); migrating auth users/test data (unnecessary for one owner account; fresh sign-in is simpler and avoids copying Supabase-managed auth schema); adding both `saveloop.tecknoking.com` and `saveloop.tecknoking.in` (one canonical origin is simpler); running Vercel Functions near Ireland (would still leave local India→Ireland round trips slow).
- Trade-offs: new project ref/keys must be updated in `.env.local`, Vercel and Supabase/Google auth settings; previous Ireland sessions and test rows are gone; every fresh project requires the owner to sign in once and insert their new UUID into `beta_admissions`; the old `saveloop-green.vercel.app` alias still resolves to Production but login should use the custom domain because cookies and `SAVELOOP_APP_ORIGIN` are domain-bound; deleting the old Ireland project is irreversible. Supabase database size/disk baseline (~27 MB, mostly system schemas; `public` ~176 kB) is normal and has ample free-plan headroom for 10–15 users.
- Verification: migration dry-run listed four migrations and `db push --remote --skip-vault` applied them; local + Vercel Google sign-in succeeded on the new project; custom domain login reached `/` and showed a fresh 1 Jan 2027 challenge; owner reported saves “very quick and snappy” and confirmed the custom domain works; `npm test` 31/31, lint and production builds pass. Custom domain uses valid SSL on Vercel; old `glass-loop.png` removed/recompressed icons (separate cleanup commit `2fbc542`). Outstanding launch gates: backup/restore drill, account deletion drill, two-account verification on the new project and physical iPhone check.
- Follow-up 2026-12-29: Mumbai's migration history matches all four local versions; hosted catalog inspection confirmed RLS on all four public tables (one SELECT policy each), the private audit table with RLS and no policies, no anon access, no direct authenticated writes, and the four command RPCs as `security definer` with empty `search_path` and EXECUTE limited to `authenticated` (`is_admitted` invoker). Anonymous Data API reads and `is_admitted` returned HTTP 401 / 42501. With a second approved Google test account added, each account signed in and created its own profile, challenge and entries. Hosted role/claims simulation as `authenticated` in rolled-back transactions confirmed own-only reads of admissions, profiles, challenges and entries, zero rows for the other user's explicit IDs/challenge/entries, denied direct INSERT/UPDATE/DELETE attempts, and `not_found` for cross-tenant `record_savings_entry`, `undo_savings_entry` and `reset_empty_initial_challenge` in both directions; data was unchanged after rollback. Physical iPhone PWA install, standalone launch and offline fallback are verified (ADR-062); backup/restore and deletion cascade drills and the broader authenticated iPhone flow remain pending.
- Revisit if the blog's DNS moves away from Hostinger, if Vercel Hobby region limits change, or when opening the beta requires automated backups/privacy terms/support processes.

### ADR-054 — Shared searchable dropdown for Currency and Time zone [Adopt]
- 2026-12-29. The native `<select>` currency menu rendered with the browser's white popup in dark mode (the `select option` CSS also forced white), while the custom `SearchableSelect` timezone listbox used the dark teal surface and jade highlight — visibly inconsistent controls in the same setup form.
- Use `SearchableSelect` for both fields; remove the native `SelectField`, its chevron helper and the `select option` / `select:open + svg` rules; keep native `<input>` fields and the date picker. Currency options show `INR (₹1)` etc.; both dropdowns share the same listbox surface, highlight, chevron rotation and click-to-toggle behavior.
- Alternatives considered: making native `<option>` colors dark-aware with CSS (keeps the OS blue highlight and mobile native picker but still cannot be fully styled), or creating a new non-searchable custom listbox (duplicate component); reused the existing accessible combobox instead.
- Trade-offs: currency loses the native mobile wheel picker, and tapping the currency field opens the searchable combobox (mobile keyboard may appear, as with timezone); the combobox/listbox pattern keeps keyboard, Escape and click-outside support through the shared component.
- Verification: lint, 31 tests and production build pass; no `<select>` remains in `src`. Visual check of the currency dropdown on the signed-in setup page and mobile remains for the owner/next local browser check. No commit/push without approval.
- Revisit if mobile currency entry feels slower than a native picker; a non-searchable shared listbox could be split out later.

### ADR-055 — Themed scrollbar and custom Start date picker with past-date guard [Adopt]
- 2026-12-29. The timezone/currency listbox showed the browser's default grey scrollbar, and Start date stayed a native `<input type="date">` whose popup cannot match the app theme and only respects `min` inside the browser. The owner also wanted setup to default to today instead of a hard-coded 1 Jan 2027.
- Add a shared `.app-scrollbar` style (`::-webkit-scrollbar` with `@supports not selector(::-webkit-scrollbar)` fallback using `scrollbar-width`/`scrollbar-color`) and light/dark scrollbar variables in `globals.css`; apply it to `SearchableSelect`'s listbox.
- Replace native `DateField` with a small dependency-free `DatePicker`: read-only trigger + hidden `YYYY-MM-DD` input, theme-matched light/dark calendar panel, jade/mint selected day, past days disabled from `minDate`, keyboard roving grid (arrows, Home/End, PageUp/PageDown, Escape, Enter), click-outside, ARIA labels and focus return. Pure helpers live in `src/lib/savings/calendar.js` (month grid, month keys, month shifting with day clamping, labels) with unit tests.
- Setup defaults to today in the profile timezone (`localDateInTimeZone`); `SetupForm` keeps `minDate` in state, recomputes it when Time zone changes and clamps the start date forward if needed. The static `initialChallenge.defaultStartDate` was removed.
- `validateChallengeSetup(input, { today })` rejects past start dates in the submitted timezone; tests pass an explicit `today` for deterministic checks while the server action uses the live clock via `localDateInTimeZone(timezone)`.
- Alternatives considered: native `<input type="date">` with `min` (unthemeable browser popup, still needs server validation), adding `react-day-picker` (new dependency for one field; custom component is smaller), styling native `<select>` options (already rejected in ADR-054).
- Trade-offs: we now own calendar keyboard/focus/edge behavior; date math uses UTC and the timezone only determines the minimum via `Intl`; past-date prevention is in UI + Server Action, while direct Data API RPC calls remain permissive until a DB-level rule is needed. Mobile uses a custom calendar popover instead of the OS picker, so physical iPhone verification is still needed. Scrollbar overlay OS settings may hide it until scrolling.
- Verification: 36 Node tests (5 calendar tests + past-date validation coverage), lint and production build pass. A temporary local preview page (removed before commit) confirmed default today, disabled past days, date selection/hidden input/preview updates, keyboard arrow/PageDown/Enter/Escape, focus return and light/dark calendar rendering. Headless Chrome hides overlay scrollbars, so the themed scrollbar still needs a visual check in your normal browser.
- Revisit if the custom calendar grows beyond one date field (e.g., ranges), if mobile picker UX suffers, or if DB-level start-date enforcement becomes necessary.

### ADR-056 — Live setup date across midnight [Adopt]
- 2026-12-29. The setup page's date picker, disabled past days, default start date and "Runs ..." preview were computed only on initial render. Leaving the page open past midnight in the selected time zone could show yesterday as today and submit a stale default.
- `SetupForm` receives the server-computed `today` for first render (no hydration mismatch), then re-checks `localDateInTimeZone(timezone)` every 30 seconds and on window `focus` / visible `visibilitychange`. On a changed date it updates the picker minimum and, through the pure `resolveStartDate(current, today, followsToday)` helper in `dates.js`, advances the start date while the user has not touched it; a user-picked date is kept unless today passes it. Changing Time zone runs the same check immediately.
- `DatePicker` derives its visible month and roving focus from `minDate` if the minimum moves while the panel is open, so a midnight rollover across a month boundary does not leave a fully disabled grid.
- Alternatives: a server timer/cron (unnecessary for a setup form and still stale in an open tab), `setTimeout` to the next midnight (wrong across time zone changes/DST and throttled in background tabs), or a full page reload (loses form edits). The 30s interval plus focus/visibility re-check uses Intl date math each time.
- Trade-offs: the setup page makes one small `Intl` check every 30 seconds while open; that is negligible and only minutes-long in practice. Server validation remains the final guard for direct submissions. Dashboard "Starts ..." / status text still updates on navigation/refresh.
- Verification: 37 Node tests (new `resolveStartDate` coverage), lint and build pass. Temporary preview route (removed) with a faked `Intl.DateTimeFormat` clock confirmed: default follows 29→30 Dec; timezone switch to Honolulu and back moves an untouched default; custom 5 Jan 2027 stays across 31 Dec, clamps to 6 Jan when passed; open calendar updates disabled/selected days and advances to February 2027 on a month rollover; all displayed runs text matched.
- Revisit if more client screens need live day rollover (extract a shared hook), or if server/DB should block past start dates on direct RPC calls.

### ADR-057 — Restrained shared motion layer [Adopt]
- 2026-12-29. Navigation, dialogs, popovers and status changes were mostly instant or default-eased, which clashed with the Liquid Glass surfaces.
- Add a shared `--ease-ios` curve and CSS motion in `globals.css`: native dialog fade/translate/scale enter and exit with `@starting-style` plus `overlay`/`display allow-discrete`; popover fade-rise, calendar month slide (180 ms), notice fade-rise (200 ms); subtle `active` press-scale on glass pills and controls. The GlassTabs lens, calendar, inputs and buttons use the same curve. The progress bar animates `transform: scaleX` (not width), keeping motion on compositor properties; reduced-motion disables animations/transitions. Money and count figures use `tabular-nums`.
- Alternatives: a motion library (new dependency for a handful of CSS transitions), spring/overshoot curves (buzzy against the calm tone), or scroll-entry reveals (unnecessary for a utility app and costly on mobile). Dialogs remain native `<dialog>` without a focus-trap library.
- Trade-offs: dialog exit requires `allow-discrete` support; older browsers snap instantly (acceptable fallback). Glass surfaces already use backdrop filter; no additional blur layers were added and no modal redesign was made.
- Verification: lint, 37 tests and production build pass. Headless Chrome checks confirmed press scale 0.97 (150 ms), dialog enter/exit transitions, calendar slide and `animation: none` under reduced motion; physical iPhone feel remains unverified.
- Revisit if low-end mobile frame rate drops or if stronger spring motion is preferred.

### ADR-058 — Canonical-entry reports, range chart and period CSV [Adopt]
- 2026-12-29. Phase 4 needs reports, pace and export without duplicating savings data or introducing reporting infrastructure before there is evidence. The owner also wants dashboard-style `7D / 15D / 1M / 3M / 6M / All` chart ranges and a premium chart matching the Liquid Glass surfaces.
- Derive every report in `src/lib/savings/reports.js` from canonical `savings_entries` loaded by the existing bounded challenge+entries query (max 365 entries), with no migration, projection table, RPC or cache. Reports use challenge-local date strings; weeks run Monday–Sunday; periods are day/week/month/quarter/year; averages use elapsed calendar days and state the denominator, and averages per saving day are shown separately. Pace target is the linear target through elapsed inclusive days; remaining daily savings divides by remaining days including today while active, uses `ceil` minor units, and becomes remaining total when past due. Display rounding is explicit; money arithmetic stays in integer minor units until formatting.
- `/reports` stays URL-driven with validated `period`, `anchor`, `range` params. Chart ranges only change the chart window; calendar period tabs and CSV export stay independent so `1M` and `Month` are not confused. `All` plots cumulative savings against the linear pace line; short ranges plot cumulative savings inside the window because global cumulative progress would look flat over 7 days. The chart is a custom SVG using CSS percentages, vector-effect strokes and one HTML tooltip/crosshair for mouse, touch and keyboard; no Recharts dependency. Chart line/area draw-in uses `--ease-ios` and is disabled under reduced motion.
- Home filter and both report tab groups use the same `GlassTabs` component (Base UI Tabs + Liqui glass indicator). Reports pass `href` items so tabs render as Next links with `scroll={false}` and URL params stay shareable; home keeps client state and counts. Equal-width slots keep spacing uniform; every control uses the same full-slot pill glass lens and 3px track padding so lens corners stay concentric with the outer capsule and match the home dashboard filter.
- `/reports/export` is an authenticated route using the cookie-scoped RLS client and the same period filter and date boundaries as the page. CSV includes `saved_on,slot_number,amount,currency,recorded_at`, exact decimal amounts from minor units, proper CSV escaping, `private, no-store` and `nosniff`; no service role is used.
- Alternatives considered: Recharts (new dependency and default styling for one interactive chart), SQL aggregate views/projections (premature for a bounded 365-row challenge), mixing chart ranges with calendar periods (duplicate controls and ambiguous labels), account-wide export (deferred to public beta; this phase exports the selected period).
- Trade-offs: report series are recomputed from canonical entries per request, which is fine at the current bounded scale. Short-range y-axis scale starts at zero to the window total, and `All` scales to target; axis mid ticks round to whole currency units for readability. The interactive chart needs real touch/iPhone verification.
- Verification: lint, 53 Node tests (16 new reporting tests in `tests/reports.test.mjs`) and production build pass. Tests cover period/date parsing, Monday–Sunday weeks, leap months, quarters/years, anchor clamping and navigation, partial-period clipping, elapsed-day averages, unique saving days with multiple deposits, pace/required-daily edge cases, trailing chart windows, cumulative range series, undo recalculation, exact CSV formatting and CSV/report period parity. A temporary synthetic preview (removed) rendered desktop, 390px and 320px in light/dark with no horizontal overflow.
- Revisit when multiple challenges/custom durations make the bounded query insufficient, or if charts need zooming/multiple chart types (consider a dependency then with measured need).

### ADR-059 — Tokenized corner radius scale [Adopt]
- 2026-12-29. Corner radii were hard-coded as `rounded-2xl`/`3xl`/`xl`/`lg`/`full` and numeric glass props (`24`, `999`), and the report range control briefly used a circular lens that looked different from the home/period pill lens and container corners.
- Add Tailwind v4 theme radius tokens in `globals.css`: `--radius-compact` 0.75rem (12px nested options/compact controls), `--radius-inset` 1rem (16px fields, alerts, inset tiles, tooltips), `--radius-surface` 1.5rem (24px glass surfaces), `--radius-pill` `calc(infinity * 1px)` (same rendering as the old `rounded-full` for pill/circle controls). Mirror the numeric values in `src/config/radius.js` for Liqui glass props (`GlassSurface` uses `radii.surface`, `GlassPill` and the `GlassTabs` indicator use `radii.pill`); keep `radii.pill = 999` because Liqui's capsule/refraction renderer is pixel-sensitive to that numeric prop (changing it to 9999 visibly dulled the home filter lens). Replace raw Tailwind radius utilities across `src` with `rounded-surface`, `rounded-inset`, `rounded-compact` and `rounded-pill`.
- All segmented controls (`GlassTabs` on home, report range, report period) use equal-width slots and the same full-slot pill lens with 3px track padding; outer radius (height 50 -> 25px) minus 3px padding equals the lens radius (44px high -> 22px), keeping corners concentric. Circular icon buttons stay 44×44 with the pill token.
- Alternatives considered: one universal radius (loses card/field/control hierarchy), per-component arbitrary values (the inconsistency this fixes), or only CSS tokens without JS tokens (Liqui needs numeric props).
- Trade-offs: Tailwind token values and the JS `radii` constants are mirrored in two central files and must stay in sync; new UI should use token utilities, not Tailwind default `rounded-*` classes. Compact 12px now also replaces old 8px skeleton bars, slightly rounding them.
- Verification: lint and production build pass; computed checks confirmed every tab list uses `rounded-pill`, every active lens resolves `--lq-radius` to 22px with 3px top inset, stat tiles resolve 16px, and equal-width tab lenses match across home/range/period. After restoring the numeric pill prop to 999 and the unbounded CSS pill token, an old-vs-current home filter pixel comparison showed 0 changed pixels in dark and light mode. Temporary preview routes removed before handoff.
- Revisit if another radius role appears; add a named token instead of a one-off value.

### ADR-060 — Canonical streaks and saving calendar without freeze [Adopt]
- 2026-12-29. Phase 5 starts with FR-08 streaks and an accessible activity calendar. Streak rules must not be inflated by multiple deposits on one day, must recalculate after undo and must stay calm without guilt pressure. Streak freeze was considered but PRD defers it until rules are approved.
- Add pure helpers in `src/lib/savings/activity.js`: eligible saving dates are unique challenge-local `saved_on` dates within challenge dates and not after today; current streak anchors on today if saved, otherwise yesterday when yesterday is saved, then counts consecutive days backward; longest streak scans consecutive unique dates; saving days count unique eligible dates. `resolveHeatmapMonth` clamps `month=YYYY-MM` between the challenge start month and the month of today clamped to the challenge; `buildSavingHeatmap` returns a 6-week month grid with daily totals, month totals, saving days and 1–4 intensity levels relative to the month's max daily total.
- Show the Activity card on `/reports` after the period report: shared glass surface/stat tiles, current and longest streak tiles, month summary, circular glass month arrows reusing `GlassArrowLink`, a single-accent five-level heat scale and exact per-cell `aria-label`/title text. Month navigation is URL-driven and preserved in report range/period links.
- Alternatives considered: persisting streak counters (derived values must not go stale or diverge after undo; bounded 365 entries make on-read calculation cheap), SQL aggregates (not needed yet), streak freeze/grace (deferred pending product rules; avoids confusing “consecutive” semantics and extra state), full-year heatmap (too dense on mobile; month navigation is clearer).
- Trade-offs: heat intensity is relative to the selected month's highest day, so levels are not comparable across different months (exact amount is always available in labels/title); current streak becomes 0 after more than one day past challenge end unless the challenge ended yesterday; month navigation state adds `month` to report URLs.
- Verification: 7 activity tests (60 total) cover duplicates, today/yesterday anchors, missed-day break, longest streak, undo, month/year/leap boundaries, out-of-range entries, month clamping and heatmap totals/levels; lint and production build pass. Responsive checks at 320/390/640/768/1024/1280/1440px in light/dark confirmed no overflow, square cells, aligned weekday headers, 44px month arrows, preserved `month` params and two-column layout at `md+`.
- Revisit when weekly consistency or a formal grace/freeze rule is approved, when milestones need persistence, or if heatmap needs cross-month absolute scaling.

### ADR-061 — Live-derived milestones and greedy budget planner [Adopt; planner removed by ADR-071]
- 2026-12-29. FR-09 needs milestones and budget-based slot suggestions without inventing extra state or pressuring the user. Milestone persistence/popup delivery is not yet specified; recommendations must be distinct pending slots, never auto-save, and handle budgets that fit nothing.
- Add `src/lib/savings/milestones.js`: versioned fixed definitions for first entry, 10 entries, 7 consecutive saving days, all slots 301–365, and 25/50/75/100% of the target. Earned dates derive chronologically from eligible canonical entries; target thresholds use cross-multiplied integer math; undo/removal revokes a milestone on recompute; out-of-challenge entries are ignored. No database table, popup or historical award lock is added yet.
- Add `src/lib/savings/suggestions.js`: exact string-to-minor budget parsing (`parseBudgetToMinor`) and deterministic largest-fitting-first suggestions from distinct pending slot amounts (`suggestPendingSlots`). Suggestions never include used slots, never auto-save, report pending count/smallest pending/remaining budget, and return an empty list when nothing fits. UI caps visible result chips at 12 with a “+N more slots” total so large budgets do not create unbounded DOM.
- Show Milestones and Next saving cards on `/reports` using shared `GlassSurface`, `Stat`/inset tile tokens and field styles. Milestones use a 2-column mobile / 4-column desktop grid with subtle achieved check and quiet locked state; the planner input parses live and announces status via `aria-live`.
- Alternatives considered: persisted achievement rows and celebratory popups (premature before notification scope; derived dates avoid stale records), subset-sum optimization to maximize budget usage (overkill for ≤365 slots; greedy descending is bounded and predictable), auto-saving selected suggestions (violates manual tracker rule), or adding a new route/nav item (keeps `/reports` as insights hub).
- Trade-offs: live-derived milestones can be revoked after undo and do not preserve an immutable historical award date; greedy suggestions may leave budget unassigned when remaining pending slots do not fit; planner caps visible chips but totals cover all suggestions; milestones assume standard slots 301–365 (locked for challenges with fewer slots).
- Verification: 11 new tests (6 milestones + 5 suggestions; 71 total), lint and production build pass. Responsive and interaction checks at 320/390/640/768/1024/1280/1440px in light/dark covered overflow, tile/grid fit, input states (`15`, `0.5`, `500`, `abc`, empty, `0`, `1.23`) and large-budget chip capping.
- Revisit when milestones need notifications/persistence or weekly consistency is added. Planner suggestions were removed in ADR-071.
- 2026-12-31 update: the planner card, `suggestions.js` and its tests were removed from `/reports` (ADR-071). Live-derived milestones and `MilestonesCard` remain. — Installable PWA shell with static-only service worker cache [Adopt]
- 2026-12-29. Phase 6 needs an installable PWA with an offline-safe shell, but SaveLoop is a private authenticated cloud tracker: caching authenticated HTML or saving offline could leak another account's data or create false success. The existing manifest/icons are static and require no backend change.
- Extend `manifest.js` with `id: "/"`, `lang`, `dir`; add Next `metadata.appleWebApp` (`capable`, title, default status bar), `viewport.viewportFit: "cover"` and light/dark `themeColor` matching `.app-ambient`. Register `/sw.js` in all secure contexts via a small client component in the root layout.
- Service worker policy: precache `/offline.html`, `/manifest.webmanifest`, light/dark logo SVGs and app icons. Runtime cache only same-origin GET static assets: `/_next/static/*` only when `Cache-Control` includes `immutable` and lacks `no-store`/`private`, plus `/brand/*`, `/manifest.webmanifest` and `/offline.html`. Navigation requests are network-only with a cached offline-page fallback; non-GET, cross-origin/Supabase, API and authenticated routes are never cached. Old `saveloop-static-*` caches are removed on activation; bump `CACHE_VERSION` when precache contents change.
- Add a self-contained branded `public/offline.html` with light/dark styles and cached logo assets explaining that nothing was changed. No offline mutations, queue, background sync or push notifications in this slice.
- Alternatives considered: `next-pwa`/Workbox dependency (extra build/runtime surface for one small worker), caching all pages for offline read (risks private data leakage and stale balances), offline write queue (violates backend-confirmed saving rule), skipping SW in development (harder local installability testing; cache guard avoids dev HMR poisoning).
- Trade-offs: offline mode shows an explanatory fallback rather than read-only data; static cache version is maintained manually; install prompt still depends on HTTPS and browser/OS UI; service workers are unavailable on insecure origins except localhost (registrar exits safely).
- Verification: 2 PWA tests (manifest required metadata/icons and static asset/safety source assertions; 73 total), lint and production build pass. Production `next start` Chrome run confirmed manifest `application/manifest+json`, SW active/controlling, static-only cache entries (11 `_next/static` immutable assets, precached offline/manifest/logos/icons) with no route/API HTML, online privacy navigation unaffected, and after stopping the server `/reports` rendered the offline fallback with both cached logos. On the live HTTPS deployment the owner installed SaveLoop on a physical iPhone 16 from Safari (Share → Add to Home Screen), launched it standalone from the Home Screen and confirmed the branded offline fallback appears in Airplane Mode. Chrome on iOS does not offer standalone PWA installation, so Safari is the iPhone install path.
- Revisit when notifications/offline read are scoped, when cache versioning becomes error-prone (generate a build-time manifest), or when app assets outgrow a small precache list.

### ADR-063 — Default home slot filter to Pending [Adopt]
- 2026-12-29. The home grid's primary job is choosing the next unused slot ("Choose an amount"), but the filter started on All. As entries accumulate, All mixes completed slots with the remaining actionable ones even though Pending is already the first tab.
- Default `SavingsGrid` to `pending` (`useState("pending")`). Before any entry exists Pending and All show the same slots; Saved and All remain one tap away. No persistence, URL state or automatic switching at completion.
- Alternatives considered: keeping All default (full overview, but saved slots stay mixed into the action grid); adaptive default to Saved when every slot is complete (extra edge-case logic for one final state); remembering the last filter in storage/URL (extra state not requested, resets cleanly on reload).
- Trade-offs: a saved slot is hidden from the default grid until the user opens Saved or All; summary totals/counts, History and Reports still show progress. With every slot saved, the default Pending view shows the existing "All slots are saved." empty state.
- Verification: lint, 73 tests and production build pass. Temporary preview route (removed before handoff) confirmed initial load selects Pending with 364 visible slots for 1 saved entry, Saved shows 1 slot, All shows 365, and the all-saved state defaults to Pending with the empty message and Saved still lists 365. Checked at 320/390/768/1024/1280/1440px in light/dark: no overflow, tabs fit, 44px active tab, indicator matches the selected tab.
- Revisit if users expect the grid to remember their last filter or if the dashboard becomes progress-first rather than action-first.

### ADR-064 — Versioned JSON backup/restore and 30-day account deletion grace [Adopt]
- 2026-12-29. Exporting data without a way to restore it makes a user backup only an archive. Account deletion also needs a safety net for accidental deletion, while the private beta still needs a clean end to data retention and cleanup of abandoned empty accounts.
- Add `/settings` (now Account settings, opened from the header avatar menu — ADR-065) with backup, restore and delete cards; add restore link on `/setup`; add the same scheduled-deletion notice + explicit **Keep my account** button on Dashboard and Setup. `/settings/export` downloads a versioned `saveloop-backup` v1 JSON with profile preferences, initial challenge metadata and entries (original `saved_on`/`created_at`); no auth identity/email or other user data is included.
- Restore only works on an empty account (no existing challenge), validates format/version/template/currency/timezone/dates/slot/amount consistency in both `src/lib/savings/backup.js` and `restore_savings_backup(jsonb)`, and inserts atomically. The entry trigger accepts restored timestamps only inside that security-definer RPC via a transaction-local `saveloop.restore_entry` setting; normal record/undo still overwrites with the current trusted time. Direct table grants remain revoked. Restore preserves historical dates so reports/streaks/milestones stay accurate.
- Account deletion: `request_account_deletion()` creates a private request with `purge_after = now() + 30 days`; `cancel_account_deletion()` is the explicit Keep my account action; `get_account_deletion_status()` drives notices. Signing in during grace keeps full access. `private.purge_due_account_deletions()` deletes due `auth.users` rows (cascading profiles/challenges/entries/admissions/deletion requests) and retains `private.account_events` (UUID/action/timestamp/role only). `private.purge_inactive_empty_accounts()` removes accounts with no challenge and no pending deletion after 6 months without signing in (`coalesce(last_sign_in_at, created_at)`); accounts with challenges are never auto-deleted for inactivity. Both run via `private.run_account_cleanup()` scheduled through Supabase `pg_cron` daily at 03:15 UTC (`saveloop-account-cleanup`).
- Alternatives considered: immediate hard delete (simpler, but no accidental-deletion recovery); keeping deleted accounts in a grace UI state without a scheduled purge (not honest retention); automatic cancellation on sign-in (rejected in favor of explicit Keep my account so signing in to download a backup does not silently reverse deletion); server-side Supabase Auth Admin API with a new service-role secret (official for immediate auth deletion, but `pg_cron` SQL cleanup avoids adding a high-privilege app secret and 30-day-expired JWTs cannot be refreshed); auto-deleting data-bearing inactive accounts (rejected: conflicts with the calmer skip-and-continue promise and no warning-email channel yet).
- Trade-offs: data remains stored during the 30-day grace period and `/privacy` discloses it; `auth.users` SQL deletion does not revoke an already-issued access JWT immediately, but the 30-day grace means those tokens have long expired; restore needs a fresh (and in private beta re-approved) account after purge; an empty account pruned after 6 months requires re-approval in private beta; operator full-project database restore remains separate and is never exposed in the UI.
- Verification: 3 backup-format tests (76 total), lint/build pass; disposable PostgreSQL runs on both fresh databases passed restore/date preservation/invalid backups/cross-tenant/unapproved/anonymous denial, deletion request/cancel/status, due purge and inactive-empty pruning plus privilege/RLS metadata; migration `20261229000100` applied to Mumbai with pg_cron job active and RPC/table metadata verified; a rolled-back hosted transaction exercised restore with historical dates, request/cancel and due purge on the real auth schema. Temporary previews (removed) checked `/settings` states at 320/390/768/1024/1280/1440px light/dark with no overflow, 44px actions and 48px dialog actions, and aligned both `/history` and `/settings` to the wide `max-w-5xl` layout used by Dashboard/Reports. Signed-in browser click-through for backup download/upload and deletion scheduling/Keep my account remains manual.
- Revisit when multiple/custom challenges need multi-challenge backup/restore, when an email/warning channel enables longer inactivity cleanup for data-bearing accounts, or if SQL auth purge causes auth drift requiring Admin API.

### ADR-065 — Header avatar account menu and optional display name [Adopt]
- 2026-12-29. Account & data was only a footer link, too easy to miss for export/restore/deletion. The owner wanted a familiar top-right avatar menu containing settings and logout, plus a personal greeting.
- Replace the standalone Sign out pill and footer Account link with one 44px circular avatar trigger at the header's top-right. It shows the initial of the saved display name or Google name (generic person icon when absent) and uses Base UI `Menu` (`@base-ui/react/menu`, already installed) with a glass popover showing name/email, **Account settings** link to `/settings`, and **Sign out** form. Keeps accessible menu semantics, keyboard arrows, Escape/focus return and 44px items; `nativeButton` is required for the button-rendered Sign out item.
- `profiles.display_name` remains the stored editable name; fallbacks come from Google OAuth metadata (`given_name`, then first word of `full_name`/`name`). Dashboard eyebrow greets with `Welcome back, {name}`, falling back to `Savings challenge`. `/settings` is renamed Account settings and gains a Profile card with read-only email and display-name form. New migration `20261229000200_profile_display_name.sql` adds `update_profile_display_name(text)` (security definer, empty `search_path`, authenticated-only, active admission, normalized whitespace, 80-char limit, clearable; creates a default profile row when needed and direct table writes stay revoked). The account auth lookup is memoized per request via React `cache()` so the header menu and page share one `getAuthContext` call.
- Alternatives considered: unique username (adds onboarding friction, case/reservation rules and enumeration risk for a private app with no public profiles); mandatory first/last name onboarding (unnecessary when Google provides a name; optional display name is calmer); keeping Sign out as a separate header pill (clutter and two account entry points); remote Google avatar image (extra external request/privacy surface; an initial/icon is enough).
- Trade-offs: account menu loads asynchronously behind a 44px skeleton; profile display name is non-unique; greeting/name changes require navigating or refreshing after save; header now needs the profile query in addition to auth (small PK read) on every app page; the `cache()` wrapper assumes one request-scoped auth context per render.
- Verification: 4 new account helper tests (80 total), lint/build pass; disposable PostgreSQL account tests cover update/clear/too-long/unapproved/anonymous cases and function metadata; migration `20261229000200` applied to Mumbai and verified with a rolled-back hosted RPC check. Temporary previews (removed) checked the account menu, profile form and all settings states at 320/390/768/1024/1280/1440px light/dark: no overflow, 44px trigger/items, popup fits 320px, ArrowDown highlights, Escape closes and returns focus, no console errors after `nativeButton`, footer Account link absent. Signed-in browser name save, header menu on real data and Dashboard greeting remain manual.
- Revisit if a public profile/username becomes a real requirement, or if the header profile fetch adds noticeable latency on slower pages.

### ADR-066 — Fixed 30/60/90/365-day templates, multiple challenges and extension [Adopt]
- 2026-12-29. The owner wanted smaller habit-building challenges (30 days) that can grow (60/90/365) without losing progress, plus a challenge list/active selection and a backup that covers every challenge. Fixed templates keep the product calm and avoid arbitrary-schedule complexity for now.
- Templates live in `src/config/challenges.js` and DB constraints: `starter_30` (30 slots/days), `builder_60` (60), `stretch_90` (90), `standard` (365, kept for existing rows). Amounts remain 1..N units; `end_date = start_date + slot_count - 1`. Existing `standard` rows stay valid. Default names are "30-Day Savings", "60-Day Savings", "90-Day Savings" and "365-Day Savings" (migration `20261229000400`); the Duration picker has no default selection, shows only the day counts, and the Name field starts empty and fills with the template default once a duration is chosen unless edited.
- Migration `20261229000300_templates_and_multi_challenge.sql` adds `profiles.active_challenge_id` (FK on delete set null, backfilled to each user's latest challenge), template/slot/end-date constraints, and narrow security-definer RPCs:
  - `create_challenge`: validates template/name/currency/timezone/date, idempotent for non-null `origin_key` (`initial`), blocks starts on/before the end date of any non-completed open challenge (completed-early and past-due challenges do not block; future challenges can be scheduled after the open challenge ends), and becomes active when there is no active challenge or the active one is completed/past-due.
  - `set_active_challenge`: owns-challenge check, sets the single active selection.
  - `extend_challenge`: moves one step up the ladder (30→60→90→365) until and including the last day (`today <= end_date`), locks the challenge and checks revision, preserves all entries/dates, updates slots/end date, and renames only default template names. Returns `expired`, `not_extendable`, `archived`, `conflict`, `not_found` as appropriate. The challenge snapshot trigger permits template/slot/end-date changes only with transaction-local `saveloop.extend_challenge`.
  - `delete_empty_challenge`: deletes an owned zero-entry challenge and falls back the active selection to the newest remaining challenge.
- UI: Duration picker with no default selection and live preview on `/setup` and `/challenges/new`; `/challenges` grouped list (In progress, Upcoming, Past due, Completed, Archived) with Set active/Open dashboard, Extend dialog, Delete for empty challenges; avatar menu links **Challenges**; Dashboard/History/Reports/CSV follow the active challenge. Status chips read **In progress** (timeline status); the active selection is shown without a separate text chip through the **Open dashboard** action (others show Set active). On the Dashboard the Extend button only appears once Progress (saved amount ÷ target) is at least 80% (`HOME_EXTEND_MIN_PROGRESS_PERCENT`) and still within the last day, keeping the home page calm early on; `/challenges` still exposes Extend anytime until the last day. Completed/past-due dashboard callouts offer Start another challenge. Milestones hide the top-65-slots milestone below 365 slots.
- Backup format v2 (`src/lib/savings/backup.js`, `restore_savings_backup`) exports/restores all challenges, template metadata, entries and `active_challenge_index`; legacy v1 single-standard backups are still accepted and normalized to v2. Restore remains empty-account-only and preserves historical dates via the restore trigger mode.
- Alternatives considered: arbitrary custom slot count/amounts now (rejected: schema/report/milestone complexity before validating fixed templates), unlimited overlapping in-progress challenges (rejected: pressure and confusing active semantics), auto-extending after the last day (rejected: owner chose explicit extension only up to the last day), replacing v1 backups (rejected: keeps existing exports restorable).
- Trade-offs: a future challenge can be scheduled only after every open challenge ends; extension after the last day is refused even if incomplete (start a new challenge instead); switching active is manual for upcoming challenges even after the prior challenge completes; backup files can contain multiple challenges; one extra profile→active-challenge lookup on app pages.
- Verification: 83 Node tests (template catalog/date helper, backup v2 build/validate/v1 compatibility, active/list loader tests, milestone filter), lint/build pass; `tests/db/templates.sql` on both fresh disposable databases covers create/block/completed/past-due, extension defaults/custom/expired/conflict, active ownership, empty delete/fallback, denied roles, v2 restore and function metadata; migration applied to Mumbai with metadata/backfill checks and a rolled-back hosted create/extend/delete/restore-v2 check. Temporary previews (removed) verified template picker, challenge groups/cards, extend/delete dialogs, menu Challenges link and widths 320/390/768/1024/1280/1440px light/dark with no overflow. Signed-in live multi-challenge click-through remains manual.
- Revisit when arbitrary custom durations/amounts are requested, when multiple overlapping challenges become a product need, or when adding 90/180-day steps beyond the current ladder.

### ADR-067 — Public trust pages and Telegram support link [Adopt]
- 2026-12-29. Before inviting friends/public users, SaveLoop needs visible terms, a help path and a clearer login welcome without adding an email provider or publicly exposing the owner's email. The owner chose a Telegram link (`https://t.me/itseragon`) for support.
- Add `app.supportTelegramUrl` in `src/config/app.js`; public `/support` with six FAQ entries and a **Chat on Telegram** CTA (`target="_blank"`, `rel="noopener noreferrer"`), plus copy noting Telegram is external, chats are not stored by SaveLoop, and users should not send sensitive financial details. Add public `/terms` draft covering manual-tracker/no-advice, account/acceptable use, data/backup/deletion/inactivity, support and as-is availability; owner should review (not legal advice). Update `/privacy` with Telegram support and link terms/support. Add shared `PublicFooterLinks` (44px links) used on login, terms, support, privacy, auth-disabled welcome and app footer.
- Enrich the signed-out `/login` view with a three-step How it works inset and private/manual-tracker note while keeping the single Continue with Google action and compact pending/error/signed-in cards; pending copy now points to Support.
- The shared `AppFooter` includes `© <current year> SaveLoop · Made with ♥ for calmer saving.` (year rendered dynamically inside Suspense via `io()`; heart has `aria-hidden` plus sr-only "love") and is used at the same `max-w-5xl` width on every page — app pages, `/privacy`, `/terms`, `/support`, login/pending and the auth-disabled welcome screen. `PublicFooterLinks` is only the trust-link row inside `AppFooter`; the login/welcome cards no longer carry separate footer links. `AppHeader` (with `AccountMenu`) is the single shared header on every app page and on `/privacy`, `/terms` and `/support` (`active="public"` — no section nav, avatar menu shown when signed in), replacing the separate legal-page logo headers.
- Alternatives considered: Supabase feedback table + RPC + rate limit (more schema/UI for little benefit before beta), Google Forms/Tally (external third-party data processor), GitHub Issues (requires public repo/GitHub accounts), mailto/support email (no provider and owner privacy), public email/WhatsApp link (exposes personal contact).
- Trade-offs: support is asynchronous and handled in Telegram under Telegram's own terms; no in-app ticket history/notification; the link is public in the client bundle; owner must monitor Telegram manually; terms are plain-language beta copy requiring owner/legal review before public launch.
- Verification: 2 new `tests/public-pages.test.mjs` (85 total), lint/build pass; production preview checks on `/login`, `/support`, `/terms`, `/privacy` and footer at 320/390/768/1024/1280/1440px light/dark confirmed no overflow, correct Telegram URL/attributes, 48px Telegram CTA, 44px trust links, FAQ items and login How-it-works content; temp preview route removed. Owner visual check on live deployment remains manual.
- Revisit when an email/notification channel exists or support volume needs ticketing; replace the public Telegram username with a dedicated support channel/alias if privacy requires it.

### ADR-068 — Gamified challenge board, Quest cards and persistent milestone celebrations [Adopt]
- 2026-12-29. The owner wanted SaveLoop to feel like a savings challenge/game instead of a sales or utility page, without pressure, guilt, emojis or glitter. Existing gamification lived mostly on `/reports` (Activity/Milestones).
- Template nicknames live in `src/config/challenges.js` (Starter=30, Builder=60, Climber=90, Marathon=365) and render as a small medal `TemplateBadge` (`Starter · 30 days`) on Dashboard and challenge cards; Duration pickers stay plain day labels.
- Dashboard: new `ChallengeSummaryCard` uses `ProgressRing` for percent complete, `MilestoneTrack` with 25/50/75/100 markers, a **Next milestone** callout from `nextMilestone(milestones)`, saved/target totals, Slots completed/left, Amount left and current/longest streak tiles from `summarizeStreaks`. Saved grid slots briefly animate with `saved-slot-pop` (reduced motion disables it). `/challenges` cards use the badge, a small progress ring/track and status-tinted badges.
- Persistent celebrations: migration `20261229000500_milestone_acknowledgements.sql` adds `public.milestone_acknowledgements` (user_id, challenge_id, milestone_key, acknowledged_at, PK challenge+milestone, FK cascade on challenge/account, check key 1–40 chars, RLS select-own + active admission, SELECT grant only to authenticated) and `acknowledge_milestones(p_challenge_id uuid, p_milestone_keys text[])` (security definer, search_path='', active admission, owned challenge, 1–20 keys, duplicate-safe insert). Dashboard loads acknowledged keys after the active challenge/entries and passes only newly achieved milestones to `MilestoneCelebration` (glass dialog, medal icon, lists multiple, `Keep going`/Escape acknowledges via server action and `router.refresh()`).
- Login: signed-out view replaces “How it works” bullets with a compact 30-day challenge preview (badge, `7 / 30 saved`, mini 30-cell slot grid) and “Pick a challenge. Save at your pace.”, keeping the manual-tracker note and shared footer.
- Alternatives considered: adding game levels/XP or leaderboards (pressure and scope), storing current milestone progress (derived values can go stale after undo; only seen state is persisted), localStorage-only acknowledgement (not cross-device and not authoritative), celebration without persistence (repeats on every load), emoji/confetti (rejected for the calm premium glass tone).
- Trade-offs: Dashboard adds one acknowledgements query per load; milestone celebrations appear once per challenge/milestone even if undone and re-earned; celebrating existing achieved milestones for a returning user will show them once after upgrade; ring/track are derived from amount-progress; login preview uses a static illustrative 7/30 state, not real data.
- Verification: 87 Node tests (nickname list, next/unacknowledged helpers, milestone threshold etc.), lint/build pass; `tests/db/milestones.sql` passes on both disposable databases (own-only reads, duplicate safety, cross-tenant not_found, invalid keys, unapproved/anonymous denial, direct write denied, cascade delete, grants/RLS/function metadata); migration applied to Mumbai with metadata + rolled-back hosted acknowledgement check. Temporary preview (removed) checked dashboard summary/ring/track, quest cards, login preview and celebration dialog at 320/390/768/1024/1280/1440px light/dark with no overflow and 48px dialog CTA. Live click-through of an actual save triggering celebration remains manual.
- Revisit if celebration frequency feels noisy, if weekly consistency/badge collection is added, or if a milestone definition change requires key/version handling.

### ADR-069 — Challenge archiving, creation cap and beta operational hardening [Adopt]
- 2026-12-29. Before widening the beta, completed challenges needed a way out of the active list without deleting entries, and unbounded challenge creation/backup/restore paths needed explicit guardrails alongside clear owner operations docs.
- Migration `20261229000600_challenge_archive.sql` adds `set_challenge_archived(p_challenge_id, p_archived, p_expected_revision)` (security definer, search_path='', active admission, owned challenge lock + revision check; archive only when all slots are saved; unarchive always; archiving the active challenge falls back the profile active selection to the newest non-archived challenge) and a `private.guard_challenge_limit` BEFORE INSERT trigger capping each user at 50 challenges (aligned with backup restore maximum). `/challenges` shows Archive for completed cards and Unarchive for archived cards; creation action maps SQLSTATE `54000` to a clear message.
- Polish: `/pending` gets a `CopyIdButton` (clipboard API, live status, failure guidance); `/support` FAQ gains Add-to-Home-Screen instructions for Safari/Chrome; Dashboard shows a **Scheduled challenge started** callout with **Make active** when a scheduled challenge reaches its start date while the active challenge is completed/past-due. Milestone track labels now include 0% so the scale reads 0/25/50/75/100.
- `docs/OPERATIONS.md` captures the pre-beta checklist, rate-limit/abuse review (Supabase Auth settings are owner dashboard checks; DB limits/RLS/RPC boundaries listed), support/Telegram privacy, logging hygiene, monitoring/cost checks, cron verification and read-only operational queries.
- Alternatives considered: deleting completed challenges (loses history/reports), auto-archiving (unexpected disappearance), hard-deleting on cap errors (destructive), new admin UI for approvals (broader security surface), paid monitoring/email services (not required for private beta).
- Trade-offs: archived challenges stay in the DB and still count toward the 50-challenge cap; the limit is per-user and not configurable without a migration; Supabase Auth rate-limit quotas and Vercel/Supabase billing alerts still require owner dashboard verification; Telegram support is still manual.
- Verification: 87 Node tests, lint/build pass; `tests/db/archive.sql` passes on both fresh disposable databases (archive/unarchive, not_completed, conflict, active fallback, cross-tenant/unapproved/anonymous denial, 50-cap trigger, function/RLS metadata); migration applied to Mumbai with remote migration history matching; temporary preview via the running dev server checked 0% label, archive/unarchive buttons, scheduled-started callout, Copy ID and FAQ at 320/390/768/1024/1280/1440px light/dark without overflow.
- Revisit when multiple concurrent in-progress challenges or a configurable plan limit is needed, or when Supabase/Vercel plan limits require alerts or a different support/notification channel.

### ADR-052 — Cut redundant save-path round trips [Adopt]
- 2026-12-29. Saving felt slow on both local dev and Vercel. Code review showed one record/undo action held the dialog in `Saving...` through up to 7 sequential Supabase round trips: session `getUser`, admission `is_admitted`, the write RPC, then the post-`revalidatePath` render repeating `getUser` + `is_admitted`, challenge select and entries select.
- Run `auth.getUser()` and `rpc("is_admitted")` in parallel inside `readAccess`, with one sequential admission retry when the parallel call fails so a token refresh race cannot lock the user out.
- Record/undo actions now use `createActionClient()` without pre-calling `getUser`/`is_admitted`: the security-definer RPCs already require the authenticated role, `auth.uid()`, active admission and challenge ownership; `42501` or HTTP `401` redirects to `/pending`, which forwards anonymous/expired sessions to `/login`. Create/reset keep full pre-checks because they validate form fields before their RPCs.
- Dashboard and History load the challenge and entries in one PostgREST embedded select (`savings_entries(...)`), normalizing and sorting the bounded max-365 entry list in JS; the now-unused `loadEntries` helper was removed.
- Record/undo revalidation moved into `after()` (`revalidateSavingsAfterResponse`): calling `revalidatePath` inside a Server Action forces the re-rendered RSC payload into the action response, so scheduling it after the response keeps only the write RPC on the critical path. `RecordDialog`/`UndoDialog` close on the DB-confirmed result, keep the existing inline notice only (no new modal/toast), and call `router.refresh()` in the background to fetch fresh server data. Net critical path: one write RPC; the background refresh runs the parallel auth/admission check plus combined data query.
- Lightweight `[timing]` logs record RPC, auth+admission and combined-query durations (no personal data) for comparing local vs Vercel runs.
- Alternatives considered: keeping synchronous `revalidatePath` (dialog waits on the full page render), caching session/admission briefly (revocation must stay immediate), optimistic client updates (RPC-confirmed data is used instead), or closing the dialog before the database confirms (not allowed by the server-authoritative rule).
- Trade-offs: record/undo no longer perform an application-level auth check before touching the RPC; the database is the enforcement boundary and error routing still sends unauthorized requests to `/pending` → `/login`. The combined loader assumes PostgREST exposes the existing `savings_entries.challenge_id` FK relationship; a unit test covers query shape, normalization and sorting, but a deployment schema-cache gap would surface as `LoadError` and require restoring the two-query fallback. Dialogs close before the background refresh finishes, so an extremely fast second save could send the previous revision; the RPC rejects stale revisions and the existing conflict message asks the user to check the slot and retry.
- Verification: 31 Node tests (3 new data-loader tests), lint and production build pass. Owner confirmed saves feel fast on local and Vercel; local logs showed first cold `record rpc` 477 ms, then warm `record rpc` 73–178 ms, dialog POST 87–191 ms, background `GET /` 204–260 ms with `auth+admission` 84–110 ms and combined query 86–131 ms.
- Revisit if saves regress after the dialog decoupling: read the `[timing]` logs; the new Mumbai project (`ap-south-1`) and Vercel Functions region (`bom1`) now remove the cross-continent latency (ADR-053).

### ADR-070 Progress simplification, account defaults, completion summary and security headers [Adopt]
- 2026-12-31. The owner asked for a calmer, premium dashboard after several add-on widgets made it feel cluttered. Weekly consistency strip and progress-info legend were prototyped and removed after review: both added UI weight without changing a decision. Self-explanatory labels and the existing ring/streak tracking stay.
- Dashboard: hide the status pill while a challenge is active (exception states only: Upcoming, Past due, Completed, Archived), drop timezone from the date range line, place exception pills to the right on mobile, replace the summary card with `CompletionSummaryCard` when every slot is saved (no stacked duplicate totals), fold Amount left into the Target line, flatten Next milestone into one text line above the track, and keep two summary tiles (Slots completed, Current streak).
- Completion summary reports Total saved, Days taken (challenge start through final save, inclusive) with saving-day count as a subline, and Longest streak; actions are Start another challenge and View history. `summarizeCompletion` lives in `src/lib/savings/activity.js` with tests. Weekly strip helper was removed.
- Account defaults: migration `20261230000100_profile_preferences.sql` adds `update_profile_preferences(p_currency, p_timezone)` (security definer, empty `search_path`, active admission, currency whitelist, IANA named-zone check, upsert own profile row, authenticated-only execute). Applied to Mumbai with metadata check. `/settings` Profile card now includes SearchableSelect defaults for currency and time zone; new challenges use them, existing challenges stay unchanged.
- Settings surface consolidation: profile/defaults in one card and Backup/Restore/Delete in one "Data and account" card separated by hairline dividers instead of five stacked glass cards; backup/restore notes shortened.
- Accessibility/design tokens: added `muted`/`muted-dark` solid text colors in `globals.css` and replaced low-opacity small text in `Stat`, `MilestoneTrack`, `ProgressRing` labels, form hints, summary/completion/settings copy (axe WCAG A/AA run reports zero violations on login, support, privacy, terms and preview surfaces in light/dark). Existing liquid-glass language, radius tokens and pill hit areas remain unchanged.
- Security headers in `next.config.mjs`: CSP (`default-src 'self'`, inline styles/scripts required by Next, Supabase HTTPS/WSS connect-src, `object-src 'none'`, `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, production HSTS; `poweredByHeader: false`. Verified on dev server for `/login`, legal pages, manifest and service worker with no CSP violations; a stricter nonce-based CSP was deferred because Next static/PPR shells cannot receive per-request nonces without forcing dynamic rendering.
- Alternatives considered: keeping weekly strip/legend (rejected by owner), one-status-chip-only via card border (already handled by Open dashboard action), nonce CSP in proxy (conflicts with static/partial prerender shells), changes to existing challenge settings on default update (immutable challenge parameters).
- Trade-offs: CSP allows `'unsafe-inline'` scripts/styles because Next hydration scripts and inline style attributes need them; completion "Days taken" is calendar days from start to last save, not elapsed active days; defaults only affect newly created challenges.
- Verification: 90 Node tests, `npm run test:db` (new `tests/db/preferences.sql` on both disposable DBs), lint and production build pass; hosted migration metadata verified; preview screens at 320/390/768/1440px light/dark had no overflow; temp preview route removed.
- Revisit when nonce-based CSP becomes practical with dynamic app shells, when multi-currency default editing grows, or if completed-challenge history needs more breakdown stats.


### ADR-071 — Remove budget planner card from Reports [Adopt]
- 2026-12-31. The owner reviewed the `Planner / Next saving` card on `/reports` and chose to remove it as low-impact clutter.
- Removed `BudgetSuggestionsCard` from `ReportsView`, plus `src/components/reports/BudgetSuggestionsCard.js`, `src/lib/savings/suggestions.js` and `tests/suggestions.test.mjs`. No schema, RPC, entry data or Reports progress/pace/activity/milestone cards changed.
- Alternatives considered: moving the planner to the dashboard grid (more clutter), keeping it below milestones (still duplicated "not saved automatically" copy and a mostly empty box), or leaving dead helper code (rots without UI).
- Trade-offs: users who want to spend a fixed budget must compare slot amounts on the grid themselves; the deterministic suggestion helper is gone and can be reintroduced later as an inline grid hint if needed.
- Verification: lint, 85 Node tests, DB suites and production build pass; Reports still renders progress, pace, activity, calendar and milestones.
- Revisit if budget-based slot picking becomes a requested primary workflow; design it inside the Savings grid rather than a separate Reports card.


### ADR-072 — Side-by-side challenge actions and pill-safe progress fill [Adopt]
- 2026-12-31. On /challenges, primary challenge actions stacked vertically on mobile; the horizontal milestone fill used scaleX, which squashed the pill radius into sharp edges at low percentages.
- Primary pair (Open dashboard/Set active + Extend) renders as a two-column grid from 375px up with compact horizontal padding, keeping stacked full-width buttons at 320/360px and the existing inline row at sm+; ExtendChallengeButton and SetActiveChallengeButton take optional compact/className props so Dashboard and other callers stay unchanged. Secondary actions remain in the wrap row below.
- MilestoneTrack now uses an overflow-hidden pill track with a width-based fill (minWidth 0.5rem when > 0) and transition-[width], preserving rounded ends at every percentage while keeping threshold dots unclipped.
- Verification: preview check at 320/360/375/390/768/1440px light/dark showed no overflow, side-by-side buttons at 375px+, no label clipping, rendered pill corners; temp preview removed. Lint, 85 tests and build pass.


### ADR-073 — Calm iOS-like dialog and popover motion [Adopt]
- 2026-12-31. Save/undo dialogs snapped open/closed because native dialog close unmounted the React tree immediately and discarded CSS exit transitions; popovers animated in only.
- Replaced the seven native dialog implementations (record, undo, extend, reset, account delete, milestone celebration, shared via new GlassDialog/useGlassDialog) with the installed Base UI Dialog. Base UI keeps popup and backdrop mounted through exit, handles focus trap/Escape/outside press/scroll lock; controlled open flips false on success or cancel and unmounts only in onOpenChangeComplete.
- Motion tokens in globals.css: --motion-fast 150ms, --motion-popover 180ms, --motion-dialog 220ms with existing --ease-ios. Dialog enters/exits with opacity + translateY(10px) + scale(0.97); backdrop fades 180ms; @starting-style handles initial mount and Base UI data-ending-style handles exit. Reduced motion disables all transitions/animations.
- Popovers: Account menu uses Base UI data-starting-style/data-ending-style scale/opacity transitions; SearchableSelect and DatePicker use a shared popover-panel transition with a 150ms presence delay (0ms under reduced motion). Milestone dots transition colors; completion card gets a subtle entrance.
- Verification: headless Chrome traces confirmed dialog open 0 -> 1 over ~220ms, close fades over ~160ms with data-ending-style and unmount after ~170ms, Escape/backdrop/cancel paths animate, focus returns to trigger, scroll unlocks; SearchableSelect/DatePicker open and close scale/fade; menu opens/closes with Base UI attrs; reduced motion opens instantly with no transition. Preview route removed; lint, 85 tests and production build pass.
- Trade-offs: all dialog markup now goes through GlassDialog; Base UI controlled unmount waits for exit completion (~160-220ms). Revisit if a sheet/drawer presentation is added or if animation durations need per-platform tuning on physical Safari.


### ADR-074 — Portal-anchored select and date popovers [Adopt]
- 2026-12-31. On /settings the default time-zone dropdown was clipped by the glass Profile card and painted under the next card because the absolute list lived inside the card's clipping/stacking context.
- Added AnchoredPopover: renders popovers in a document.body portal with fixed positioning and z-50, matches the anchor input width (selects) or centers a 304px calendar clamped within 8px viewport margins, flips above when space below is insufficient, and repositions on scroll/resize/ResizeObserver.
- SearchableSelect and DatePicker render their panels through AnchoredPopover; outside-click checks include the portaled panel ref, while keyboard navigation, closing transitions and reduced-motion behaviour stay unchanged.
- Verification: preview at 320/390/768/1440px with a card below confirmed the timezone list is portaled in body, z-50 fixed, fully visible, top option hit-tested as list, option click selects and closes; DatePicker stays inside viewport on a short 700px viewport (bottom 692) and follows scroll; Escape closes; no console errors; lint, 85 tests and production build pass.
- Trade-offs: popovers are fixed-position and require scroll/resize listeners only while open. Revisit if anchored popovers need arrow keys across multiple open layers or native mobile pickers.


### ADR-075 — Visual hierarchy pass with one hero per page [Adopt]
- 2026-12-31. Review found the app had too many equally weighted glass cards, accent eyebrows, duplicate metrics and equal-weight action pills, flattening page hierarchy.
- Dashboard: ChallengeSummaryCard keeps the ring/saved/target hero and milestone track, replacing boxed Stat tiles with one quiet hairline metadata row (Slots completed, Current streak + longest); completion state remains a separate hero card.
- Challenges: removed the page eyebrow and long intro (one muted sentence), made Open dashboard/Set active the single filled jade primary action, Extend a secondary glass button, and Archive/Delete quiet text actions via new primaryPillButtonClass/quietActionClass and quiet props.
- Reports: removed page/card accent eyebrows except the small muted Period report label, removed the duplicate Saved so far stat, added Target beside the headline total, made Stat unboxed hairline columns across Progress/Period/Activity, and unified card headings to text-xl while keeping the main metric text-3xl.
- Settings: removed the page eyebrow/subtitle and duplicate Profile/Your account heading; kept Profile + defaults in one glass hero card and moved Data and account (Backup, Restore, Delete) to one plain column with hairline-divided sections. History now uses a muted context line instead of a jade eyebrow.
- Verification: preview at 320/390/768/1440px light/dark showed no overflow; dashboard ring/metadata, primary-filled challenge action, 3-stat Reports progress, unboxed period/activity stats, and Settings plain data sections rendered as intended; temp preview removed. Lint, 85 tests and production build pass.
- Trade-offs: fewer glass surfaces and boxed stats make Reports/Settings quieter but less card-like; no schema, RPC or behavior changes.


### ADR-076 — Full TypeScript migration and tooling dependencies [Adopt]
- 2026-12-31. As a prerequisite for installing liqui registry components (TSX source) without hand-porting, the owner approved TypeScript plus the shadcn/liqui utility dependencies.
- Added `typescript` (6.0.3), `@types/node`, `@types/react`, `@types/react-dom`, `tsx`, `class-variance-authority`, `clsx` and `tailwind-merge`; added `tsconfig.json` and removed `jsconfig.json`. All 95 `src` files, 15 tests, 2 scripts and `next.config` migrated to `.ts/.tsx`; relative source specifiers normalized to extensionless imports. `public/sw.js`, `eslint.config.mjs` and CSS stay non-TS.
- Scripts: `npm run typecheck` (`tsc --noEmit`), `node --import tsx --test tests/*.test.ts`, and `tsx`-backed `check:supabase`/`test:db`. Core domain/API types live in `src/lib/types.ts`; auth context is a discriminated union; Supabase boundaries are narrowed in `data.ts` and action states in `ActionState`. Strict null checks are enabled; `noImplicitAny` remains false for this migration pass with explicit typing applied to core logic and follow-up tightening.
- Verification: `npm run typecheck`, lint, 85 Node tests, disposable PostgreSQL suite (schema/RLS/commands/reset/account/templates/milestones/archive/preferences + concurrency) and production build pass; dev smoke checked `/login`, `/privacy`, `/terms`, `/support` and manifest. No SQL migrations or hosted database writes were performed in this migration.
- Trade-offs: legacy helper files still contain some implicit-any props; full strict-implicit-any hardening and shadcn/liqui component install are the next steps.


### ADR-077 — Apple Liquid Glass foundation with liqui components [Adopt]
- 2026-12-31. The owner asked for an Apple iOS-style Liquid Glass upgrade using liqui.design components on top of the TypeScript migration. The project already used `@liqui-design/glass` 0.7.0 and Base UI.
- Added `src/lib/utils.ts` (`cn` via clsx + tailwind-merge), installed the liqui Dialog registry source under `src/components/ui/liqui/dialog.tsx` (with `contentClassName` support) and switched `GlassDialog` to it; dialogs now use liqui's elevated glass geometry (radius 22, blur 1, refraction 130, bezel 30), scrim and data-starting/ending scale-fade transition. All existing controlled open/close behavior, focus handling and notice/refresh timing stay intact.
- Added `GlassThemeProvider` wrapping the app in `LiquiThemeProvider` (classic finish, auto material, squircle profile, stronger refraction/bezel scales, specular 0.86, frost 0.42). Retuned `GlassSurface` (refraction 120, bezel 26, frost 0.42, specular 0.86), `GlassPill` (refraction 52, bezel 12, frost 0.46, specular 0.84, highlight token hover wash) and tab indicator glass.
- Upgraded `.app-ambient` backdrop in light/dark with soft angled bands, conic light sweeps and teal/jade gradient forms so refraction has real edges to bend while body copy stays readable. Added accessibility fallbacks: `prefers-reduced-transparency` solid surfaces with backdrop filters disabled, `prefers-contrast: more` stronger rims/tint, and `forced-colors: active` Canvas surfaces.
- Verification: typecheck, lint, 85 tests and production build pass. Headless Chrome preview confirmed `.liqui-glass--refract` surfaces render backdrop layers in light/dark with no overflow; dialog opens/closes with liqui glass and zero console errors. Note: liqui 0.7.0 npm package does not export `LiquiBackdrop`, so Safari/Firefox currently use the kernel's frost fallback; Chromium gets refraction.
- Trade-offs: no new auth/data behavior; glass remains reserved for chrome/dialog/hero surfaces. Revisit when liqui publishes `LiquiBackdrop` or additional registry components are adopted (Button/Select/Tabs/Menu).


### ADR-078 — Complete liqui control migration for Menu, Tabs and Button [Adopt]
- 2026-12-31. Continued the Apple Liquid Glass UI pass by installing the liqui registry sources for `menu.tsx`, `tabs.tsx` and `button.tsx` (no hand-porting) and wiring them into the app.
- Account menu now uses liqui Menu/MenuContent/MenuItem/MenuLinkItem (glass popup radius 12, refraction 120, bezel 20, data-state scale/fade) while keeping the existing avatar trigger, links and sign-out form.
- GlassTabs now uses liqui Tabs/TabsList/TabsTab/TabsIndicator (30px groove geometry adapted to 44px touch height); Reports ranges/periods, dashboard slot filters and header sections keep existing link/onChange behavior.
- Standardized action buttons to 44px height, `text-sm`, `px-5` horizontal padding and pill radius across GlassPill, primary actions, dialog buttons, form submits and legal/auth CTAs; removed the mixed 48/52px heights and 13px dialog labels. MilestoneCelebration uses liqui Button; dialog popup radius aligned to 24px surface token.
- Verification: typecheck, lint, 85 tests and production build pass; preview at 390px showed 44px pill buttons, no overflow, liqui glass menu opening in-viewport with no console errors.
- Trade-offs: tab width and buttons remain content-sized where ungrouped; grouped mobile actions use equal grid columns. Slider/Switch/Select are registry-available but not added without a real product setting to control.


### ADR-079 — Complete Liquid Glass controls: glass selects, date picker and appearance [Adopt]
- 2026-12-31. Finished the pending glass implementation items on `liquid-glass`.
- SearchableSelect and DatePicker popovers now render through GlassSurface inside their portal-anchored wrappers (radius 18–20, refraction 110, bezel 22–24, frost 0.62, elevated); keyboard/portal positioning, closing transitions and option/date behavior stay unchanged.
- Installed liqui `lens.tsx`, `slider.tsx` and `switch.tsx` registry sources. Account settings gained an Appearance section with a Glass clarity slider (Clear ↔ Regular ↔ Tinted, persisted in localStorage, interpolating light/dark `--lq-tint` and `--lq-tint-deep` with a 220ms tint transition) and a Solid surfaces switch (`data-glass-solid` on html) that disables backdrop blur/refraction for maximum contrast.
- CSS adds `data-glass-solid` solid-surface overrides (light/dark) and respects reduced motion on tint transitions. All appearance state is local-only, no database/schema impact.
- Verification: typecheck, lint, 85 tests, production build; dev preview at 390px verified glass select panel (306×216) and calendar (298 wide, inside viewport), slider keyboard arrows updating tint/localStorage, switch toggling solid attribute/localStorage, no overflow or console errors; temp preview removed.
- Trade-offs: LiquiBackdrop still unavailable in kernel 0.7.0, so Safari/Firefox continue using frost fallback. Slider/Switch lens refraction relies on the local lens helper and is disabled gracefully where refraction is unsupported.


### ADR-080 — Dialog wash buttons, contrast-safe danger actions and flicker-free appearance [Adopt]
- 2026-12-31. Removed glass-on-glass secondary/danger buttons from all dialogs. Secondary actions (Cancel, Keep it saved, Not now, Keep challenge, Keep account) now use a flat token wash (`dialogQuietButtonClass`) with no backdrop filter; primary actions stay solid jade/mint; destructive actions use solid accessible red-600 with white text (`dialogDangerSolidButtonClass`). All remain 44px pill buttons in the same responsive action grid.
- Appearance preferences now apply before first paint through a tiny inline head script generated from `src/lib/glassAppearance.ts` stops (shared with GlassAppearanceControl); root `<html>` is suppressHydrationWarning. Stored tint is clamped to 40–100 so Clear mode keeps readable tint alpha (axe WCAG A/AA returned 0 violations at min in light and dark); labels are Clear <50, Regular <80, Tinted ≥80.
- Removed the conic-gradient and angled linear streak from `.app-ambient` (they caused visible vertical light bands through refraction on cards); backdrop now uses only smooth radial teal/jade/white fields.
- Verification: typecheck, lint, 85 tests, production build pass; 390px dark preview shows no vertical stripe through GlassSurface; early init applied stored tint before hydration; axe clean in light/dark; DeleteAccount dialog contains zero nested glass layers, both buttons 44px pill, quiet button backdrop-filter none and solid danger contrast-safe; temp preview removed.
- Trade-offs: minimum clarity remains limited to protect readability; inline appearance script relies on CSP inline-script allowance (replace with nonce/hash if CSP tightens).

### ADR-081 — Restore SaveLoop corner radii after liqui component adoption [Adopt]
- 2026-12-31. Migrating to liqui components silently replaced SaveLoop's radius set in three places: GlassTabs picked up liqui's 11px squircle indicator/groove instead of the full pill; SearchableSelect and DatePicker popovers used ad-hoc 18/20 instead of the 16px inset radius; the account menu used liqui's 12px menu panel instead of the 24px surface radius (which also shrank item corners to 6px). Restored via our wrappers: GlassTabs overrides `--lq-tab-r`/`--lq-tab-corner` and passes `glass={{ radius: radii.pill }}`; popovers use `radii.inset`; AccountMenuClient passes `glass={{ radius: radii.surface }}` to MenuContent. Dialog (24), cards (24), pills (999) and the milestone button were verified unchanged.
- The same Menu migration compacted the account menu: restored 8px container padding (`MenuContent contentClassName="p-2"`), 44px rows with `px-3`, 14px semibold text and normal leading, header `px-3 py-2`, and 4px full-width separator margins. `MenuContent` and `MenuSeparator` gained optional styling props (defaults unchanged).
- Verification: typecheck, lint, 85 tests, production build; 390px dark preview confirms full-pill tabs (indicator 22px radius at 44px height, groove 1002px, tabs 999px); 390px light/dark menu preview confirms 8px container, 44px rows, 12px item padding, 600 weight, 12px item radius and 4px separator margin; temp preview removed.
- Trade-off: wrappers must override liqui geometry explicitly if the vendored registry components are updated.

### ADR-082 — Use Liqui AlertDialog and Button for all confirmation dialogs [Adopt; supersedes ADR-080 dialog button styles]
- 2026-12-31. Added liqui's vendored `alert-dialog.tsx` registry source and a `GlassAlertDialog` wrapper, then migrated every confirmation dialog to it: Undo saving, Mark as saved, Extend challenge, Delete empty challenge, Delete account and Milestone reached. All now use the Liqui AlertDialog surface (radius 26/36 rendered, width 380, padding 24/22/18), AlertDialogTitle (16px bold), AlertDialogDescription (13px), AlertDialogActions (mt-5 / gap 10) and Liqui Button geometry (36px tall, 18px capsule radius, 13px medium text): glass/default Cancel actions via AlertDialogClose, solid accent/danger confirm actions, matching the Liqui alert-dialog docs.
- AlertDialog enforces explicit answers: Escape and outside-press close requests are ignored in `GlassAlertDialog`; Cancel/Keep actions close through Base UI AlertDialogClose and focus returns normally. `AlertDialogActions` accepts an optional className; dialogs pass `flex-wrap` so long labels fit at 320px without horizontal overflow.
- Confirmation dialogs no longer use the flat wash / 44px custom dialog buttons from ADR-080; other buttons remain unchanged.
- Verification: typecheck, lint, 85 tests, production build; 390px and 320px previews measured all six alert dialogs at 358px/288px wide, padding 22px 24px 18px, 16px title, 13px description, 36px buttons with 18px radius and 13px medium labels, no overflow, Escape stays open, Cancel closes, no console errors; temp preview removed.

### ADR-083 — Adopt Liqui Avatar for the account menu trigger [Adopt]
- 2026-12-31. Vendored `src/components/ui/liqui/avatar.tsx` from liqui registry and replaced the hand-rolled header avatar button with `MenuTrigger` composed via `render={<Avatar size={44} />}` (`nativeButton={false}`) and `AvatarFallback delay={0}`. The disc keeps the 44px touch target, gets liqui's size-derived optics (radius 22, 7px bezel ring, 44px refraction, 16px semibold uppercase initials) and remains an accessible `role=button` trigger. Added `focus-visible:outline-solid` so the existing focus-visible outline actually renders solid instead of inheriting `outline-style: none`.
- Verification: typecheck, lint, 85 tests, production build; 390px light/dark preview confirms 44px avatar, capsule radius, 16px semibold fallback, menu opens on click, keyboard Tab focus ring renders 3px solid mint, no console errors; temp preview removed.

### ADR-084 — Centralize all action buttons on Liqui Button variations [Adopt]
- 2026-12-31. Added `src/components/ui/Button.tsx` as the single app button API around liqui's vendored `Button`: `glass`, `accent` and `danger` variants at `sm` (28px) and `md` (36px) sizes, `fullWidth`, `iconOnly`, disabled/pending states, and button/link polymorphism (Next `Link` for internal routes, `<a>` for external/download links with matching Liqui glass/solid surfaces). Glass form actions that cannot use implicit native submission (Archive, Set active) trigger `requestSubmit()` on their form refs; accent/danger submits remain native buttons.
- Replaced every `GlassPill`, `glassPillButtonClass`, `primaryPillButtonClass`, `quietActionClass`, legacy dialog button class, and direct liqui Button import across pages, header nav, challenges, history, reports, settings, forms, auth and all six alert dialogs. Deleted `GlassPill.tsx`, `glassStyles.ts` and unused `DialogActions.tsx`. Status/navigation/destructive mappings: primary commits use accent, destructive actions use danger, secondary/navigation/cancel use glass; compact rows use sm.
- Intentionally retained native `<button>` elements for specialized controls that are not standard action buttons: 365-slot savings grid cells, date-picker field trigger/calendar cells/month chevrons, and searchable-select chevron affordance.
- Verification: typecheck, lint, 85 tests, production build; 390px light/dark preview confirmed glass/accent/danger at sm/md (28/36px, capsule radii 14/18px, 13px medium labels), internal/download links match native sizes (36px), icon link 44px circle, disabled states, full-width, AlertDialog composition and close behavior, no console errors or overflow; temp preview removed.

### ADR-085 — Restore smooth enter/exit animation for Liqui AlertDialog [Adopt]
- 2026-12-31. The Liqui AlertDialog registry classes transitioned `transform,opacity` (not Tailwind v4's `scale`/`translate`) and lacked `@starting-style`, so dialogs mounted open snapped into view. Added `.glass-alert-dialog` / `.glass-alert-dialog-backdrop` rules in `globals.css` using opacity + translate + scale transitions with `@starting-style`, `data-starting-style`/`data-ending-style` states, app motion tokens, and reduced-motion override; removed the dead legacy `.glass-dialog` CSS. AlertDialog popup/backdrop now use these classes.
- Verification: sampled computed styles on open/close — opacity 0→1, scale 0.9→1, translate 6px settle over 180–220ms ease-ios; exit fades/scales down in 160–200ms; backdrop fades 0→1 over 200ms and out in 160ms; reduced-motion transitions are none; no console errors. Typecheck, lint, 85 tests, production build pass; temp preview removed.

### ADR-086 — Adopt Liqui Form, Field, Fieldset and Input across forms [Adopt]
- 2026-12-31. Vendored Liqui `form.tsx`, `field.tsx`, `fieldset.tsx` and `input.tsx` registry sources. Migrated SetupForm, DisplayNameForm, PreferencesForm and RestoreBackupForm to `<Form>` + `<Field>` primitives and Liqui glass inputs; SetupForm Duration uses `Fieldset`/`FieldsetLegend`; SearchableSelect uses Liqui `Input` with an `end` chevron slot; DatePicker uses the same glass surface around its button trigger. Deleted the custom `fields.tsx` layer.
- Inputs use 16px text on mobile (`text-base sm:text-[13px] sm:leading-[18px]`) to prevent iOS Safari focus zoom while matching Liqui's 13px desktop geometry. Server/explicit errors render via `FieldError`, hints via `FieldDescription`; invalid/focus rings live on the glass surface. SearchableSelect/DatePicker keep hidden named inputs as the submitted values so the visible combobox/trigger is not duplicated into FormData.
- Verification: typecheck, lint, 85 tests, production build; 390px and 320px previews confirmed 42px mobile field height, 13px labels, glass input/select/date/file surfaces, select popup and calendar still open, no overflow or console errors; temp preview removed.

### ADR-087 — Match Liqui Slider appearance and smooth scrubbing [Adopt]
- 2026-12-31. Reworked GlassAppearanceControl to the documented Liqui Slider structure (`SliderLabel`/`SliderValue` row inside `Slider`, 8px rail, 25×16 resting knob / 41×27 grabbed lens). Appearance now sits in its own `.appearance-panel` card (same radius/padding/shadow/rim language as surrounding cards but without `backdrop-filter`) so the thumb lens refracts its painted background instead of the panel tint; all Settings sections use consistent `mt-6` spacing.
- Form submit buttons were stretching full-width because Liqui `Form` is a column flex container; Save name/Save defaults use `self-start` and Restore backup uses `w-full self-start sm:w-auto` so shared Button sizing matches the rest of the app.
- Coalesced drag updates to one requestAnimationFrame per frame (state + root tint tokens) and persist localStorage on `onValueCommitted` instead of every pointer move.
- Verification: typecheck, lint, 85 tests, production build; 390px preview confirms lens geometry, rail visible through grabbed lens, tone label updates (Clear/Regular/Tinted), commit persists tint, no overflow/console errors; temp preview removed.

### ADR-089 — Bring Liqui TabBar pill physics into existing GlassTabs [Adopt]
- 2026-12-31. Added `GlassTabPill.tsx` using Liqui TabBar's spring/lens engine for the existing GlassTabs indicator, keeping the current 50px track, 3px padding, 44px pill height, equal-width layout, widths and placement unchanged. The pill now springs between tabs with velocity stretch, press swell capped to fit the existing track, fill thinning and lens refraction opening; pointer down moves the pill toward the pressed tab and labels sink slightly.
- GlassTabs now tracks active `[data-active]` tabs via MutationObserver + ResizeObserver, handles pointerup/cancel cleanup, and preserves Base UI Tabs semantics, link mode, counts and keyboard arrow selection. Because all four tab groups share GlassTabs, section tabs plus Pending/Saved/All, chart ranges and report periods all receive the motion.
- Fixed switching bounce: release no longer unconditionally re-settles to the previous active tab. If release lands inside the pressed tab, the pill stays on that target while click/activation/navigation confirms it; an outside release/cancel returns to the active tab. MutationObserver always follows real `data-active` changes and `place()` dedupes identical targets.
- Restored the glassy rest look: the pill now combines TabBar physics with a tinted `--lq-tint`/`--lq-tint-deep` gradient layer, backdrop blur/saturation + refraction filter, specular rim/shine overlay, stronger resting lens, and press-driven tint thinning; press still thins the highlight fill and opens the lens.
- Verification: typecheck, lint, 85 tests, production build; 390px/1024px previews confirmed track 358×50 / pill 117×44 aligned exactly to active tabs, monotonic click trajectories (control and link tabs, zero reversals), press swell/stretch inside track, and glassy light/dark rest screenshots; temp preview removed.

### ADR-090 — Persistent section shell and shared TanStack Query cache [Adopt]
- 2026-12-31. Added `@tanstack/react-query` (owner requested caching) and moved `/`, `/reports`, `/history` into a shared `(sections)` route-group layout with one persistent `.app-ambient` wrapper, persistent `AppHeader` (pathname-driven `HeaderNavLinks`/`HeaderMobileTabs`), `SavingsProvider`, and shared `AppFooter`. The section `GlassTabs` pill now stays mounted across route navigation so its spring motion continues instead of resetting/rebouncing; non-section pages keep their independent headers.
- The layout loads the shared authenticated bootstrap once (active challenge + entries, profile greeting, challenge list, deletion status, milestone acknowledgements) via `loadSectionsBootstrapData`; `SavingsProvider` seeds a TanStack Query cache under `["savings-sections"]` (staleTime 30s, focus/reconnect refetch, retry 1). Dashboard, Reports and History views now consume that shared client cache; Reports period/range derive from URL search params against cached entries. `router.refresh()` after mutations pushes fresh server bootstrap data into the Query cache without remounting the shell; focus refetch uses the `loadSectionsDataAction` server action. No Supabase reads occur when switching section tabs within the shell.
- Auth-disabled routes keep existing welcome/redirect behavior; `Suspense` wraps the async shell for Cache Components compatibility. Reports now reads URL data through `useSearchParams` inside a Suspense boundary (avoiding the `instant-shell-url-data` error). Section layout uses a client `SectionsRedirect` gate instead of calling `redirect()` inside the layout (avoiding Next's instant-validation redirect failure), with `export const instant = false` on the layout. No webhooks added.
- Verification: typecheck, lint, 85 tests, production build pass; unauthenticated `/`, `/reports`, `/history` redirect to `/login` with no console errors; owner confirmed section switching feels snappy in the live app. Full write-up: `docs/CASE-STUDY-persistent-tabs-and-caching.md`.

### ADR-091 — Adopt Liqui Progress for milestone track [Adopt]
- 2026-12-31. Vendored `src/components/ui/liqui/progress.tsx` (`Progress`, `ProgressLabel`, `ProgressValue`, `ProgressTrack`) from the Liqui registry. Refactored `MilestoneTrack` to render Liqui `Progress`/`ProgressTrack` (10px glass lens track, solid `--lq-accent` fill, Base UI progressbar semantics, 500ms width transition) with the existing 0/25/50/75/100 threshold dots, labels and SR summary overlaid above it. `ProgressRing` (circular gauge) and `ProgressChart` (report chart) remain custom since Liqui Progress is linear-only.
- Polish: removed the circular milestone markers entirely; the Liqui glass track now stays clean and milestone progress is shown by the existing 0/25/50/75/100 labels, which transition to accent (`jade`/`mint`) once reached and stay muted when unreached.
- Verification: typecheck, lint, 85 tests, production build; 390px previews confirmed clean single-capsule track, accent label progression at 4/25/62/100%, role=progressbar aria values, no console errors; temp preview removed.

### ADR-092 — Consistency and accessibility polish sweep [Adopt]
- 2026-12-31. Fixed contrast regressions from Liqui Button adoption: dark-mode accent buttons now use deep-teal labels on mint (8.95:1), and danger tokens/buttons use red-600 (4.83:1). Restored solid/reduced-transparency behavior for custom glass surfaces (`GlassTabPill`, slider/switch lens thumbs, `.appearance-panel`) using `--lens-filter-override` and surface overrides; forced-colors now covers `.appearance-panel`. GlassThemeProvider syncs stored tint on OS theme changes anywhere in the app, not only Settings.
- Consistency: support page Telegram CTA now uses shared `Button`; focus rings standardized with `focus-visible:outline-solid`; action buttons get an invisible coarse-pointer hit-area expansion to meet 44px touch targets; form chips/file input use neutral wash; SetupForm/DisplayNameForm/RestoreBackupForm clear field errors on edit and reset on submit; Reports period tabs fit 320px via tighter fluid tab padding; section/card spacing normalized (`mt-6`, `p-5 sm:p-6`) across Dashboard/Reports/History/Challenges/Setup; footer/legal/auth secondary text uses muted tokens instead of low-opacity text; disabled report arrow uses the same glass icon button with dimmed opacity; unused `GlassDialog` and `liqui/dialog.tsx` removed and `useGlassDialog` folded into `GlassAlertDialog`.
- Docs: README architecture/UI-system sections rewritten for TypeScript, Liqui components, persistent sections/TanStack Query, forms and current test counts; ADR-091 progress track updated.
- Verification: typecheck, lint, 85 tests, production build pass; Computed color check confirmed dark accent `#102e32` on mint and danger `rgb(220,38,38)`/white; 320px preview confirmed 248px period tab list with no overflow; solid mode confirmed backdrop filters become `none` on tab pill and lens surfaces; temp preview removed.

### ADR-093 — Remaining deep-audit polish: appearance sync, neutral gates, route-aware errors, grid memoization [Adopt]
- 2026-12-31. `GlassAppearanceControl` keeps its slider/switch UI hidden (`invisible` + `aria-busy`) until stored tint/solid values are read in the first rAF, so saved settings no longer visibly jump from defaults on Settings load; CSS tint was already applied pre-paint by the head boot script.
- `SectionsRedirect` now renders a compact centered "Checking your session..." status instead of the dashboard skeleton, so unauthenticated section visits do not flash fake page content before `router.replace`; the client gate remains because Next 16 rejects `redirect()` in a Suspense-wrapped layout.
- Replaced the layout's hardcoded `LoadError` with client `SectionsLoadError`, which uses `usePathname()` to show route-specific copy and retry targets for `/reports`, `/history` and `/`; `LoadError` accepts an optional `message`.
- `SavingsGrid` extracts a memoized `SlotCell`, stabilizes `openSlot`/`handleFilterChange`, and memoizes visible slots and filter items so unrelated dialog/notice state changes no longer re-render all 365 slots.
- `DatePicker` calendar cells and month navigation buttons are 40x40px with zero grid gaps for better phone tap accuracy.
- Verification: typecheck, lint, 85 tests, production build pass; 320px browser preview confirmed 40x40 calendar cells with no horizontal overflow, stored appearance applied without a visible default state, unauthenticated `/reports` shows the neutral session status and lands on `/login` with no console errors; temp preview removed.

### ADR-094 — Personalised 404 page [Adopt]
- 2026-12-31. Added root `src/app/not-found.tsx` for unmatched routes. It reuses the public shell (`AppHeader active="public"`, `AppFooter width="wide"`, `.app-ambient`) and a single centered `GlassSurface` card with a quiet unboxed 404 numeral, the calm line "This page slipped through the loop.", a `Button href="/"` back to the app and a 44px-tall text link to `/support`. Tokens and existing focus-ring classes only, so light/dark, solid-surfaces, reduced-transparency, more-contrast and forced-colors inherit. Root placement avoids the authenticated `(sections)` layout and its auth gate.
- Verification: typecheck, lint, 85 tests, production build pass; browser checks at 320/390/768/1024/1440px in light and dark showed no horizontal overflow, 448px card at desktop, title "Page not found — SaveLoop", working nested-path 404 and visible focus rings; temp checks done without files left behind.

### ADR-095 — Rounded field controls [Adopt]
- 2026-12-31. Changed the shared field surface radius from Liqui's 9px (13px rendered) to the app's rounded-inset token: `liqui/field.tsx` (`FieldControl`), `liqui/input.tsx` (`Input`, also used by `SearchableSelect` and the restore file picker) and `DatePicker.tsx` trigger. LiquiGlass renders the 16px request as a capsule at field heights (18px on 36px desktop controls, 21px on 42px mobile controls), matching the pill buttons/tabs and the rounded-inset dropdown/calendar panels. The login screen has no form fields (Google OAuth button only), so it inherits the change through the shared Button/GlassSurface primitives.
- Height standardization: controls were aligned to the 44px capsule system used by header nav pills and the avatar. `md` buttons/links use `py-[14px]` with `leading-4` and radius 22; fields use 16px mobile text with `py-[10px]` and 13px text with `py-[13px]` from `sm`; duration chips are `h-11`; calendar nav buttons are `size-11` and day cells `h-11` flexible width. The restore file input drops extra vertical padding so it also measures 44px. The login screen has no inputs; its Google submit button remains 44px with its larger 14px semibold label.
- Verification: typecheck, lint, 85 tests, production build; browser measurement at 320px, 390px and 1024px confirmed duration chips, Display name, Currency, Date, file input, shared glass/danger/link buttons, Create challenge/Restore backup, calendar arrows and day cells all 44px with no overflow; temp preview removed.
