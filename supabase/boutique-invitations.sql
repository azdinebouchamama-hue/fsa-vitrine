begin;

create function public.boutique_grant_invite(actor_id uuid, target_id uuid, new_role text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(95731234);
  if new_role not in ('direction','stagiaire') or not exists (
    select from public.boutique_members where user_id = actor_id and active and role = 'direction'
  ) then return false;
  end if;
  insert into public.boutique_members (user_id,email,role)
  select id, lower(email), new_role from auth.users
  where id = target_id and invited_at is not null
    and coalesce(encrypted_password, '') = ''
    and raw_app_meta_data->>'provider' = 'email'
  on conflict do nothing;
  return found;
end;
$$;
revoke all on function public.boutique_grant_invite(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.boutique_grant_invite(uuid,uuid,text) to service_role;
commit;
