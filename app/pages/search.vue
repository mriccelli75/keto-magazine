<script setup lang="ts">
import { cleanSearchQuery, SEARCH_MAX_LENGTH } from '#shared/utils/search'

const route = useRoute()
const query = computed(() => cleanSearchQuery(route.query.q))

const { data, error } = await useSiteSearch(query)
useFailOnError(error)

const recipes = computed(() => data.value?.recipes ?? [])
const articles = computed(() => data.value?.articles ?? [])
const videos = computed(() => data.value?.videos ?? [])
const total = computed(() => recipes.value.length + articles.value.length + videos.value.length)

// The big field: starts with the current search and follows Back and Forward.
const field = ref(query.value)
watch(query, (v) => {
  field.value = v
})
const input = ref<HTMLInputElement | null>(null)

async function onSubmit() {
  const q = cleanSearchQuery(field.value)
  if (!q) {
    input.value?.focus()
    return
  }
  await navigateTo({ path: '/search', query: { q } })
}

// Arriving from the header's search link, with nothing searched yet: start typing straight away.
onMounted(() => {
  if (!query.value) input.value?.focus()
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

/** Searches for the food the magazine is built around, shown before anything is searched. */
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

    <form role="search" action="/search" method="get" class="max-w-4xl" @submit.prevent="onSubmit">
      <label for="search-page-q" class="block text-meta font-semibold text-iron/70">
        Search recipes, articles and videos
      </label>
      <div class="mt-2 flex items-end gap-3 border-b-[3px] border-avocado">
        <input
          id="search-page-q"
          ref="input"
          v-model="field"
          type="search"
          name="q"
          autocomplete="off"
          enterkeyhint="search"
          :maxlength="SEARCH_MAX_LENGTH"
          placeholder="e.g. pizza crust"
          class="min-w-0 flex-1 appearance-none bg-transparent pb-3 font-display text-[2rem] leading-tight font-extrabold tracking-display placeholder:font-bold placeholder:text-iron/60 sm:text-h1 [&::-webkit-search-cancel-button]:appearance-none"
        >
        <button
          type="submit"
          class="mb-3 shrink-0 bg-avocado px-5 py-2.5 text-ui font-semibold text-salt hover:bg-iron"
        >
          Search
        </button>
      </div>
    </form>

    <!-- Announced to screen readers when a new search loads in place. -->
    <p class="mt-4 font-sans text-body" aria-live="polite">
      <template v-if="query && total">{{ summary }} {{ total === 1 ? 'matches' : 'match' }} “{{ query }}”.</template>
      <template v-else-if="query">Nothing matches “{{ query }}”.</template>
    </p>

    <!-- Nothing searched yet. -->
    <div v-if="!query" class="mt-6">
      <p class="text-meta font-semibold text-iron/70">Try</p>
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

    <section v-if="recipes.length" aria-labelledby="results-recipes" class="mt-14">
      <h2 id="results-recipes" class="text-h2 font-bold">Recipes</h2>
      <RecipeGrid :recipes="recipes" class="mt-8" />
    </section>

    <section v-if="articles.length" aria-labelledby="results-articles" class="mt-20">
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

    <section v-if="videos.length" aria-labelledby="results-videos" class="mt-20">
      <h2 id="results-videos" class="text-h2 font-bold">Videos</h2>
      <ul class="mt-8 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="v in videos" :key="v.id">
          <VideoCard :video="v" />
        </li>
      </ul>
    </section>
  </div>
</template>
