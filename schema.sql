-- Eliakim Dairy Farm System: run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'viewer' check (role in ('owner', 'admin', 'viewer')),
  created_at timestamptz not null default now()
);

create table if not exists public.dairy_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('herd', 'milk', 'breeding', 'health', 'inventory', 'finance')),
  name text not null,
  tag text not null default '',
  date date,
  quantity text not null default '',
  unit text not null default '',
  amount text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.dairy_records enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

drop policy if exists "Signed in users can read farm records" on public.dairy_records;
drop policy if exists "Anyone can view farm records" on public.dairy_records;
create policy "Anyone can view farm records"
on public.dairy_records for select to anon, authenticated
using (true);

grant select on public.dairy_records to anon, authenticated;

drop policy if exists "Farm admins can insert records" on public.dairy_records;
create policy "Farm admins can insert records"
on public.dairy_records for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('owner', 'admin')
  )
);

drop policy if exists "Farm admins can delete records" on public.dairy_records;
create policy "Farm admins can delete records"
on public.dairy_records for delete to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('owner', 'admin')
  )
);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'viewer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

-- After registering with Google for the first time, promote your account:
-- update public.profiles set role = 'owner'
-- where id = (select id from auth.users where email = 'YOUR-EMAIL');
