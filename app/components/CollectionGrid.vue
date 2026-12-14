<script setup lang="ts">
import type { CollectionSummary } from '~/composables/useCollections'

withDefaults(defineProps<{
  collections: CollectionSummary[]
  headingLevel?: 'h2' | 'h3'
  /** How many load eagerly (the ones likely above the fold). */
  eager?: number
}>(), { headingLevel: 'h3', eager: 0 })
</script>

<template>
  <ul class="grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
    <li v-for="(c, i) in collections" :key="c.id" class="group relative">
      <div class="aspect-[4/3] overflow-hidden bg-stone">
        <img
          v-if="c.recipes[0]?.image_url"
          :src="c.recipes[0].image_url"
          alt=""
          width="900"
          height="675"
          :loading="i < eager ? 'eager' : 'lazy'"
          decoding="async"
          referrerpolicy="no-referrer"
          class="size-full object-cover"
        >
      </div>
      <component :is="headingLevel" class="mt-5 text-h3 font-bold">
        <NuxtLink :to="`/collections/${c.slug}`" class="decoration-avocado decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0">
          {{ c.title }}
        </NuxtLink>
      </component>
      <p v-if="c.dek" class="mt-2 font-sans">{{ c.dek }}</p>
      <p class="mt-3 text-meta text-iron/70">{{ c.count }} {{ c.count === 1 ? 'recipe' : 'recipes' }}</p>
    </li>
  </ul>
</template>
