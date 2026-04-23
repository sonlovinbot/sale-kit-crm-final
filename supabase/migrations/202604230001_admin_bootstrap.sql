create or replace function public.promote_user_to_leader(target_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text := lower(trim(target_email));
begin
  if normalized_email is null or normalized_email = '' then
    raise exception 'Admin email is required';
  end if;

  update public.profiles
  set role = 'leader',
      updated_at = now()
  where lower(email) = normalized_email;

  if not found then
    raise exception 'No profile found for email %. Create the Supabase Auth user first, then rerun this function.', target_email;
  end if;
end;
$$;

revoke all on function public.promote_user_to_leader(text) from public;
revoke all on function public.promote_user_to_leader(text) from anon;
revoke all on function public.promote_user_to_leader(text) from authenticated;

comment on function public.promote_user_to_leader(text)
is 'Bootstrap helper for project owners. Create the Auth user first, then run select public.promote_user_to_leader(''admin@example.com'') from SQL editor or service-role context.';
