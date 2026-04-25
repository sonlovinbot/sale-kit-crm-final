alter table public.leads
  add column if not exists expected_close_date date;

create index if not exists leads_expected_close_date_idx
  on public.leads (expected_close_date);
