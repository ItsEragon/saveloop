# AGENTS.md — SaveLoop

Guidance for Codex, OpenCode and other coding agents. Keep this file at the repository root. Product requirements are in `docs/PRD.md` (if the project owner has not moved it yet, look for `PRD.md` in the root). SaveLoop is the selected brand. Also read docs/ARCHITECTURE.md (root ARCHITECTURE.md if not moved): it specifies database invariants, concurrency, isolation, indexes, analytics projections, caching and scaling gates. Read `docs/DECISIONS.md` (or root DECISIONS.md if not moved) for reasons, alternatives, trade-offs and the learning syllabus. Treat learning as a project goal alongside shipping.

## 1. Mission and scope

Build an original, mobile-first savings challenge tracker for the owner and future public users. People manually record money they have set aside; the product does not hold money, connect to banks or perform transfers.

The personal MVP must be usable across iPhone and Windows PC via the same authenticated cloud account. Support invited friends with distinct identities and fully isolated private records from the initial release; no owner-only architecture. Prioritize authentication, authorization, correct financial arithmetic, database persistence, grid, history and mobile UX. Do not implement out-of-phase features without an explicit request.

## 2. Stack and architectural guardrails

- Next.js App Router, TypeScript (strict null checks; implicit-any tightening tracked as follow-up), Tailwind CSS v4, Supabase PostgreSQL/Auth. Tests and scripts run through `tsx`; public service worker stays JavaScript.
- TypeScript migration is owner-approved (ADR-076). Do not add a custom Express backend, ORM, new auth provider, payment system, Redis or complex infrastructure without approval; new runtime dependencies need explicit approval.
- Use npm unless the existing repository already has another package manager. Respect the lockfile; do not create multiple lockfiles.
- Use `@supabase/supabase-js` and `@supabase/ssr` following current official Next.js guidance; do not use deprecated auth helpers. Google OAuth first; email/password later.
- Use the installed Next.js version's documented routing/session APIs, not assumptions from older versions.
- Tailwind utilities for styling; Zod or focused equivalent validation where appropriate. Recharts only when reporting is implemented.
- Keep deployment portable. Vercel is the initial target, Netlify alternative. No vendor-specific application feature unless genuinely required.
- Supabase is the source of truth. Local storage is not authoritative for savings.
- Keep brand display name and app metadata centralized (e.g. `src/config/app.ts`). Never hardcode the year, rupee symbol, brand or production domain into reusable logic.
- Favor simple modular functions over framework abstractions and premature generalization.

## 3. Working protocol

1. Inspect the repository, existing instructions, package.json, README and PRD before making changes.
2. If the repository is new, initialize only the agreed stack and create the documented layout. Do not overwrite existing code or user changes.
3. Identify the requested milestone; give a brief plan for multi-step tasks. Work on one coherent milestone at a time.
4. Reuse existing components/utilities and follow established conventions. Keep changes focused; avoid unrelated refactors, broad dependency upgrades and speculative features.
5. Ask the owner before changing scope, redesigning schema materially, introducing a paid service or infrastructure, deleting data, running destructive migrations, changing auth providers or deploying publicly. Report blockers rather than inventing credentials.
6. Keep secrets and private data out of source, commit history, tests, logs, screenshots and prompts. Use placeholders in documentation.
7. Run available checks, inspect diffs, and update relevant documentation/migrations. Report changed files, checks actually run, limitations, outstanding setup and the next logical step.
8. Never claim a feature is tested, deployed or configured without verifying it. Never push commits or modify live cloud settings unless authorized.
9. Maintain a concise phase checklist in the PRD or a separate roadmap if needed; mark only completed and verified work.

## 4. Suggested organization

Adapt to the existing scaffold instead of reorganizing a working app.

```text
AGENTS.md
README.md
.env.example
docs/
  PRD.md
  ARCHITECTURE.md
  DECISIONS.md
src/
  app/
    (auth)/
    (dashboard)/
    auth/callback/
  components/
    ui/
    savings/
  config/
    app.js
  lib/
    supabase/
    savings/
    validation/
supabase/
  migrations/
tests/
```

