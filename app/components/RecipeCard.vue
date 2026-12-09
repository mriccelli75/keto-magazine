<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'

const props = withDefaults(defineProps<{
  recipe: RecipeCardData
  /** Set on the first cards in view so the browser loads them first. */
  eager?: boolean
  /** 'inverse' for Salt text on a Chili or Avocado band. */
  tone?: 'default' | 'inverse'
  headingLevel?: 'h2' | 'h3'
}>(), { tone: 'default', headingLevel: 'h3' })

const time = computed(() => formatMinutes(props.recipe.total_time_min))
const rating = computed(() => {
  const { rating, review_count } = props.recipe
  if (rating === null || review_count === 0) return null
  return { value: rating.toFixed(1), count: review_count.toLocaleString('en-US') }
})
const inverse = computed(() => props.tone === 'inverse')
</script>

<template>
  <article class="group relative flex flex-col">
    <div class="aspect-[4/5] overflow-hidden bg-stone">
      <img
        v-if="recipe.image_url"
        :src="recipe.image_url"
        alt=""
        width="800"
        height="1000"
        :loading="eager ? 'eager' : 'lazy'"
        decoding="async"
        referrerpolicy="no-referrer"
        class="size-full object-cover"
      >
    </div>

    <!-- Pulled up so it straddles the photo's bottom edge, flush with the text column. -->
    <NetCarbBadge :grams="recipe.net_carbs_g" class="relative -mt-9 self-start" />

    <component :is="headingLevel" class="mt-3 text-card font-bold">
      <NuxtLink
        :to="`/recipes/r/${recipe.slug}`"
        class="decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
        :class="inverse ? 'decoration-salt' : 'decoration-avocado'"
      >
        {{ recipe.title }}
      </NuxtLink>
    </component>

    <p class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-meta" :class="inverse ? 'text-salt' : 'text-iron/70'">
      <span v-if="recipe.source">{{ recipe.source.name }}</span>
      <span v-if="time">{{ time }}</span>
      <span v-if="rating">
        <span class="sr-only">Rated {{ rating.value }} out of 5 from {{ rating.count }} reviews</span>
        <span aria-hidden="true">{{ rating.value }} <span :class="inverse ? 'text-salt' : 'text-iron'">★</span> ({{ rating.count }})</span>
      </span>
    </p>
  </article>
</template>
