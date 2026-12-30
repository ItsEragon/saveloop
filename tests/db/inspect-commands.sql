-- Function metadata only. Run with the CLI's --read-only flag on the development project.
select p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as arguments,
  p.prosecdef as security_definer,
  p.proconfig as config,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_execute
from pg_proc p
where p.pronamespace = 'public'::regnamespace
  and p.proname in (
    'create_initial_challenge',
    'create_challenge',
    'set_active_challenge',
    'extend_challenge',
    'delete_empty_challenge',
    'record_savings_entry',
    'undo_savings_entry',
    'reset_empty_initial_challenge',
    'restore_savings_backup',
    'request_account_deletion',
    'cancel_account_deletion',
    'get_account_deletion_status',
    'update_profile_display_name',
    'update_profile_preferences',
    'acknowledge_milestones',
    'set_challenge_archived',
    'is_admitted'
  )
order by p.proname;
