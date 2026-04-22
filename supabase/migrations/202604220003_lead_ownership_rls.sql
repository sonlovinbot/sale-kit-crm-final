alter table public.leads
  add column if not exists owner_id uuid references public.profiles(id),
  add column if not exists created_by uuid references public.profiles(id);

do $$
declare
  duplicate_owner_names text;
  unmatched_owner_names text;
begin
  select string_agg(full_name, ', ' order by full_name)
  into duplicate_owner_names
  from (
    select p.full_name
    from public.profiles p
    join public.leads l on l.owner_name = p.full_name
    where l.owner_id is null
    group by p.full_name
    having count(distinct p.id) > 1
  ) duplicate_profiles;

  if duplicate_owner_names is not null then
    raise exception
      'Cannot backfill leads.owner_id; multiple profiles match owner_name: %',
      duplicate_owner_names;
  end if;

  select string_agg(distinct l.owner_name, ', ' order by l.owner_name)
  into unmatched_owner_names
  from public.leads l
  left join public.profiles p on p.full_name = l.owner_name
  where l.owner_id is null
    and p.id is null;

  if unmatched_owner_names is not null then
    raise exception
      'Cannot backfill leads.owner_id; no matching profiles.full_name for owner_name: %',
      unmatched_owner_names;
  end if;

  update public.leads l
  set owner_id = p.id
  from public.profiles p
  where l.owner_id is null
    and l.owner_name = p.full_name;

  update public.leads
  set created_by = owner_id
  where created_by is null;

  if exists (
    select 1
    from public.leads
    where owner_id is null
       or created_by is null
  ) then
    raise exception
      'Cannot enforce lead ownership; owner_id or created_by backfill left null values';
  end if;
end $$;

alter table public.leads
  alter column owner_id set not null,
  alter column created_by set default auth.uid(),
  alter column created_by set not null;

create index if not exists leads_owner_id_idx on public.leads (owner_id);
create index if not exists leads_created_by_idx on public.leads (created_by);

create or replace function public.sync_lead_ownership_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_full_name text;
begin
  select full_name
  into profile_full_name
  from public.profiles
  where id = new.owner_id;

  if profile_full_name is null then
    raise exception
      'Cannot save lead; owner_id % does not map to a profile',
      new.owner_id;
  end if;

  new.owner_name = profile_full_name;

  if tg_op = 'INSERT' then
    new.created_by = auth.uid();
  elsif tg_op = 'UPDATE' then
    new.created_by = old.created_by;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_lead_ownership_fields on public.leads;
create trigger sync_lead_ownership_fields
before insert or update on public.leads
for each row
execute function public.sync_lead_ownership_fields();

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

drop policy if exists profiles_self_select on public.profiles;
drop policy if exists profiles_select_self_or_leader on public.profiles;
create policy profiles_select_self_or_leader
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.current_profile_role() = 'leader'
);

drop policy if exists phase1_anon_manage_leads on public.leads;
drop policy if exists leads_leader_all on public.leads;
drop policy if exists leads_sales_select_own on public.leads;
drop policy if exists leads_sales_insert_own on public.leads;
drop policy if exists leads_sales_update_own on public.leads;
drop policy if exists leads_sales_delete_own on public.leads;

create policy leads_leader_all
on public.leads
for all
to authenticated
using (public.current_profile_role() = 'leader')
with check (public.current_profile_role() = 'leader');

create policy leads_sales_select_own
on public.leads
for select
to authenticated
using (owner_id = auth.uid());

create policy leads_sales_insert_own
on public.leads
for insert
to authenticated
with check (
  owner_id = auth.uid()
  and created_by = auth.uid()
);

create policy leads_sales_update_own
on public.leads
for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

create policy leads_sales_delete_own
on public.leads
for delete
to authenticated
using (owner_id = auth.uid());
