<script setup lang="ts">
import type { VideoCardData } from '~/composables/useVideos'

/**
 * Click-to-play: shows the thumbnail and loads YouTube's official (privacy-enhanced)
 * embed only when the reader presses play. Nothing autoplays on page load.
 */
const props = defineProps<{
  video: VideoCardData
  eager?: boolean
}>()

const playing = ref(false)
const views = computed(() => formatViews(props.video.view_count))
const embedSrc = computed(() =>
  `https://www.youtube-nocookie.com/embed/${encodeURIComponent(props.video.youtube_id)}?autoplay=1&rel=0`,
)
</script>

<template>
  <article class="flex flex-col">
    <div class="relative aspect-video overflow-hidden bg-iron">
      <iframe
        v-if="playing"
        :src="embedSrc"
        :title="video.title"
        class="absolute inset-0 size-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      />
      <button
        v-else
        type="button"
        class="group absolute inset-0 size-full"
        @click="playing = true"
      >
        <span class="sr-only">Play video: {{ video.title }}</span>
        <img
          v-if="video.thumbnail_url"
          :src="video.thumbnail_url"
          alt=""
          width="640"
          height="360"
          :loading="eager ? 'eager' : 'lazy'"
          decoding="async"
          class="size-full object-cover"
        >
        <!-- Play mark: a Salt square in the badge's shape language. Yolk stays reserved for net carbs. -->
        <span aria-hidden="true" class="absolute bottom-0 left-0 grid size-14 place-items-center bg-salt text-iron group-hover:bg-stone">
          <svg viewBox="0 0 24 24" class="size-6 translate-x-0.5" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z" /></svg>
        </span>
      </button>
    </div>
    <h3 class="mt-3 text-[1.0625rem] leading-snug font-bold">{{ video.title }}</h3>
    <p class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-meta text-iron/70">
      <span v-if="video.channel_title">{{ video.channel_title }}</span>
      <span v-if="views">{{ views }}</span>
    </p>
  </article>
</template>
