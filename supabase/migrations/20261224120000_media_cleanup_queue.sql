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
