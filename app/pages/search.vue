<script setup lang="ts">
import { cleanSearchQuery } from '#shared/utils/search'

const route = useRoute()
const query = computed(() => cleanSearchQuery(route.query.q))

const { data, error } = await useSiteSearch(query)
useFailOnError(error)

const recipes = computed(() => data.value?.recipes ?? [])
const articles = computed(() => data.value?.articles ?? [])
const videos = computed(() => data.value?.videos ?? [])
const total = computed(() => recipes.value.length + articles.value.length + videos.value.length)

// Filter tabs: ?type= narrows the results to one kind. Anything else shows all.
const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'recipes', label: 'Recipes' },
  { value: 'articles', label: 'Articles' },
  { value: 'videos', label: 'Videos' },
] as const
type Filter = (typeof FILTERS)[number]['value']

const filter = computed<Filter>(() => {
  const t = route.query.type
  return FILTERS.some(f => f.value === t) ? t as Filter : 'all'
})
const counts = computed<Record<Filter, number>>(() => ({
  all: total.value,
  recipes: recipes.value.length,
  articles: articles.value.length,
  videos: videos.value.length,
}))
const shows = (kind: Exclude<Filter, 'all'>) => (filter.value === 'all' || filter.value === kind) && counts.value[kind] > 0

// The field starts with the current search and follows Back and Forward.
const field = ref(query.value)
watch(query, (v) => {
  field.value = v
})
const box = ref<{ focus: () => void } | null>(null)

async function onSubmit(q: string) {
  await navigateTo({ path: '/search', query: { q } })
}

/** The x clears the search: back to an empty search page, ready to type. */
async function onClear() {
  if (query.value) await navigateTo({ path: '/search' })
  box.value?.focus()
}

// Nothing searched yet: start typing straight away.
onMounted(() => {
  if (!query.value) box.value?.focus()
})

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

/** "12 recipes, 1 article and 3 videos", leaving out the kinds with no matches. */
const summary = computed(() => {
  const parts = [
    recipes.value.length ? plural(recipes.value.length, 'recipe', 'recipes') : null,
    articles.value.length ? plural(articles.value.length, 'article', 'articles') : null,
    videos.value.length ? plural(videos.value.length, 'video', 'videos') : null,
  ].filter((p): p is string => p !== null)
  if (parts.length < 2) return parts[0] ?? ''
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
})

const SUGGESTIONS = ['pizza', 'lo mein', 'carbonara', 'burrito bowl', 'orange chicken', 'tacos']

useSeoMeta({
  title: () => query.value ? `Search: “${query.value}”` : 'Search',
  description: 'Search keto recipes, articles and videos.',
  robots: 'noindex, follow',
})
</script>

<template>
  <div>
    <h1 class="sr-only">{{ query ? `Search results for “${query}”` : 'Search' }}</h1>

    <SearchBox
      ref="box"
      v-model="field"
      label="Search recipes, articles and videos"
      class="max-w-4xl"
      @submit="onSubmit"
      @clear="onClear"
    />

    <!-- Announced to screen readers when a new search loads in place. -->
    <p class="mt-4 font-sans text-body" aria-live="polite">
      <template v-if="query && total">{{ summary }} {{ total === 1 ? 'matches' : 'match' }} “{{ query }}”.</template>
      <template v-else-if="query">Nothing matches “{{ query }}”.</template>
    </p>

    <nav v-if="query && total" aria-label="Filter results" class="mt-8 border-b border-stone">
      <ul class="-mb-px flex flex-wrap gap-x-6">
        <li v-for="f in FILTERS" :key="f.value">
          <NuxtLink
            v-if="counts[f.value] > 0"
            :to="{ path: '/search', query: { q: query, ...(f.value === 'all' ? {} : { type: f.value }) } }"
            replace
            class="block border-b-[3px] py-3 text-ui font-semibold"
            :class="filter === f.value ? 'border-avocado text-iron' : 'border-transparent text-iron/70 hover:border-iron/40 hover:text-iron'"
            :aria-current="filter === f.value ? 'page' : undefined"
          >
            {{ f.label }} <span class="font-normal tabular-nums">{{ counts[f.value] }}</span>
          </NuxtLink>
          <span v-else class="block border-b-[3px] border-transparent py-3 text-ui text-iron/70">
            {{ f.label }} <span class="tabular-nums">0</span>
          </span>
        </li>
      </ul>
    </nav>

    <!-- Nothing searched yet. -->
    <div v-if="!query" class="mt-6">
      <h2 class="font-sans text-meta font-semibold tracking-normal text-iron/70">Popular searches</h2>
      <ul class="-mx-2 mt-1 flex flex-wrap">
        <li v-for="s in SUGGESTIONS" :key="s">
          <NuxtLink
            :to="{ path: '/search', query: { q: s } }"
            class="block px-2 py-2 text-ui font-semibold text-avocado underline decoration-2 underline-offset-4 hover:decoration-[3px]"
          >
            {{ s }}
          </NuxtLink>
        </li>
      </ul>
    </div>

    <!-- Searched, nothing found. -->
    <div v-else-if="!total" class="mt-8 max-w-prose border-l-4 border-yolk py-2 pl-5">
      <p>Check the spelling, or use fewer words. You can also browse by cuisine:</p>
      <ul class="-mx-2 mt-2 flex flex-wrap">
        <li v-for="c in CUISINES.filter(c => c.value !== 'other')" :key="c.value">
          <NuxtLink :to="`/cuisine/${c.value}`" class="block px-2 py-2 font-semibold text-avocado underline underline-offset-4">
            {{ c.label }}
          </NuxtLink>
        </li>
      </ul>
      <p class="mt-2">Or see <NuxtLink to="/recipes" class="font-semibold text-avocado underline underline-offset-4">all top-rated recipes</NuxtLink>.</p>
    </div>

    <div v-if="query && total" class="mt-12 flex flex-col gap-20">
      <section v-if="shows('recipes')" aria-labelledby="results-recipes">
        <h2 id="results-recipes" class="text-h2 font-bold">Recipes</h2>
        <RecipeGrid :recipes="recipes" class="mt-8" />
      </section>

      <section v-if="shows('articles')" aria-labelledby="results-articles">
        <h2 id="results-articles" class="text-h2 font-bold">Articles</h2>
        <ul class="mt-6 divide-y divide-stone border-t border-stone">
          <li v-for="a in articles" :key="a.id" class="group relative grid gap-2 py-6 md:grid-cols-[1fr_12rem] md:gap-8">
            <div>
              <h3 class="text-h3 font-bold">
                <NuxtLink :to="`/articles/${a.slug}`" class="decoration-avocado decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0">
                  {{ a.title }}
                </NuxtLink>
              </h3>
              <p v-if="a.dek" class="mt-2 max-w-prose font-sans">{{ a.dek }}</p>
            </div>
            <p v-if="a.published_at" class="text-meta text-iron/70 md:text-right">{{ formatDate(a.published_at) }}</p>
          </li>
        </ul>
      </section>

      <section v-if="shows('videos')" aria-labelledby="results-videos">
        <h2 id="results-videos" class="text-h2 font-bold">Videos</h2>
        <ul class="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="v in videos" :key="v.id">
            <VideoCard :video="v" />
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
