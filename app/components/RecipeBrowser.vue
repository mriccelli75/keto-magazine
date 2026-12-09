<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'
import type { RecipeFilters } from '~/utils/taxonomy'
import { CARB_LIMITS, CUISINES, MEALS, SORTS, TIME_LIMITS } from '~/utils/taxonomy'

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

type Patch = Partial<Record<'cuisine' | 'carbs' | 'time' | 'sort', string | null>>

/** Same page with one filter changed. Changing a filter goes back to page 1. */
function link(patch: Patch, path = route.path) {
  const query: Record<string, string> = {}
  for (const key of ['cuisine', 'carbs', 'time', 'sort'] as const) {
    const current = route.query[key]
    const value = key in patch ? patch[key] : (typeof current === 'string' ? current : null)
    if (value && !(key === 'sort' && value === 'top')) query[key] = value
  }
  return { path, query }
}

function mealPath(slug: string | null) {
  return slug ? `/recipes/${slug}` : '/recipes'
}

const groups = computed(() => {
  const f = props.filters
  const list = []
  if (props.mealFilter) {
    list.push({
      label: 'Meal',
      options: [
        { label: 'All', to: link({}, mealPath(null)), active: f.meal === null },
        ...MEALS.map(m => ({ label: m.plural, to: link({}, mealPath(m.slug)), active: f.meal === m.value })),
      ],
    })
  }
  if (props.cuisineFilter) {
    list.push({
      label: 'Cuisine',
      options: [
        { label: 'All', to: link({ cuisine: null }), active: f.cuisine === null },
        ...CUISINES.filter(c => c.value !== 'other').map(c => ({ label: c.label, to: link({ cuisine: c.value }), active: f.cuisine === c.value })),
      ],
    })
  }
  list.push(
    {
      label: 'Net carbs',
      options: [
        { label: 'Any', to: link({ carbs: null }), active: f.maxCarbs === null },
        ...CARB_LIMITS.map(n => ({ label: `${n}g or less`, to: link({ carbs: String(n) }), active: f.maxCarbs === n })),
      ],
    },
    {
      label: 'Time',
      options: [
        { label: 'Any', to: link({ time: null }), active: f.maxTime === null },
        ...TIME_LIMITS.map(n => ({ label: n === 60 ? '1 hr or less' : `${n} min or less`, to: link({ time: String(n) }), active: f.maxTime === n })),
      ],
    },
    {
      label: 'Sort by',
      options: SORTS.map(s => ({ label: s.label, to: link({ sort: s.value }), active: f.sort === s.value })),
    },
  )
  return list
})

const pages = computed(() => Math.max(1, Math.ceil(props.total / PAGE_SIZE)))
function pageLink(page: number) {
  const to = link({})
  return { ...to, query: page > 1 ? { ...to.query, page: String(page) } : to.query }
}

const filtered = computed(() =>
  props.filters.maxCarbs !== null || props.filters.maxTime !== null
  || (props.cuisineFilter && props.filters.cuisine !== null),
)
const clearLink = computed(() => ({ path: route.path, query: {} }))
const countLabel = computed(() => `${props.total} ${props.total === 1 ? 'recipe' : 'recipes'}`)
</script>

<template>
  <div>
    <section aria-label="Filter recipes" class="mt-10 space-y-4 border-y border-stone py-6">
      <FilterGroup v-for="g in groups" :key="g.label" :label="g.label" :options="g.options" />
    </section>

    <p class="mt-6 text-meta text-iron/70" aria-live="polite">
      {{ countLabel }}<template v-if="filtered">
        <NuxtLink :to="clearLink" class="ml-4 font-semibold text-avocado underline underline-offset-4">Clear filters</NuxtLink>
      </template>
    </p>

    <RecipeGrid v-if="recipes.length" :recipes="recipes" class="mt-10" />

    <div v-else class="mt-10 max-w-prose border-l-4 border-yolk py-2 pl-5">
      <p class="font-display text-h3 font-bold">No recipes match these filters</p>
      <p class="mt-2">Try a higher carb limit or a longer cooking time.</p>
      <NuxtLink :to="clearLink" class="mt-4 inline-block font-semibold text-avocado underline underline-offset-4">Clear filters</NuxtLink>
    </div>

    <nav v-if="pages > 1" aria-label="Pages" class="mt-16 flex items-center gap-6 text-ui font-semibold">
      <NuxtLink v-if="filters.page > 1" :to="pageLink(filters.page - 1)" class="underline underline-offset-4">Previous page</NuxtLink>
      <span class="text-iron/70">Page {{ filters.page }} of {{ pages }}</span>
      <NuxtLink v-if="filters.page < pages" :to="pageLink(filters.page + 1)" class="underline underline-offset-4">Next page</NuxtLink>
    </nav>
  </div>
</template>
