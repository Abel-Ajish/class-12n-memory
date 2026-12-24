-- Remove the bootstrap placeholder membership seeded by the earlier
-- bootstrap migration. Preserve every non-placeholder administrator row.
delete from public.admin_users a
using auth.users u
where u.id = a.user_id
  and lower(u.email) = 'admin@example.com';
