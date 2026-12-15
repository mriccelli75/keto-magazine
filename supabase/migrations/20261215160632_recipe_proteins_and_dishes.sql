-- Protein and dish tags for the recipe filters (/recipes?protein=chicken&dish=pizza).
--
-- Both are generated from the title, so every existing recipe is tagged by this migration and
-- every new one is tagged when the scraper inserts it. Stored values don't follow later edits
-- to the functions: to change the rules, replace the functions in a new migration and drop and
-- re-add the two columns, which re-tags every recipe. A recipe can have several of each
-- ("Bacon burger casserole" is beef and pork, casseroles and burgers), or none.
--
-- Title only: we never store another site's ingredient list.

create type protein as enum ('chicken', 'beef', 'pork', 'seafood', 'eggs', 'vegetarian');
create type dish as enum ('pizza', 'pasta', 'tacos', 'casseroles', 'soups', 'salads', 'bowls', 'rice', 'burgers', 'bread');

create function public.title_proteins(title text)
returns public.protein[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  -- "Egg roll in a bowl" is pork, not eggs.
  with t(s) as (select regexp_replace(lower(title), 'egg ?rolls?', 'eggroll', 'g'))
  select coalesce(array_agg(tag order by ord), '{}')
  from t, (values
    (1, 'chicken'::public.protein,    '\y(chicken|rotisserie)\y'),
    (2, 'beef'::public.protein,       '\y(beef|steaks?|brisket|burgers?|cheeseburgers?|barbacoa|carne asada|picadillo|short ribs|meatloaf|cheesesteaks?|philly|bulgogi|mongolian|mississippi roast|pot roast)\y'),
    (3, 'pork'::public.protein,       '\y(pork|bacon|ham|sausages?|chorizo|carnitas|al pastor|prosciutto|pancetta|eggroll)\y'),
    (4, 'seafood'::public.protein,    '\y(fish|salmon|tuna|shrimp|prawns?|cod|tilapia|halibut|mahi|crab|lobster|scallops?|clams?|mussels|seafood|trout|sardines?|calamari|ceviche)\y'),
    (5, 'eggs'::public.protein,       '\y(eggs?|omelett?es?|frittatas?|quiches?|shakshuka|deviled|scrambled)\y'),
    (6, 'vegetarian'::public.protein, '\y(vegetarian|vegan|tofu|tempeh|meatless|plant[- ]based|veggie)\y')
  ) as rules(ord, tag, re)
  where t.s ~ rules.re
$$;

create function public.title_dishes(title text)
returns public.dish[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  -- Egg rolls and egg muffins aren't bread; taco seasoning isn't tacos.
  with t(s) as (
    select regexp_replace(regexp_replace(regexp_replace(lower(title),
      'egg ?rolls?', 'eggroll', 'g'), 'egg ?muffins?', 'eggmuffin', 'g'), 'taco seasoning', 'tacoseasoning', 'g')
  )
  select coalesce(array_agg(tag order by ord), '{}')
  from t, (values
    (1,  'pizza'::public.dish,      '\y(pizzas?|fathead|calzones?|stromboli)\y'),
    (2,  'pasta'::public.dish,      '\y(pasta|alfredo|lasagnas?|lasagne|carbonara|spaghetti|fettuccine|ravioli|gnocchi|ziti|manicotti|mac (and|n|&) cheese|noodles?|lo mein|chow mein|zoodles?|pad thai|ramen)\y'),
    (3,  'tacos'::public.dish,      '\y(tacos?|burritos?|taquitos?|quesadillas?|tostadas?|fajitas?|chimichangas?|nachos)\y'),
    (4,  'casseroles'::public.dish, '\y(casseroles?|enchiladas?|gratin|pot pie|shepherd''?s pie|lasagnas?)\y'),
    (5,  'soups'::public.dish,      '\y(soups?|stews?|chili|chowder|bisque|pozole|pho|gumbo|ramen)\y'),
    (6,  'salads'::public.dish,     '\y(salads?|slaw|coleslaw)\y'),
    (7,  'bowls'::public.dish,      '\y(bowls?|poke)\y'),
    (8,  'rice'::public.dish,       '\y(rice|risotto|biryani|paella)\y'),
    (9,  'burgers'::public.dish,    '\y(burgers?|cheeseburgers?|sliders?|sandwich(es)?|subs?|hoagies?|cheesesteaks?|sloppy joes?|lettuce wraps?)\y'),
    (10, 'bread'::public.dish,      '\y(breads?|rolls?|buns?|bagels?|biscuits?|muffins?|tortillas?|crackers?|crispbread|focaccia|naan|scones?|loaf|chaffles?)\y')
  ) as rules(ord, tag, re)
  where t.s ~ rules.re
$$;

alter table recipes
  add column proteins protein[] not null generated always as (public.title_proteins(title)) stored,
  add column dishes   dish[]    not null generated always as (public.title_dishes(title)) stored;

create index recipes_proteins_idx on recipes using gin (proteins);
create index recipes_dishes_idx   on recipes using gin (dishes);

-- The columns are covered by the existing table grants (anon and authenticated read recipes
-- through RLS). The functions only read their argument; anyone may call them.
