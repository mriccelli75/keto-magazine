<script setup lang="ts">
import type { RecipeFilters } from '~/utils/taxonomy'

const route = useRoute()
const filters = computed<RecipeFilters>(() => ({ meal: null, ...parseRecipeQuery(route.query) }))
const { data, error } = await useRecipeSearch(filters)
useFailOnError(error)

useSeoMeta({
  title: 'Keto recipes',
  description: 'Top-rated keto recipes from around the web, with net carbs up front. Filter by meal, dish, protein, cuisine, carbs and time.',
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Recipes' }]" />
    <PageIntro title="Keto recipes" dek="The best-rated keto recipes we've found, with net carbs on every one." />
    <RecipeBrowser
      :filters="filters"
      :recipes="data?.recipes ?? []"
      :total="data?.total ?? 0"
      meal-filter
      cuisine-filter
    />
  </div>
</template>