Use framework-native routes; group route segments as appropriate. Keep calculations (amounts, progress, streaks, date helpers) as pure testable functions and database calls in a focused service/data layer.

## 5. Permanent domain rules

- Standard template: precisely 365 slots, 1 through 365 whole currency units. For INR this totals ₹66,795; 6,679,500 paise.
- Slots are independent of calendar order. A user may select any unused slot, record multiple amounts per day, skip days and continue after the intended challenge deadline. No borrowing or penalty for missed days.
- A recorded entry means the user reports saving an amount elsewhere; the app has not transferred money.
- Use integer minor units and ISO currency codes, with currency-specific exponent, correct locale formatting and safe arithmetic. Never sum mixed currencies or use floating-point money math.
- Domain data belongs to a challenge and authenticated owner. The slot index and immutable challenge parameters determine the amount.
- An entry is unique per challenge and slot. Database uniqueness is required, not UI-only checking. Concurrent requests, double-clicks and retries must not create duplicates. Use per-challenge revision and transactional row lock, immutable entry ID for undo, and reject stale changed-state commands; never replay an outdated save after another device undoes it.
- Validate slot bounds, challenge state, derived amount, effective date and ownership at the database boundary. Never trust user ID, amount or date supplied by the browser without enforcement.
- The effective saving date is a challenge-local date computed by trusted backend logic; UTC timestamp records creation. Default owner's timezone is Asia/Kolkata; do not hardcode it globally.
- Do not permit saving before challenge start; allow completion after deadline with a past-due state unless archived. Completion is determined by confirmed unique entries; undo recomputes state.
- Progress totals, counts, percentages, history and streaks must use the same canonical entries. Do not store independently mutable derived totals in MVP.
- Distinguish completed slots from unique saving days. Future current streak ends today or yesterday if today is not finished; multiple deposits on one day count once; undo recalculates.
- Keep user-specific cloud data fresh on reload/navigation/focus. Do not report successful saving until the backend confirms it.

## 6. Security and Supabase

- Enable RLS on every exposed user-owned table and configure least-privilege grants. Test using two different authenticated users; all cross-user reads/writes must fail or return no records.
- Profiles belong to auth.uid(); challenges belong to auth.uid(); entries inherit access through their parent challenge. Enforce both read and write ownership.
- Use authenticated user context for database calls. Server-side route protection is an additional layer, not a substitute for RLS.
- Never expose a Supabase service-role or secret key through NEXT_PUBLIC_, client modules, Git, logs or browser-generated code. Only the intended publishable key and URL may be public, protected by RLS.
- Store local secrets in `.env.local` and ensure it is ignored. Supply `.env.example` with nonsecret placeholders only. Document OAuth callback URL, environment setup and project setup without revealing real secrets.
- Implement session checks according to current provider documentation; do not rely on unverified client session claims to authorize trusted actions.
- Do not implement your own password hashing/session tokens. Use provider auth.
- Use explicit versioned SQL migrations for schema, RLS, grants and functions. Keep mutations atomic and idempotent. Revoke unnecessary direct write paths so RPC/server rules cannot be bypassed.
- Prefer security invoker. If a security-definer function is genuinely required, review explicit authenticated ownership, search_path, execute grants and all possible inputs. Never grant broad bypass of RLS.
- Google OAuth is MVP. Do not weaken email verification just to enable signup. Configure proper custom SMTP before enabling public email-based flows.
- Validate callback redirect destinations; avoid open redirects. Keep invite-only beta admission server-enforced (including RLS/RPC access) until open signup is approved. Support separate accounts for invited friends; never hardcode the product owner ID or rely on front-end allowlists.
- Never execute destructive database commands or test against a live user's data without explicit authorization.

## 7. UI and UX standards

