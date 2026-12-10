<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'
import type { MealType } from '~/utils/taxonomy'

defineProps<{
  picks: { meal: MealType, recipe: RecipeCardData }[]
}>()
</script>

<template>
  <section aria-labelledby="picks-heading">
    <h2 id="picks-heading" class="text-h3 font-bold">Today's picks</h2>
    <!-- Mobile: a swipeable strip. Large screens: a list beside the cover story. -->
    <ul class="-mx-5 mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 lg:mx-0 lg:block lg:snap-none lg:divide-y lg:divide-stone lg:overflow-visible lg:border-y lg:border-stone lg:px-0 lg:pb-0">
      <li
        v-for="p in picks"
        :key="p.meal"
        class="group relative w-56 shrink-0 snap-start border border-stone p-4 lg:w-auto lg:border-0 lg:px-0 lg:py-4"
      >
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <p class="text-meta font-semibold text-avocado">
              <NuxtLink :to="`/recipes/${mealByValue(p.meal).slug}`" class="relative z-10 hover:underline underline-offset-4">
                {{ mealByValue(p.meal).label }}
              </NuxtLink>
            </p>
            <h3 class="mt-1 text-[1rem] leading-snug font-bold sm:text-[1.125rem]">
              <NuxtLink :to="`/recipes/r/${p.recipe.slug}`" class="decoration-avocado decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0">
                {{ p.recipe.title }}
              </NuxtLink>
            </h3>
          </div>
          <NetCarbBadge :grams="p.recipe.net_carbs_g" size="sm" class="shrink-0" />
        </div>
      </li>
    </ul>
  </section>
</template>
