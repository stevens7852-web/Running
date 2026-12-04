-- Run this in Supabase SQL Editor before deploying.
create table if not exists public.app_documents (
  user_id uuid not null references auth.users(id) on delete cascade,
  collection text not null,
  doc_id text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, doc_id)
);

create table if not exists public.user_integrations (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  access_token text not null,
  refresh_token text not null,
  expires_at bigint not null,
  athlete_id text,
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

alter table public.app_documents enable row level security;
alter table public.user_integrations enable row level security;

drop policy if exists "Users can manage their own app documents" on public.app_documents;
create policy "Users can manage their own app documents" on public.app_documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Intentionally create no client-facing RLS policy for user_integrations.
-- OAuth tokens are accessed only by server routes using SUPABASE_SERVICE_ROLE_KEY.

create index if not exists app_documents_collection_idx on public.app_documents(user_id, collection);
