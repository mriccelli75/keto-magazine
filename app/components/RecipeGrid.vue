<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'

withDefaults(defineProps<{
  recipes: RecipeCardData[]
  /** How many cards load eagerly (the ones likely above the fold). */
  eager?: number
  headingLevel?: 'h2' | 'h3'
}>(), { eager: 4, headingLevel: 'h3' })
</script>

<template>
  <ul class="grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 lg:grid-cols-4">
    <li v-for="(r, i) in recipes" :key="r.id">
      <RecipeCard :recipe="r" :eager="i < eager" :heading-level="headingLevel" />
    </li>
  </ul>
</template>
