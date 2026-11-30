-- I Olimpiadas Familiares · Malinalco 2026 (Arias / Salazar)
-- Supabase Postgres Schema for Production Deployment on Vercel

-- Atomic state table used by the Next.js API server (service_role only)
create table if not exists public.olympics_state (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.olympics_state enable row level security;

-- Lock down direct public client access because payload contains hashed admin credentials;
-- all reads/writes go through the authenticated Next.js API routes using SUPABASE_SERVICE_ROLE_KEY.
revoke all on table public.olympics_state from anon, authenticated;

-- Optional normalized reporting views / tables for direct SQL analytics if desired
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor_name text not null,
  action text not null,
  details jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_log enable row level security;
revoke all on table public.audit_log from anon, authenticated;

create index if not exists idx_audit_log_created_at on public.audit_log (created_at desc);
