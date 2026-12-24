-- Remove the example-email trigger that could automatically grant admin
-- membership to a newly-created Auth user. Keep the existing allowlist row;
-- administrators must now be provisioned only through a trusted process.
drop trigger if exists class_memory_admin_bootstrap on auth.users;
drop function if exists private.bootstrap_class_admin();
