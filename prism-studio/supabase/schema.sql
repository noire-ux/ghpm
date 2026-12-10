-- =====================================================================
-- PRISM STUDIO — Skema Database Supabase
-- Jalankan seluruh isi file ini di: Supabase Dashboard → SQL Editor → New query → Run
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. PROFILES  (satu baris per user, terhubung ke auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  full_name   text,
  username    text unique,
  role        text not null default 'user'   check (role in ('user', 'admin')),
  status      text not null default 'active' check (status in ('active', 'suspended')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_created_idx on public.profiles (created_at desc);

-- ---------------------------------------------------------------------
-- 2. GITHUB CONNECTIONS  (token GitHub terenkripsi per user)
--    Tidak ada policy → hanya bisa diakses lewat service role (server).
-- ---------------------------------------------------------------------
create table if not exists public.github_connections (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  github_login     text not null,
  github_avatar    text,
  scopes           text,
  token_encrypted  text not null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. ACTIVITY LOGS
-- ---------------------------------------------------------------------
create table if not exists public.activity_logs (
  id          bigint generated always as identity primary key,
  user_id     uuid references auth.users(id) on delete set null,
  action      text not null,
  target      text,
  meta        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

create index if not exists activity_user_idx on public.activity_logs (user_id, created_at desc);
create index if not exists activity_created_idx on public.activity_logs (created_at desc);

-- ---------------------------------------------------------------------
-- 4. ANNOUNCEMENTS  (pengumuman dari admin)
-- ---------------------------------------------------------------------
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  body        text not null default '',
  level       text not null default 'info' check (level in ('info', 'success', 'warning')),
  active      boolean not null default true,
  created_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 5. TRIGGERS
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Otomatis buat profile saat user mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := nullif(lower(trim(coalesce(new.raw_user_meta_data->>'username', ''))), '');
begin
  begin
    insert into public.profiles (id, email, full_name, username)
    values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), v_username)
    on conflict (id) do nothing;
  exception when unique_violation then
    -- username sudah dipakai → simpan tanpa username
    insert into public.profiles (id, email, full_name, username)
    values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), null)
    on conflict (id) do nothing;
  end;

  insert into public.activity_logs (user_id, action, target)
  values (new.id, 'register', new.email);

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles           enable row level security;
alter table public.github_connections enable row level security;
alter table public.activity_logs      enable row level security;
alter table public.announcements      enable row level security;

-- profiles: user hanya boleh baca & ubah barisnya sendiri
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Batasi kolom yang boleh diubah user (role & status TIDAK boleh)
revoke update on public.profiles from authenticated;
grant  update (full_name, username) on public.profiles to authenticated;

-- activity_logs: user hanya melihat log miliknya
drop policy if exists "activity_select_own" on public.activity_logs;
create policy "activity_select_own" on public.activity_logs
  for select to authenticated using (auth.uid() = user_id);

-- announcements: semua user login boleh membaca yang aktif
drop policy if exists "announcements_select_active" on public.announcements;
create policy "announcements_select_active" on public.announcements
  for select to authenticated using (active = true);

-- github_connections: sengaja tanpa policy (hanya service role / server)

-- =====================================================================
-- SELESAI. Langkah berikutnya: jadikan akun pertama sebagai ADMIN
-- (lihat supabase/make-admin.sql)
-- =====================================================================