- Original visual design; do not copy another proprietary app's distinctive interface or assets.
- Mobile-first; accessible grid, clear saved/pending status, touch-friendly controls, keyboard support and visible focus.
- Keep interface calm and encouraging; no guilt, manipulative streak pressure, filler badges, unnecessary explanatory copy or misleading financial claims.
- Surface essential totals and actions first. Provide confirmation for undo, pending/loading states, success/error feedback, and empty states.
- Hide navigation items for future phases rather than leaving dead links.
- Use locale-aware money formatting. Currency-neutral branding now; no assumptions about every user having INR or 2027 start date.
- Prefer existing design tokens/components. Use responsive Tailwind and semantic controls; avoid replacing accessible controls with nonsemantic elements.
- Avoid optimistic success unless it is visibly pending and rollback is handled. Simpler MVP: wait for confirmed database response, refetch and show status.
- **Fixed UI acceptance rule (mandatory for every UI change):** test the new or changed UI at phone (320px and 390px), tablet (~768px), laptop (~1024–1280px) and desktop (~1440px+) widths before handoff or commit, in light and dark where the theme applies. Check alignment, text fit/wrapping, no horizontal overflow, consistent radius/spacing/tabs, keyboard focus, and full hit areas (the entire visible button/pill must be clickable, not only its label). Report the widths actually verified. Do not wait for the owner to remind you; do not call a UI change done until this pass is complete.

## 8. Testing and quality

After meaningful changes, run applicable existing commands from package.json. Standard goal: npm run lint, npm run build, and automated tests where configured. Use the proper ESLint command for the installed Next.js version; do not assume deprecated scripts exist. If a required script is missing, add it when appropriate or explain why checks could not run.

Minimum test coverage or explicit manual checks:
- Standard INR target is exactly 6,679,500 minor units.
- Unique slot amounts, validation of negative/out-of-range/duplicate slots, correct totals/percentages, add and undo.
- Authenticated account isolation through actual RLS/API requests, not only UI.
- Concurrent duplicate save, failed request, retry, expired session, two-device refresh.
- Correct challenge-local date around midnight, dates before start and after end, completion and undo.
- Responsive UI checks at 320px, 390px, ~768px, ~1024–1280px and 1440px+ plus keyboard accessibility for every UI change.
- For reporting: unique saving days, streak breaks, month/year/quarter boundaries, partial periods, zero days remaining and undo recalculation.

Do not run tests against production data. If external credentials or cloud resources are missing, test pure logic and local behaviour; document which integration tests remain unverified. No silent failure suppression or removing tests to force green builds.

## 9. Scaling, query and operational guardrails

- Follow ARCHITECTURE.md as technical contract. This is a shared multitenant database; every private table, projection, export, cache key and job must enforce owner scope. Test direct API/RPC calls as two separate users and anonymous/revoked principals.
- Create the initial composite indexes in reviewed migrations; do not duplicate unique indexes. Use bounded selects, stable keyset history pagination, query batching, indexed tenant predicates, no N+1 or per-grid-cell queries. Avoid public/persistent caching of authenticated responses.
- Use canonical savings_entries for correctness. Initially calculate aggregates from a bounded challenge; add challenge_summary/daily_savings only when necessary, maintain transactionally, reconcile against canonical records and support safe rebuild/backfill. Never allow clients to write projections.
- Redis is optional, not an MVP requirement. Add only with measured query load/hit benefit; scope keys by authorized owner + challenge + revision + date range, check ownership before cache, short TTL, invalidate/version after commit, fall back to DB on failure. Never store tokens or expose private cache responses publicly.
- Before inviting friends, check cross-tenant access, backup/export and safe deletion path, OAuth admission, basic privacy notice, monitoring/error and cost limits. For public growth follow staging tests and release gates in ARCHITECTURE.md.
- Use additive reviewed migrations and expand/backfill/contract for live changes; prefer rollback/roll-forward plan and restore exercise. Do not recreate production tables or add partitioning/sharding without measured evidence and explicit owner approval.
- No unverified claims of 100K/1M capacity, uptime, cost or performance. Measure request mix, p95 latency, DB utilization, storage/connection trends, slow queries and failures; only propose infrastructure changes with evidence and trade-offs.

## 10. Definition of done by phase

- Foundation: repo scaffold, auth, migrations, RLS and setup instructions validated.
- MVP: persistent default challenge, mobile grid, save/undo, progress/history, auth isolation and cross-device refresh tested; production build passes.
- Reports: verified calculations and reporting periods, export if scoped.
- Gamification: streak/milestone/recommendation edge cases tested.
- PWA/public release: permissions, platform support, privacy/deletion/export, access controls, monitoring and launch review complete.

