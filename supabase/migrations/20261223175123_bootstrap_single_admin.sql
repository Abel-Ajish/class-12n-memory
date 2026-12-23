create or replace function private.bootstrap_class_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if lower(coalesce(new.email,''))='admin@example.com' then
  insert into public.admin_users(user_id) values(new.id) on conflict(user_id) do nothing;
 end if;
 return new;
end;
$$;
revoke all on function private.bootstrap_class_admin() from public, anon, authenticated;
drop trigger if exists class_memory_admin_bootstrap on auth.users;
create trigger class_memory_admin_bootstrap after insert on auth.users for each row execute function private.bootstrap_class_admin();
insert into public.admin_users(user_id) select id from auth.users where lower(email)='admin@example.com' on conflict(user_id) do nothing;
