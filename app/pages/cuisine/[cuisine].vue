<script setup lang="ts">
import type { RecipeFilters } from '~/utils/taxonomy'

definePageMeta({
  validate: route => cuisineByValue(String(route.params.cuisine)) !== null,
})

const route = useRoute()
const cuisine = computed(() => cuisineByValue(String(route.params.cuisine))!)
const isTakeout = computed(() => (TAKEOUT_CUISINES as readonly string[]).includes(cuisine.value.value))
const filters = computed<RecipeFilters>(() => ({ ...parseRecipeQuery(route.query), meal: null, cuisine: cuisine.value.value }))
const { data, error } = await useRecipeSearch(filters)
useFailOnError(error)

const title = computed(() => `Keto ${cuisine.value.label} recipes`)
useSeoMeta({
  title,
  description: () => `Top-rated keto ${cuisine.value.label} recipes, with net carbs up front.`,
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[RECIPES_CRUMB, { label: cuisine.label }]" />
    <PageIntro :title="title">
      <p v-if="isTakeout" class="mt-4">
        Part of <NuxtLink to="/takeout" class="font-semibold text-chili underline underline-offset-4">Takeout, made keto</NuxtLink>.
      </p>
    </PageIntro>
    <RecipeBrowser :filters="filters" :recipes="data?.recipes ?? []" :total="data?.total ?? 0" />
  </div>
</template>
