<script setup lang="ts">
import { VIDEO_PAGE_SIZE, type VideoSort } from '~/composables/useVideos'

const route = useRoute()
const sort = computed<VideoSort>(() => (route.query.sort === 'new' ? 'new' : 'top'))
const { first, videos, total, hasMore, loading, loadFailed, loadMore } = useVideoFeed(sort)
const { error } = await first
useFailOnError(error)

const options = computed(() => [
  { label: 'Most watched', to: { path: '/videos' }, active: sort.value === 'top' },
  { label: 'Newest', to: { path: '/videos', query: { sort: 'new' } }, active: sort.value === 'new' },
])

const list = useTemplateRef<HTMLUListElement>('list')

/** Load the next page, then move focus to the first new video so keyboard users carry on from there. */
async function showMore() {
  const firstNew = videos.value.length
  const added = await loadMore()
  if (!added) return
  await nextTick()
  const item = list.value?.children[firstNew]
  if (item instanceof HTMLElement) item.focus({ preventScroll: true })
}

/** Scroll back up and put focus on the page heading, so the next Tab reaches the sort options. */
function backToTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  const heading = document.querySelector<HTMLElement>('main h1')
  if (heading) {
    heading.setAttribute('tabindex', '-1')
    heading.focus({ preventScroll: true })
  }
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

    <section aria-label="Sort videos" class="mt-10 border-y border-stone py-6">
      <FilterGroup label="Sort by" :options="options" />
    </section>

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
        <button v-if="videos.length > VIDEO_PAGE_SIZE" type="button" class="text-ui font-semibold underline underline-offset-4" @click="backToTop">Back to top</button>
      </div>
      <p v-if="loadFailed" role="alert" class="mt-4 text-ui text-iron">
        More videos could not be loaded. Check your connection and press “Load more videos” again.
      </p>
    </template>
    <p v-else class="mt-10 text-iron/70">No videos yet. New ones are added every morning.</p>
  </div>
</template>
