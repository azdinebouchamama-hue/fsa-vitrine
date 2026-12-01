begin;
alter table public.boutique_members add column active boolean not null default true;
create or replace function boutique_private.current_role() returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.boutique_members where user_id = (select auth.uid()) and active;
$$;

create function public.boutique_change_member(actor_id uuid, target_id uuid, new_role text)
returns boolean language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(95731234);
  if actor_id = target_id or not exists (
    select from public.boutique_members where user_id = actor_id and active and role = 'direction'
  ) then return false;
  end if;
  update public.boutique_members set active = new_role is not null, role = coalesce(new_role, role)
  where user_id = target_id;
  return found;
end;
$$;
revoke all on function public.boutique_change_member(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.boutique_change_member(uuid,uuid,text) to service_role;
commit;
