create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 1 and 80),
  sort_order integer not null unique check (sort_order between 1 and 39),
  created_at timestamptz not null default now()
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  cover_path text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.albums(id) on delete set null,
  title text not null default '' check (char_length(title) <= 120),
  image_path text not null,
  thumbnail_path text not null,
  alt_text text not null default '' check (char_length(alt_text) <= 250),
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete cascade,
  svg_path text not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(student_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  author_name text not null default 'A classmate' check (char_length(author_name) between 1 and 80),
  body text not null check (char_length(body) between 1 and 1200),
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.students enable row level security;
alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.signatures enable row level security;
alter table public.messages enable row level security;

create policy "admins manage admin list" on public.admin_users
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read published students with signature" on public.students
  for select to anon, authenticated using (
    exists (select 1 from public.signatures s where s.student_id = students.id and s.published)
  );
create policy "admins manage students" on public.students
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read published albums" on public.albums
  for select to anon, authenticated using (published);
create policy "admins manage albums" on public.albums
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read published photos" on public.photos
  for select to anon, authenticated using (
    published and (album_id is null or exists(select 1 from public.albums a where a.id = photos.album_id and a.published))
  );
create policy "admins manage photos" on public.photos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read published signatures" on public.signatures
  for select to anon, authenticated using (published);
create policy "admins manage signatures" on public.signatures
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read published messages" on public.messages
  for select to anon, authenticated using (published);
create policy "admins manage messages" on public.messages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.students, public.albums, public.photos, public.signatures, public.messages to anon, authenticated;
grant all on public.admin_users, public.students, public.albums, public.photos, public.signatures, public.messages to authenticated;

create index if not exists photos_public_album_sort on public.photos(album_id, sort_order) where published;
create index if not exists messages_public_sort on public.messages(sort_order) where published;
create index if not exists signatures_public_student on public.signatures(student_id) where published;
