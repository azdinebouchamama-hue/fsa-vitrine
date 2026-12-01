begin;

create schema boutique_private;
revoke all on schema boutique_private from public;
grant usage on schema boutique_private to anon, authenticated;

create table public.boutique_members (
  user_id uuid primary key references auth.users on delete cascade,
  email text not null unique,
  role text not null check (role in ('direction', 'stagiaire'))
);
alter table public.boutique_members enable row level security;
revoke all on public.boutique_members from anon, authenticated;
grant select on public.boutique_members to authenticated;
grant all on public.boutique_members to service_role;

create function boutique_private.current_role() returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.boutique_members where user_id = (select auth.uid());
$$;
revoke all on function boutique_private.current_role() from public;
grant execute on function boutique_private.current_role() to authenticated;

create policy boutique_members_read on public.boutique_members for select to authenticated
using (user_id = (select auth.uid()) or (select boutique_private.current_role()) = 'direction');

create table public.boutique_products (
  id uuid primary key default gen_random_uuid(),
  legacy_key text unique,
  name text not null check (length(btrim(name)) between 1 and 120),
  name_en text,
  description text not null default '' check (length(description) <= 4000),
  category text not null check (length(btrim(category)) between 1 and 60 and category <> 'all'),
  price numeric(10,2) check (price >= 0),
  promo_price numeric(10,2) check (price is not null and promo_price >= 0 and promo_price < price),
  show_price boolean not null default false,
  status text not null default 'soon' check (status in ('available','order','soon','sold_out')),
  published boolean not null default false,
  archived boolean not null default false check (not archived or not published),
  display_order integer not null default 0,
  custom_name boolean not null default false,
  custom_number boolean not null default false,
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array'),
  variants jsonb not null default '[]' check (jsonb_typeof(variants) = 'array'),
  updated_at timestamptz not null default now()
);
alter table public.boutique_products enable row level security;
revoke all on public.boutique_products from anon, authenticated;
grant select, insert, update on public.boutique_products to authenticated;
grant all on public.boutique_products to service_role;
create policy boutique_products_read on public.boutique_products for select to authenticated
using ((select boutique_private.current_role()) is not null);
create policy boutique_products_insert on public.boutique_products for insert to authenticated
with check ((select boutique_private.current_role()) is not null);
create policy boutique_products_update on public.boutique_products for update to authenticated
using ((select boutique_private.current_role()) is not null)
with check ((select boutique_private.current_role()) is not null);
create index boutique_public_order on public.boutique_products(display_order, id)
where published and not archived;

create function boutique_private.stamp_product() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger boutique_stamp before insert or update on public.boutique_products
for each row execute function boutique_private.stamp_product();

create function boutique_private.public_catalog() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(
    (to_jsonb(p) - 'price' - 'promo_price' - 'updated_at' - 'archived' - 'published' - 'show_price')
    || jsonb_build_object('price', case when show_price then price end,
                          'promo_price', case when show_price then promo_price end)
    order by display_order, id
  ), '[]'::jsonb)
  from public.boutique_products p where published and not archived;
$$;
revoke all on function boutique_private.public_catalog() from public;
grant execute on function boutique_private.public_catalog() to anon, authenticated;
create function public.boutique_catalog() returns jsonb
language sql stable set search_path = '' as $$ select boutique_private.public_catalog(); $$;
revoke all on function public.boutique_catalog() from public;
grant execute on function public.boutique_catalog() to anon, authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('boutique-photos','boutique-photos',true,5242880,
        array['image/jpeg','image/png','image/webp']);
create policy boutique_photo_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'boutique-photos'
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.]webp$'
  and (select boutique_private.current_role()) is not null
);

commit;
