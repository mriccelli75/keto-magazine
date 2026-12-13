<script setup lang="ts">
import type { RecipeFilters } from '~/utils/taxonomy'

definePageMeta({
  validate: route => mealBySlug(String(route.params.meal)) !== null,
})

const route = useRoute()
const meal = computed(() => mealBySlug(String(route.params.meal))!)
const filters = computed<RecipeFilters>(() => ({ meal: meal.value.value, ...parseRecipeQuery(route.query) }))
const { data, error } = await useRecipeSearch(filters)
useFailOnError(error)

const title = computed(() => `Keto ${meal.value.plural.toLowerCase()}`)
useSeoMeta({
  title,
  description: () => `Top-rated keto ${meal.value.plural.toLowerCase()} recipes, with net carbs up front.`,
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[RECIPES_CRUMB, { label: meal.plural }]" />
    <PageIntro :title="title" />
    <RecipeBrowser
      :filters="filters"
      :recipes="data?.recipes ?? []"
      :total="data?.total ?? 0"
      meal-filter
      cuisine-filter
    />
  </div>
</template>
