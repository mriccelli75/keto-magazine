-- Collections: editorial roundups of recipes ("Keto pizza crusts, ranked").
--
-- A collection has our own intro and a short note on each recipe, written in our words. The
-- recipes themselves are the scraped metadata rows: we still never store another site's text.
-- Writes go only through server/api/admin/collections/* with the service role.

create table collections (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  dek          text,                                   -- one or two sentences under the title
  intro_md     text not null default '',               -- our intro, Markdown
  ranked       boolean not null default false,         -- true: the order is a ranking, shown numbered
  status       text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  updated_at   timestamptz not null default now()
);

create index collections_published_idx on collections (published_at desc) where status = 'published';

create table collection_items (
  collection_id uuid not null references collections (id) on delete cascade,
  recipe_id     uuid not null references recipes (id) on delete cascade,
  position      int not null,
  note          text,                                  -- why it's here, in our words
  primary key (collection_id, recipe_id)
);

create index collection_items_order_idx on collection_items (collection_id, position);
create index collection_items_recipe_idx on collection_items (recipe_id);

-- Row Level Security: the public reads published collections and their items. A hidden recipe
-- stays hidden here too, because the embedded recipes row is filtered by its own policy.
alter table collections      enable row level security;
alter table collection_items enable row level security;

create policy "public read collections" on collections for select to anon, authenticated
  using (status = 'published');

create policy "public read collection items" on collection_items for select to anon, authenticated
  using (exists (select 1 from collections c where c.id = collection_id and c.status = 'published'));

revoke all on table collections, collection_items from anon, authenticated;
grant select on table collections, collection_items to anon, authenticated;
grant select, insert, update, delete on table collections, collection_items to service_role;

-- Replace a collection's recipes in one transaction, in the given order. Called only by the
-- admin server routes (service role) after validating the input.
--   p_items: [{ "recipe_id": "<uuid>", "note": "<text or null>" }, ...]
create function save_collection_items(p_collection_id uuid, p_items jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.collection_items where collection_id = p_collection_id;
  insert into public.collection_items (collection_id, recipe_id, position, note)
  select p_collection_id, x.recipe_id, x.ord::int, nullif(x.note, '')
  from rows from (jsonb_to_recordset(p_items) as (recipe_id uuid, note text)) with ordinality as x(recipe_id, note, ord);
  update public.collections set updated_at = now() where id = p_collection_id;
end;
$$;

revoke execute on function save_collection_items(uuid, jsonb) from public, anon, authenticated;
grant execute on function save_collection_items(uuid, jsonb) to service_role;
