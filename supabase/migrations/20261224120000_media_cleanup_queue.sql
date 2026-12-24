create table if not exists public.media_cleanup_queue (
  id uuid primary key default gen_random_uuid(),
  path text not null unique check (
    path ~ '^photos/[0-9a-fA-F-]{36}(-thumb)?[.]webp$'
    or path ~ '^signatures/[0-9a-fA-F-]{36}-[0-9a-fA-F-]{36}[.]svg$'
  ),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.media_cleanup_queue enable row level security;

create policy "admins manage media cleanup queue"
  on public.media_cleanup_queue
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.media_cleanup_queue from anon;
grant all on public.media_cleanup_queue to authenticated;

create or replace function public.delete_student_if_no_signature(p_student_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  locked_student uuid;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;

  select s.id into locked_student
  from public.students s
  where s.id = p_student_id
  for update;

  if locked_student is null then
    return 'not_found';
  end if;

  if exists (
    select 1 from public.signatures sig
    where sig.student_id = p_student_id
  ) then
    return 'signature_exists';
  end if;

  delete from public.students where id = p_student_id;
  return 'deleted';
end;
$$;

revoke all on function public.delete_student_if_no_signature(uuid) from public, anon, authenticated;
grant execute on function public.delete_student_if_no_signature(uuid) to authenticated;
