-- TayaWidget v0.3.0 baseline schema.
-- Run in a NEW Supabase project after reviewing the policies.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  cover_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username));


-- Create a profile automatically after email OTP or Google signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_name text;
  safe_name text;
begin
  base_name := coalesce(
    nullif(new.raw_user_meta_data->>'user_name',''),
    nullif(new.raw_user_meta_data->>'name',''),
    split_part(coalesce(new.email,'user'), '@', 1)
  );
  safe_name := lower(regexp_replace(base_name, '[^a-zA-Z0-9_]', '', 'g'));
  if safe_name = '' then safe_name := 'user'; end if;
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    left(safe_name, 18) || '_' || substr(replace(new.id::text,'-',''),1,6),
    coalesce(nullif(new.raw_user_meta_data->>'name',''), split_part(coalesce(new.email,'Pengguna'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text,
  created_at timestamptz not null default now()
);
create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_created_idx
  on public.messages(conversation_id, created_at desc);

create table if not exists public.chat_streaks (
  conversation_id uuid primary key references public.conversations(id) on delete cascade,
  current_days integer not null default 0 check (current_days >= 0),
  best_days integer not null default 0 check (best_days >= 0),
  last_activity_date date,
  updated_at timestamptz not null default now()
);
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  caption text not null default '' check (char_length(caption) <= 5000),
  media_url text,
  created_at timestamptz not null default now()
);
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

-- Security-definer helper avoids recursive RLS queries on conversation_members.
create or replace function public.is_conversation_member(target_conversation uuid, target_user uuid default auth.uid())
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = target_conversation and user_id = target_user
  );
$$;
revoke all on function public.is_conversation_member(uuid, uuid) from public;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.chat_streaks enable row level security;
alter table public.posts enable row level security;
alter table public.stories enable row level security;

drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable" on public.profiles for select to authenticated using (true);
drop policy if exists "users create own profile" on public.profiles;
create policy "users create own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "members can view conversations" on public.conversations;
create policy "members can view conversations" on public.conversations for select to authenticated using (public.is_conversation_member(id));
drop policy if exists "members can view membership" on public.conversation_members;
create policy "members can view membership" on public.conversation_members for select to authenticated using (public.is_conversation_member(conversation_id));
drop policy if exists "members can view messages" on public.messages;
create policy "members can view messages" on public.messages for select to authenticated using (public.is_conversation_member(conversation_id));
drop policy if exists "members can send messages" on public.messages;
create policy "members can send messages" on public.messages for insert to authenticated
with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));
drop policy if exists "members can view streaks" on public.chat_streaks;
create policy "members can view streaks" on public.chat_streaks for select to authenticated using (public.is_conversation_member(conversation_id));

drop policy if exists "posts are readable" on public.posts;
create policy "posts are readable" on public.posts for select to authenticated using (true);
drop policy if exists "users create own posts" on public.posts;
create policy "users create own posts" on public.posts for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "users edit own posts" on public.posts;
create policy "users edit own posts" on public.posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists "users delete own posts" on public.posts;
create policy "users delete own posts" on public.posts for delete to authenticated using (author_id = auth.uid());
drop policy if exists "stories are readable until expiry" on public.stories;
create policy "stories are readable until expiry" on public.stories for select to authenticated using (expires_at > now());
drop policy if exists "users create own stories" on public.stories;
create policy "users create own stories" on public.stories for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "users delete own stories" on public.stories;
create policy "users delete own stories" on public.stories for delete to authenticated using (author_id = auth.uid());

-- Intentionally no client-side policies to create memberships or modify streaks.
-- Implement those operations in validated server-side Edge Functions/RPC before launch.


-- Enable realtime delivery for chat messages (safe to run repeatedly).
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then
  null;
when undefined_object then
  raise notice 'supabase_realtime publication not found; enable it in Dashboard > Database > Publications.';
end $$;
