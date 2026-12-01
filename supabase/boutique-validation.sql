begin;
alter table public.boutique_products drop constraint boutique_products_check;
alter table public.boutique_products add constraint boutique_promotion_valid
check (promo_price is null or (price is not null and promo_price >= 0 and promo_price < price));

create function boutique_private.valid_catalog_details(photos jsonb, variants jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_array_length(photos) <= 24 and jsonb_array_length(variants) <= 500
  and not exists (
    select from jsonb_array_elements(photos) p
    where jsonb_typeof(p) <> 'object'
       or coalesce(p->>'path','') !~ '^(legacy/[a-zA-Z0-9_-]+[.]png|[0-9a-f-]{36}/[0-9a-f-]{36}[.]webp)$'
       or coalesce(jsonb_typeof(p->'main'),'') <> 'boolean'
       or coalesce(p->>'side','') not in ('other','front','back')
       or coalesce(jsonb_typeof(p->'color'),'') <> 'string'
       or length(p->>'color') > 60
  )
  and (select count(*) from jsonb_array_elements(photos) p where p->'main' = 'true'::jsonb) <= 1
  and not exists (
    select from jsonb_array_elements(variants) v
    where jsonb_typeof(v) <> 'object'
       or coalesce(jsonb_typeof(v->'color'),'') <> 'string'
       or coalesce(jsonb_typeof(v->'size'),'') <> 'string'
       or coalesce(v->>'audience','invalid') not in ('','child','adult')
       or length(v->>'color') > 60 or length(v->>'size') > 30
       or (v->'quantity' is distinct from 'null'::jsonb and (
         coalesce(jsonb_typeof(v->'quantity'),'') <> 'number'
         or coalesce(v->>'quantity','') !~ '^(0|[1-9][0-9]{0,9})$'
       ))
  );
$$;
revoke all on function boutique_private.valid_catalog_details(jsonb,jsonb) from public;
grant execute on function boutique_private.valid_catalog_details(jsonb,jsonb) to authenticated, service_role;
alter table public.boutique_products add constraint boutique_details_valid
check (boutique_private.valid_catalog_details(photos, variants));
commit;
