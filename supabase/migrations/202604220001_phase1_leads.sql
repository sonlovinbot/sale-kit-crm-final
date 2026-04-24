create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text not null default '',
  phone text not null,
  status text not null check (status in ('Mới', 'Đang liên hệ', 'Đã báo giá', 'Đã chốt', 'Thất bại')),
  notes text not null default '',
  owner_name text not null,
  last_contact_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_owner_name_idx on public.leads (owner_name);

alter table public.leads enable row level security;

-- Temporary phase 1 policy: anon CRUD is allowed until authenticated RLS replaces it in phase 2.
drop policy if exists phase1_anon_manage_leads on public.leads;
create policy phase1_anon_manage_leads
on public.leads
for all
to anon
using (true)
with check (true);

drop trigger if exists set_leads_updated_at on public.leads;
create trigger set_leads_updated_at
before update on public.leads
for each row
execute function public.set_updated_at();
