create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  role public.app_role not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
grant all on public.invitations to service_role;
alter table public.invitations enable row level security;

create table public.notebooks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null default '',
  subtitle text not null default '',
  language text not null default 'en' check (language in ('ar','fr','en')),
  status text not null default 'draft' check (status in ('draft','published')),
  atmosphere text not null default '',
  original_text text not null default '',
  final_text text not null default '',
  theme jsonb not null default '{}'::jsonb,
  cover_image_path text,
  cover_prompt text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index notebooks_status_published_idx on public.notebooks (status, published_at desc);
grant select on public.notebooks to anon;
grant select, insert, update, delete on public.notebooks to authenticated;
grant all on public.notebooks to service_role;
alter table public.notebooks enable row level security;
create policy "Visitors read published notebooks" on public.notebooks for select to anon using (status = 'published');
create policy "Signed-in read published or admin" on public.notebooks for select to authenticated using (status = 'published' or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts notebooks" on public.notebooks for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates notebooks" on public.notebooks for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes notebooks" on public.notebooks for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.notebook_pages (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  position integer not null default 0,
  kind text not null default 'poem' check (kind in ('poem','illustration')),
  body text not null default '',
  image_path text,
  image_prompt text not null default '',
  style jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index notebook_pages_notebook_position_idx on public.notebook_pages (notebook_id, position);
grant select on public.notebook_pages to anon;
grant select, insert, update, delete on public.notebook_pages to authenticated;
grant all on public.notebook_pages to service_role;
alter table public.notebook_pages enable row level security;
create policy "Visitors read pages of published notebooks" on public.notebook_pages for select to anon using (notebook_id in (select id from public.notebooks where status = 'published'));
create policy "Signed-in read published pages or admin" on public.notebook_pages for select to authenticated using (notebook_id in (select id from public.notebooks where status = 'published') or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts pages" on public.notebook_pages for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates pages" on public.notebook_pages for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes pages" on public.notebook_pages for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  body text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create index notes_created_idx on public.notes (created_at desc);
grant select on public.notes to anon;
grant select, insert, update, delete on public.notes to authenticated;
grant all on public.notes to service_role;
alter table public.notes enable row level security;
create policy "Visitors read published notes" on public.notes for select to anon using (is_published);
create policy "Signed-in read published notes or admin" on public.notes for select to authenticated using (is_published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts notes" on public.notes for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates notes" on public.notes for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes notes" on public.notes for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger notebooks_touch before update on public.notebooks for each row execute function public.touch_updated_at();

insert into public.invitations (email, role) values ('mayssaderbeel@gmail.com', 'admin');