<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'

// Design review page for development only.
if (!import.meta.dev) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found' })
}

useHead({ title: 'Components', meta: [{ name: 'robots', content: 'noindex' }] })

const { data: recipes, error } = await useRecipeList({ limit: 8 })

const palette = [
  { name: 'Salt', token: 'salt', hex: '#FBFBF8', use: 'Page background', swatch: 'bg-salt', dark: false },
  { name: 'Cast Iron', token: 'iron', hex: '#1E2321', use: 'Text and nav. 15.4:1 on Salt', swatch: 'bg-iron', dark: true },
  { name: 'Avocado', token: 'avocado', hex: '#3E5B2E', use: 'Brand, links, section bands. 7.4:1 on Salt', swatch: 'bg-avocado', dark: true },
  { name: 'Yolk', token: 'yolk', hex: '#F2B33D', use: 'Net-carb badge only. Cast Iron on Yolk is 8.6:1', swatch: 'bg-yolk', dark: false },
  { name: 'Chili', token: 'chili', hex: '#C23B2A', use: 'Takeout, Made Keto. 5.1:1 on Salt', swatch: 'bg-chili', dark: true },
  { name: 'Stone', token: 'stone', hex: '#D9DCD6', use: 'Dividers, inactive filters. Not for text', swatch: 'bg-stone', dark: false },
]

const scale = [
  { name: 'cover', cls: 'font-display text-cover font-extrabold', sample: 'Orange chicken, minus the sugar' },
  { name: 'h1', cls: 'font-display text-h1 font-extrabold', sample: 'Takeout, made keto' },
  { name: 'h2', cls: 'font-display text-h2 font-bold', sample: 'Dinner tonight' },
  { name: 'h3', cls: 'font-display text-h3 font-bold', sample: 'Watch before you cook' },
  { name: 'card', cls: 'font-display text-card font-bold', sample: 'Keto egg roll in a bowl' },
  { name: 'body', cls: 'prose-reading', sample: 'Fried rice is mostly about the wok and the leftovers. Cauliflower rice behaves differently: it holds more water, so it needs a hotter pan and less time than you think.' },
  { name: 'ui', cls: 'text-ui font-semibold', sample: 'Get the recipe' },
  { name: 'meta', cls: 'text-meta text-iron/70', sample: 'Diet Doctor  30 min  4.8 (65)' },
]

// Edge cases built from the first real recipe.
const edgeCases = computed<{ label: string, recipe: RecipeCardData }[]>(() => {
  const base = recipes.value?.[0]
  if (!base) return []
  return [
    { label: 'No photo', recipe: { ...base, id: 'e1', image_url: null } },
    { label: 'No rating yet', recipe: { ...base, id: 'e2', rating: null, review_count: 0 } },
    { label: 'Long title, no time', recipe: { ...base, id: 'e3', total_time_min: null, title: 'Slow cooker beef barbacoa burrito bowls with cilantro lime cauliflower rice and quick pickled onions' } },
    { label: 'Net carbs unknown', recipe: { ...base, id: 'e4', net_carbs_g: null } },
  ]
})
</script>

<template>
  <div class="space-y-24">
    <div>
      <h1 class="text-h1 font-extrabold">Components</h1>
      <p class="mt-3 max-w-prose text-iron/70">
        Design tokens and components from PLAN.md §7.3. Development only. Check at 360px and on desktop.
      </p>
    </div>

    <section aria-labelledby="palette">
      <h2 id="palette" class="text-h2 font-bold">Colour</h2>
      <ul class="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        <li v-for="c in palette" :key="c.token">
          <div class="h-24 border border-stone" :class="c.swatch" />
          <p class="mt-3 font-bold">{{ c.name }}</p>
          <p class="text-meta text-iron/70">{{ c.hex }}, <code>{{ c.token }}</code></p>
          <p class="mt-1 text-meta">{{ c.use }}</p>
        </li>
      </ul>
    </section>

    <section aria-labelledby="type">
      <h2 id="type" class="text-h2 font-bold">Type</h2>
      <p class="mt-3 text-iron/70">Merriweather for headings. Bricolage Grotesque for reading, interface and the net-carb numerals.</p>
      <dl class="mt-8 divide-y divide-stone">
        <div v-for="t in scale" :key="t.name" class="grid gap-2 py-6 md:grid-cols-[8rem_1fr]">
          <dt class="text-meta text-iron/70"><code>text-{{ t.name === 'body' ? 'body' : t.name }}</code></dt>
          <dd :class="t.cls">{{ t.sample }}</dd>
        </div>
      </dl>
    </section>

    <section aria-labelledby="badge">
      <h2 id="badge" class="text-h2 font-bold">Net-carb badge</h2>
      <p class="mt-3 max-w-prose text-iron/70">The signature element. Small for lists, medium on cards, large for the featured story.</p>
      <div class="mt-8 flex flex-wrap items-end gap-8">
        <NetCarbBadge :grams="1" size="sm" />
        <NetCarbBadge :grams="2.75" size="sm" />
        <NetCarbBadge :grams="4" />
        <NetCarbBadge :grams="1.7" />
        <NetCarbBadge :grams="15" />
        <NetCarbBadge :grams="7" size="lg" />
      </div>
    </section>

    <section aria-labelledby="cards">
      <h2 id="cards" class="text-h2 font-bold">Recipe cards</h2>
      <p v-if="error" class="mt-6 border-l-4 border-chili pl-4">
        Couldn't load recipes: {{ error.message }}. Check that local Supabase is running (<code>supabase start</code>) and seeded (<code>supabase db reset</code>).
      </p>
      <ul v-else class="mt-8 grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <li v-for="(r, i) in recipes" :key="r.id">
          <RecipeCard :recipe="r" :eager="i < 4" />
        </li>
      </ul>
    </section>

    <section v-if="edgeCases.length" aria-labelledby="edges">
      <h2 id="edges" class="text-h2 font-bold">Edge cases</h2>
      <ul class="mt-8 grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <li v-for="e in edgeCases" :key="e.recipe.id">
          <p class="mb-3 text-meta text-iron/70">{{ e.label }}</p>
          <RecipeCard :recipe="e.recipe" />
        </li>
      </ul>
    </section>
  </div>
</template>