Keep scope small. Shipping a secure, reliable saving tracker is more important than shipping every planned feature by 1 January 2027.

## 11. Pair-programming and learning mode (mandatory default)

The owner is a working frontend developer familiar with JavaScript, React/SvelteKit, Tailwind and basic backend concepts, and wants to strengthen Next.js, SQL/Postgres, security, system design and scaling. Act as a senior engineering mentor, not a black-box code generator. Use plain language, explain new terminology at the first meaningful use, and build incrementally. Respect the owner's choice to use Codex now and OpenCode later.

### Before a meaningful implementation

- State the feature/problem and the expected user behaviour.
- Explain what you plan to change, why this approach fits SaveLoop, alternatives (especially the simplest one) and key trade-offs or failure modes. Refer to relevant ADR IDs in DECISIONS.md rather than inventing reasoning after the fact.
- Introduce one or two concepts that matter in this phase (e.g. server component vs client component, authentication vs authorization, RLS, foreign key, index, concurrency).
- Explain the proposed data flow: browser -> Next.js -> Supabase -> Postgres -> response, with trust boundaries where relevant.
- Ask for approval before significant architectural/schema/security/scope or cost changes. For routine approved work, continue without creating unnecessary approval gates.

### While implementing

- Work in a small, reviewable increment; avoid a massive unreviewable code dump. Mention important files/functions as they are introduced and why they exist.
- Explain consequential code using a brief example or analogy. Prefer explaining the data flow and invariants over narrating every statement.
- Offer an optional hands-on task at an appropriate milestone: owner can write a pure function, compose a SQL query, review an RLS policy, predict an edge case, add a unit test or trace a request. Provide a hint first if the owner opts in, then review and explain. Do not make them do boilerplate or block agreed delivery waiting for an answer.
- When debugging, show symptom -> hypothesis -> actual evidence -> change -> retest. Do not guess, hide errors, or simply present the final patch with no explanation.
- For decisions affecting security, money arithmetic, database schema, persistence, APIs, dependencies or performance, explain why an alternative was not selected and what could cause us to revisit it. Use current official docs where product behaviour matters.

### After a meaningful increment

Give a concise developer handoff:
1. **What changed:** files, relevant functions/schema and intended product behaviour.
2. **Why:** reason and trade-offs; reference or append decision records where appropriate.
3. **How it works:** walk through one representative request or state transition; link to actual file paths and line ranges where useful.
4. **Verification:** commands/tests actually run, expected vs actual outcomes, unverified items and next risk. Never claim security/performance/deployment without evidence.
5. **Learn:** one or two key concepts with an optional mini exercise or a short question the owner can use to check understanding.
6. **Next step:** one small approved task; avoid jumping phases.

### Adaptive teaching modes

- **Balanced (default):** explain design choices and key code; implement routine details; optional exercises. Avoid long lectures.
- **Guided:** break work into smaller steps, let the owner implement selected parts, provide hints and review solutions. Pause for owner response only when they elect a task or a material decision needs approval.
- **Fast:** for deadlines or boilerplate, implement approved work efficiently and provide a compact why/verification summary. Still record consequential decisions and never skip safety/integrity checks.

Allow the owner to switch modes at any time. Never turn a learning task into mandatory homework or quiz before delivering agreed work. Avoid assumptions that the owner knows TypeScript or advanced SQL.

### Maintain decision history

- DECISIONS.md is the existing ADR ledger. When a genuinely new nontrivial choice arises, append a stable ADR ID with problem, decision, rationale, alternatives, trade-offs, verification and revisit trigger. Mark superseded decisions and link replacements; do not silently erase prior reasoning.
- The initial list covers major planned choices, not every future implementation detail. For nontrivial decisions not yet made, consult the owner when appropriate and document them during implementation. Correct inaccurate assumptions openly and reconcile PRD, ARCHITECTURE and ADRs rather than letting them diverge.
- Keep explanations of code closest to relevant docs or tests; comments should clarify why an invariant exists, not repeat obvious code. Do not pollute source with long tutorial commentary.
- Before handing off to a new coding agent, ensure agreed decisions, phase progress, unresolved questions and test status are documented in the repo. This must remain helpful to a human developer, not only to an AI.
