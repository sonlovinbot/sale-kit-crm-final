create table if not exists public.ai_script_generations (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  stage text not null check (stage in ('Tiếp cận', 'Chăm sóc', 'Xử lý từ chối', 'Tư vấn', 'Chốt')),
  prompt_version text not null default 'v1',
  input_snapshot jsonb not null,
  output_script jsonb not null,
  model text not null,
  provider text not null default 'openrouter',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists ai_script_generations_lead_created_at_idx
  on public.ai_script_generations (lead_id, created_at desc);

create index if not exists ai_script_generations_created_by_created_at_idx
  on public.ai_script_generations (created_by, created_at desc);

alter table public.ai_script_generations enable row level security;

drop policy if exists ai_script_generations_select_visible_leads on public.ai_script_generations;
create policy ai_script_generations_select_visible_leads
on public.ai_script_generations
for select
to authenticated
using (
  exists (
    select 1
    from public.leads
    where leads.id = ai_script_generations.lead_id
  )
);

drop policy if exists ai_script_generations_insert_visible_leads on public.ai_script_generations;
create policy ai_script_generations_insert_visible_leads
on public.ai_script_generations
for insert
to authenticated
with check (
  created_by = auth.uid()
  and exists (
    select 1
    from public.leads
    where leads.id = ai_script_generations.lead_id
  )
);
