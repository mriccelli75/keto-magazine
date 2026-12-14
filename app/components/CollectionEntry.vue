<script setup lang="ts">
import type { CollectionEntry } from '~/composables/useCollections'

/**
 * One recipe in a collection: photo with the net-carb badge, then our note and the link to the
 * cook's own page. `rank` is set only for ranked collections (the list is an <ol> then, so the
 * number shown here is for sighted readers and hidden from screen readers).
 */
const props = defineProps<{
  entry: CollectionEntry
  rank?: number
  eager?: boolean
}>()

const r = computed(() => props.entry.recipe)
const url = computed(() => safeExternalUrl(r.value.url))
const sourceName = computed(() => r.value.source?.name ?? (url.value ? new URL(url.value).hostname.replace(/^www\./, '') : null))
const time = computed(() => formatMinutes(r.value.total_time_min))
const rating = computed(() => {
  const { rating, review_count } = r.value
  if (rating === null || review_count === 0) return null
  return { value: rating.toFixed(1), count: review_count.toLocaleString('en-US') }
})
</script>

<template>
  <li class="grid grid-cols-1 gap-x-12 gap-y-6 border-t border-stone py-10 first:border-t-2 first:border-iron sm:py-14 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
    <div class="flex flex-col">
      <div class="aspect-[4/3] overflow-hidden bg-stone">
        <img
          v-if="r.image_url"
          :src="r.image_url"
          alt=""
          width="1000"
          height="750"
          :loading="eager ? 'eager' : 'lazy'"
          decoding="async"
          referrerpolicy="no-referrer"
          class="size-full object-cover"
        >
      </div>
      <NetCarbBadge :grams="r.net_carbs_g === null ? null : Number(r.net_carbs_g)" class="relative -mt-9 self-start" />
    </div>

    <div class="md:pt-1">
      <p v-if="rank" aria-hidden="true" class="font-display text-[3.5rem] leading-none font-black tracking-[-0.03em] tabular-nums">{{ rank }}</p>
      <h2 class="text-[1.75rem] leading-[1.15] font-bold sm:text-h2" :class="rank ? 'mt-3' : ''">
        <NuxtLink :to="`/recipes/r/${r.slug}`" class="decoration-avocado decoration-2 underline-offset-4 hover:underline">{{ r.title }}</NuxtLink>
      </h2>

      <p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-meta text-iron/70">
        <span v-if="sourceName">From {{ sourceName }}<template v-if="r.author">, by {{ r.author }}</template></span>
        <span v-if="time" class="inline-flex items-center gap-1">
          <Icon name="heroicons:clock-16-solid" class="size-4 shrink-0" />
          {{ time }}
        </span>
        <span v-if="rating">
          <span class="sr-only">Rated {{ rating.value }} out of 5 from {{ rating.count }} reviews</span>
          <span aria-hidden="true" class="inline-flex items-center gap-1">
            <Icon name="heroicons:star-16-solid" class="size-4 shrink-0 text-iron" />
            {{ rating.value }} ({{ rating.count }})
          </span>
        </span>
      </p>

      <p v-if="entry.note" class="mt-5 max-w-measure font-sans text-body">{{ entry.note }}</p>

      <a
        v-if="url"
        :href="url"
        rel="noopener"
        class="mt-6 inline-flex items-center gap-2 bg-avocado px-5 py-3 text-ui font-bold text-salt hover:bg-iron"
      >
        Get the recipe at {{ sourceName }}
        <Icon name="heroicons:arrow-right-20-solid" class="size-5 shrink-0" />
      </a>
    </div>
  </li>
</template>
