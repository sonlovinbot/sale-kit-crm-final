alter table public.leads
  add column if not exists email text not null default '',
  add column if not exists problem text not null default '',
  add column if not exists current_state text not null default '',
  add column if not exists source text not null default '';

alter table public.leads
  drop constraint if exists leads_status_check;

update public.leads
set status = case status
  when 'Đang liên hệ' then 'Đang tiếp cận'
  when 'Đã chốt' then 'Chốt'
  when 'Thất bại' then 'Mất'
  else status
end;

alter table public.leads
  add constraint leads_status_check
  check (status in ('Mới', 'Đang tiếp cận', 'Đã báo giá', 'Chốt', 'Mất'));

create index if not exists leads_status_idx on public.leads (status);
create index if not exists leads_name_idx on public.leads (name);
create index if not exists leads_last_contact_at_idx on public.leads (last_contact_at desc);
