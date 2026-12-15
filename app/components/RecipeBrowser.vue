<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'
import type { RecipeFilters } from '~/utils/taxonomy'
import { CARB_LIMITS, CUISINES, DISHES, MEALS, PROTEINS, SORTS, TIME_LIMITS } from '~/utils/taxonomy'

const props = defineProps<{
  filters: RecipeFilters
  recipes: RecipeCardData[]
  total: number
  /** Show the meal group (links to /recipes/[meal]). Off on cuisine pages. */
  mealFilter?: boolean
  /** Show the cuisine group. Off on cuisine pages. */
  cuisineFilter?: boolean
}>()

const route = useRoute()

const KEYS = ['cuisine', 'dish', 'protein', 'carbs', 'time', 'sort'] as const
type Patch = Partial<Record<(typeof KEYS)[number], string | null>>

/** Same page with one filter changed. Changing a filter goes back to page 1. */
function link(patch: Patch, path = route.path) {
  const query: Record<string, string> = {}
  for (const key of KEYS) {
    const current = route.query[key]
    const value = key in patch ? patch[key] : (typeof current === 'string' ? current : null)
    if (value && !(key === 'sort' && value === 'top')) query[key] = value
  }
  return { path, query }
}

function mealPath(slug: string | null) {
  return slug ? `/recipes/${slug}` : '/recipes'
}

type Group = { label: string, options: { label: string, to: ReturnType<typeof link>, active: boolean }[] }

/** One "Any" option plus one per value, for a query-string filter. */
function choice<V extends string>(label: string, key: Exclude<(typeof KEYS)[number], 'sort'>, current: V | null, values: readonly { value: V, label: string }[], anyLabel = 'Any'): Group {
  return {
    label,
    options: [
      { label: anyLabel, to: link({ [key]: null }), active: current === null },
      ...values.map(v => ({ label: v.label, to: link({ [key]: v.value }), active: current === v.value })),
    ],
  }
}

/** Always in view: what most readers choose by. */
const primary = computed<Group[]>(() => {
  const f = props.filters
  const list: Group[] = []
  if (props.mealFilter) {
    list.push({
      label: 'Meal',
      options: [
        { label: 'All', to: link({}, mealPath(null)), active: f.meal === null },
        ...MEALS.map(m => ({ label: m.plural, to: link({}, mealPath(m.slug)), active: f.meal === m.value })),
      ],
    })
  }
  list.push(
    choice('Dish', 'dish', f.dish, DISHES),
    choice('Net carbs', 'carbs', f.maxCarbs === null ? null : String(f.maxCarbs), CARB_LIMITS.map(n => ({ value: String(n), label: `${n}g or less` }))),
  )
  return list
})

/** Behind "More filters", which opens by itself when one of these is set. */
const more = computed<Group[]>(() => {
  const f = props.filters
  return [
    choice('Protein', 'protein', f.protein, PROTEINS),
    ...(props.cuisineFilter ? [choice('Cuisine', 'cuisine', f.cuisine, CUISINES.filter(c => c.value !== 'other'), 'All')] : []),
    choice('Time', 'time', f.maxTime === null ? null : String(f.maxTime), TIME_LIMITS.map(n => ({ value: String(n), label: n === 60 ? '1 hr or less' : `${n} min or less` }))),
  ]
})
const moreActive = computed(() => more.value.filter(g => !g.options[0]!.active).length)

const sorts = computed(() => SORTS.map(s => ({ label: s.label, to: link({ sort: s.value }), active: props.filters.sort === s.value })))

const pages = computed(() => Math.max(1, Math.ceil(props.total / PAGE_SIZE)))
function pageLink(page: number) {
  const to = link({})
  return { ...to, query: page > 1 ? { ...to.query, page: String(page) } : to.query }
}

const filtered = computed(() => {
  const f = props.filters
  return f.maxCarbs !== null || f.maxTime !== null || f.dish !== null || f.protein !== null
    || (props.cuisineFilter && f.cuisine !== null)
})
const clearLink = computed(() => ({ path: route.path, query: {} }))
const countLabel = computed(() => `${props.total} ${props.total === 1 ? 'recipe' : 'recipes'}`)
</script>

<template>
  <div>
    <section aria-label="Filter recipes" class="mt-10 space-y-4 border-y border-stone py-6">
      <FilterGroup v-for="g in primary" :key="g.label" :label="g.label" :options="g.options" />

      <details class="more-filters group" :open="moreActive > 0">
        <summary class="inline-flex cursor-pointer list-none items-center gap-1.5 py-1 text-ui font-semibold text-avocado underline-offset-4 hover:underline">
          <Icon name="heroicons:chevron-right-20-solid" class="chevron size-5 shrink-0" />
          More filters<template v-if="moreActive"> ({{ moreActive }} on)</template>
        </summary>
        <div class="mt-4 space-y-4">
          <FilterGroup v-for="g in more" :key="g.label" :label="g.label" :options="g.options" />
        </div>
      </details>
    </section>

    <div class="mt-6 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
      <p class="text-meta text-iron/70" aria-live="polite">
        {{ countLabel }}<template v-if="filtered">
          <NuxtLink :to="clearLink" class="ml-4 font-semibold text-avocado underline underline-offset-4">Clear filters</NuxtLink>
        </template>
      </p>
      <nav aria-label="Sort recipes" class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-meta">
        <span class="font-semibold text-iron/70">Sort by</span>
        <NuxtLink
          v-for="s in sorts"
          :key="s.label"
          :to="s.to"
          :aria-current="s.active ? 'true' : undefined"
          class="py-1 font-semibold decoration-2 underline-offset-4"
          :class="s.active ? 'text-iron underline decoration-iron' : 'text-avocado hover:underline'"
        >
          {{ s.label }}
        </NuxtLink>
      </nav>
    </div>

    <RecipeGrid v-if="recipes.length" :recipes="recipes" class="mt-10" />

    <div v-else class="mt-10 max-w-prose border-l-4 border-yolk py-2 pl-5">
      <p class="font-display text-h3 font-bold">No recipes match these filters</p>
      <p class="mt-2">Remove a filter, or try a higher carb limit or a longer cooking time.</p>
      <NuxtLink :to="clearLink" class="mt-4 inline-block font-semibold text-avocado underline underline-offset-4">Clear filters</NuxtLink>
    </div>

    <nav v-if="pages > 1" aria-label="Pages" class="mt-16 flex items-center gap-6 text-ui font-semibold">
      <NuxtLink v-if="filters.page > 1" :to="pageLink(filters.page - 1)" class="underline underline-offset-4">Previous page</NuxtLink>
      <span class="text-iron/70">Page {{ filters.page }} of {{ pages }}</span>
      <NuxtLink v-if="filters.page < pages" :to="pageLink(filters.page + 1)" class="underline underline-offset-4">Next page</NuxtLink>
    </nav>
  </div>
</template>

<style scoped>
/* Safari draws its own disclosure triangle unless it's hidden here. */
.more-filters summary::-webkit-details-marker {
  display: none;
}

/* The chevron turns to show the panel is open. The global reduced-motion rule drops the turn. */
.more-filters .chevron {
  transition: transform 150ms ease-out;
}

.more-filters[open] .chevron {
  transform: rotate(90deg);
}
</style>
