-- Metadata only. Run with the CLI's --read-only flag on the development project.
select n.nspname as schema_name, c.relname as table_name, c.relrowsecurity as rls,
  (select count(*) from pg_policy where polrelid = c.oid) as policies,
  has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as anon_any_access,
  has_table_privilege('authenticated', c.oid, 'SELECT') as auth_select,
  has_table_privilege('authenticated', c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as auth_write_or_admin,
  (select string_agg(conname, ', ' order by conname) from pg_constraint
    where conrelid = c.oid and convalidated) as constraints,
  (select string_agg(indexrelid::regclass::text, ', ' order by indexrelid::regclass::text)
    from pg_index where indrelid = c.oid and indisvalid) as indexes,
  (select string_agg(tgname, ', ' order by tgname) from pg_trigger
    where tgrelid = c.oid and not tgisinternal and tgenabled in ('O','A')) as triggers
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'private') and c.relkind = 'r'
  and c.relname in (
    'profiles', 'challenges', 'savings_entries', 'beta_admissions', 'admission_events',
    'account_deletion_requests', 'account_events', 'milestone_acknowledgements'
  )
order by n.nspname, c.relname;
