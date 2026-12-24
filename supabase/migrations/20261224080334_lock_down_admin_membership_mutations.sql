-- The single-admin dashboard only needs to read its own membership row.
-- Keep membership changes out of the public Data API; provision administrators
-- only through trusted database-owner operations.
drop policy if exists "admins manage admin list" on public.admin_users;

create policy "admins read own membership"
  on public.admin_users
  for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke insert, update, delete, truncate, references, trigger, maintain
  on public.admin_users from anon, authenticated;

grant select on public.admin_users to authenticated;
