<script setup lang="ts">
import type { VideoSort } from '~/composables/useVideos'

const route = useRoute()
const sort = computed<VideoSort>(() => (route.query.sort === 'new' ? 'new' : 'top'))
const { data: videos, error } = await useVideos({ sort })
useFailOnError(error)

const options = computed(() => [
  { label: 'Most watched', to: { path: '/videos' }, active: sort.value === 'top' },
  { label: 'Newest', to: { path: '/videos', query: { sort: 'new' } }, active: sort.value === 'new' },
])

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

    <ul v-if="videos?.length" class="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="(v, i) in videos" :key="v.id">
        <VideoCard :video="v" :eager="i < 3" />
      </li>
    </ul>
    <p v-else class="mt-10 text-iron/70">No videos yet. New ones are added every morning.</p>
  </div>
</template>
