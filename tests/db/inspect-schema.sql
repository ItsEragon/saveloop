-- Metadata only. Run with the CLI's --read-only flag on the development project.
select c.relname as table_name, c.relrowsecurity as rls,
  (select count(*) from pg_policy where polrelid = c.oid) as policies,
  has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as anon_access,
  has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as authenticated_access,
  (select string_agg(conname, ', ' order by conname) from pg_constraint
    where conrelid = c.oid and convalidated) as constraints,
  (select string_agg(indexrelid::regclass::text, ', ' order by indexrelid::regclass::text)
    from pg_index where indrelid = c.oid and indisvalid) as indexes,
  (select string_agg(tgname, ', ' order by tgname) from pg_trigger
    where tgrelid = c.oid and not tgisinternal and tgenabled in ('O','A')) as triggers
from pg_class c
where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
  and c.relname in ('profiles', 'challenges', 'savings_entries')
order by c.relname;
