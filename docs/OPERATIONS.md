# SaveLoop operations runbook

Owner-facing checklist for the private beta. Keep secrets, database passwords and user data out of Git, chat and logs.

## Before inviting friends

1. **Verify the deployment**: confirm Vercel is serving the latest `main` commit and that `/login`, `/support`, `/terms`, `/privacy` and the authenticated dashboard load on `https://saveloop.tecknoking.com`.
2. **Authenticated iPhone pass**: sign in, create/save/undo, open Reports, download a backup from Account settings, check the avatar menu. PWA install/offline was verified separately.
3. **Operator backup → restore drill**: follow the `Data safety before inviting friends` section in `README.md`; restore a data dump into a separate disposable Supabase project (never over live data) and verify counts, ownership and RLS.
4. **Review public copy**: read `/terms` and `/privacy`; confirm the public Telegram support link and its privacy settings are acceptable.
5. **Confirm the first cleanup run**: `pg_cron` job `saveloop-account-cleanup` runs daily at `03:15 UTC`. After the first run, check `cron.job_run_details` (query below). If empty, verify `cron.job.active = true` and check database logs; run the cleanup functions in a transaction on a test project before relying on them.

## Rate limits and abuse review

- **Auth / invites**: `SAVELOOP_AUTH_ENABLED=true` protects app routes; `beta_admissions` is the server/RLS admission gate. New accounts remain pending until the owner inserts their UUID. Review Supabase Dashboard → Authentication settings/rate limits (email OTP/magic links, OAuth callbacks, session lifetime) and Google Cloud OAuth consent/publishing status before a wider launch. Do not add email-based public signup without custom SMTP.
- **Database boundaries**: RLS is enabled on every exposed table; direct table INSERT/UPDATE/DELETE grants are revoked; all mutations use narrow `security definer` RPCs with `search_path = ''`, active-admission and ownership checks, and EXECUTE granted only to `authenticated`. Migrations through `20261229000600` are applied to Mumbai.
- **Growth limits**: challenge creation is blocked while another open challenge would overlap; a user may hold at most 50 challenges (trigger `challenge_limit`). Backup upload is capped at 512 KB, 50 challenges and 365 entries per challenge, and restore only works on an empty account. Account deletion is a 30-day grace request + daily purge; empty inactive accounts are pruned after 6 months.
- **Support**: no email or feedback endpoint is exposed. Support is an external Telegram link on `/support`; users are warned not to send passwords/banking details. Monitor Telegram manually.

## Logging, monitoring and cost limits

- **Application logs**: `[timing]` logs record only path stages and durations (no email, name, token or amount). Keep it that way; never log auth headers, cookies or backup contents. Vercel Functions run in `bom1`; check project logs for errors/latency spikes.
- **Database / auth**: use Supabase Dashboard → Reports/Logs/Advisors and check database size, active connections, Auth MAU/requests and API egress against current plan limits. Free-tier projects can pause or enforce limits; confirm billing alerts/spend caps manually before sharing more widely.
- **Cleanup job**: query scheduled runs with:
  ```sql
  select jobid, status, return_message, start_time, end_time
  from cron.job_run_details
  order by start_time desc
  limit 10;
  ```
- **Backups**: the app has user-facing JSON export/restore; operator full-project backup remains a Supabase CLI/dashboard task. Test restore into a disposable project; do not run destructive restores against the live project.

## Read-only operational checks

Run through the linked Supabase CLI (`npx supabase db query --remote --read-only`):

```sql
-- Data counts (no user content)
select
  (select count(*) from auth.users) as auth_users,
  (select count(*) from public.beta_admissions where revoked_at is null) as active_admitted,
  (select count(*) from public.challenges) as challenges,
  (select count(*) from public.savings_entries) as entries,
  (select count(*) from public.milestone_acknowledgements) as milestone_acks;

-- Database size
select pg_size_pretty(pg_database_size(current_database())) as database_size;
```

Metadata checks live in `tests/db/inspect-schema.sql` and `tests/db/inspect-commands.sql`; run them read-only after each migration. Never run the fixture/command test SQL against the hosted project.
