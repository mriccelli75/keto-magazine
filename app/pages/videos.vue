<script setup lang="ts">
import type { VideoSort } from '~/composables/useVideos'
import type { VideoFilters } from '~/utils/videos'
import { CUISINES, DISHES, MEALS } from '~/utils/taxonomy'

const route = useRoute()
const router = useRouter()
const sort = computed<VideoSort>(() => (route.query.sort === 'new' ? 'new' : 'top'))
const filters = computed(() => parseVideoFilters(route.query))
const show = computed(() => parseVideoShow(route.query.show))
const { feed, videos, total, hasMore, loading, loadFailed, loadMore } = useVideoFeed(sort, filters, show)
const facets = useVideoFacets()
const [{ error }] = await Promise.all([feed, facets])
useFailOnError(error)

type Patch = { meal?: string | null, dish?: string | null, cuisine?: string | null, sort?: VideoSort }

/** This page with one filter or the sort changed. Starts again from the first batch (no ?show=). */
function link(patch: Patch) {
  const f = filters.value
  const next = {
    meal: f.meal ? MEALS.find(m => m.value === f.meal)!.slug : null,
    dish: f.dish,
    cuisine: f.cuisine,
    sort: sort.value,
    ...patch,
  }
  const query: Record<string, string> = {}
  if (next.meal) query.meal = next.meal
  if (next.dish) query.dish = next.dish
  if (next.cuisine) query.cuisine = next.cuisine
  if (next.sort === 'new') query.sort = 'new'
  return { path: '/videos', query }
}

/** One group of chips: "All", then each choice with enough videos. A group with no choices is left out. */
function group<V extends string>(label: string, key: keyof VideoFilters, choices: { value: V, label: string }[], slug: (v: V) => string = v => v) {
  if (!choices.length) return []
  const current = filters.value[key]
  return [{
    label,
    options: [
      { label: 'All', to: link({ [key]: null }), active: current === null },
      ...choices.map(c => ({ label: c.label, to: link({ [key]: slug(c.value) }), active: current === c.value })),
    ],
  }]
}

const groups = computed(() => {
  const counts = facets.data.value ?? []
  const f = filters.value
  const meals = MEALS.map(m => ({ value: m.value, label: m.plural }))
  return [
    ...group('Meal', 'meal', videoFilterChoices(counts, 'meal', meals, f.meal), v => MEALS.find(m => m.value === v)!.slug),
    ...group('Dish', 'dish', videoFilterChoices(counts, 'dish', DISHES, f.dish)),
    ...group('Cuisine', 'cuisine', videoFilterChoices(counts, 'cuisine', CUISINES.filter(c => c.value !== 'other'), f.cuisine)),
  ]
})

const filtered = computed(() => Object.values(filters.value).some(v => v !== null))
const clearLink = computed(() => link({ meal: null, dish: null, cuisine: null }))
const sorts = computed(() => [
  { label: 'Most watched', to: link({ sort: 'top' }), active: sort.value === 'top' },
  { label: 'Newest', to: link({ sort: 'new' }), active: sort.value === 'new' },
])

const list = useTemplateRef<HTMLUListElement>('list')

/** Load the next page, then move focus to the first new video so keyboard users carry on from there. */
async function showMore() {
  const firstNew = videos.value.length
  const added = await loadMore()
  if (!added) return
  // Record the count so Back (or a shared link) returns to the same spot. Replace, not push:
  // each press shouldn't add a history entry.
  const count = videos.value.length
  await router.replace({ query: { ...route.query, show: count > VIDEO_PAGE_SIZE ? String(count) : undefined } })
  await nextTick()
  const item = list.value?.children[firstNew]
  if (item instanceof HTMLElement) item.focus({ preventScroll: true })
}

useSeoMeta({
  title: 'Keto recipe videos',
  description: 'Keto recipe videos from the cooks we trust, with pizza, tortillas, enchiladas and takeout favourites.',
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Videos' }]" />
    <PageIntro title="Keto recipe videos" dek="Recipe videos from the keto cooks we trust. Press play to watch here; nothing plays on its own." />

    <section v-if="groups.length" aria-label="Filter videos" class="mt-10 space-y-4 border-y border-stone py-6">
      <FilterGroup v-for="g in groups" :key="g.label" :label="g.label" :options="g.options" />
    </section>

    <div class="mt-6 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3" :class="{ 'border-t border-stone pt-6': !groups.length }">
      <p class="text-meta text-iron/70" aria-live="polite">
        {{ total }} {{ total === 1 ? 'video' : 'videos' }}<template v-if="filtered">
          <NuxtLink :to="clearLink" class="ml-4 font-semibold text-avocado underline underline-offset-4">Clear filters</NuxtLink>
        </template>
      </p>
      <nav aria-label="Sort videos" class="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-meta">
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

    <template v-if="videos.length">
      <ul ref="list" class="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="(v, i) in videos" :key="v.id" tabindex="-1" class="outline-none">
          <VideoCard :video="v" :eager="i < 3" />
        </li>
      </ul>

      <div class="mt-16 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-8">
        <button
          v-if="hasMore"
          type="button"
          class="border border-iron px-5 py-2.5 text-ui font-semibold hover:bg-iron hover:text-salt disabled:cursor-wait disabled:opacity-60"
          :disabled="loading"
          @click="showMore"
        >
          {{ loading ? 'Loading videos…' : 'Load more videos' }}
        </button>
        <p role="status" class="text-meta text-iron/70">Showing {{ videos.length }} of {{ total }} videos</p>
      </div>
      <p v-if="loadFailed" role="alert" class="mt-4 text-ui text-iron">
        More videos could not be loaded. Check your connection and press “Load more videos” again.
      </p>

      <!-- Only once there's more than one batch to scroll through. -->
      <BackToTop v-if="videos.length > VIDEO_PAGE_SIZE" />
    </template>
    <div v-else-if="filtered" class="mt-10 max-w-prose border-l-4 border-yolk py-2 pl-5">
      <p class="font-display text-h3 font-bold">No videos match these filters</p>
      <p class="mt-2">Remove a filter to see more videos.</p>
      <NuxtLink :to="clearLink" class="mt-4 inline-block font-semibold text-avocado underline underline-offset-4">Clear filters</NuxtLink>
    </div>
    <p v-else class="mt-10 text-iron/70">No videos yet. New ones are added every morning.</p>
  </div>
</template>
