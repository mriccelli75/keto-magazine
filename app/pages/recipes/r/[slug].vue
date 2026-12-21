<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: recipe, error } = await useRecipe(slug)
// A failed load shows the error page; only a missing recipe is a 404.
useFailOnError(error)

if (!recipe.value) {
  throw createError({ statusCode: 404, statusMessage: 'Recipe not found', fatal: true })
}

const { data: related } = await useRelatedRecipes(() => (recipe.value ? { id: recipe.value.id, cuisine: recipe.value.cuisine } : null))

const r = computed(() => recipe.value!)
const recipeUrl = computed(() => safeExternalUrl(r.value.url))
const sourceName = computed(() =>
  r.value.source?.name ?? (recipeUrl.value ? new URL(recipeUrl.value).hostname.replace(/^www\./, '') : 'the original site'))
const cuisine = computed(() => cuisineByValue(r.value.cuisine))
const meals = computed(() => r.value.meal_types.map(m => mealByValue(m)))
const crumbs = computed(() => {
  const category = recipeCategory(r.value)
  return [RECIPES_CRUMB, ...(category ? [category] : []), { label: r.value.title }]
})

const facts = computed(() => [
  { term: 'Net carbs', detail: r.value.net_carbs_g === null ? 'Not listed' : `${Number(r.value.net_carbs_g)}g per serving` },
  { term: 'Total time', detail: formatMinutes(r.value.total_time_min) ?? 'Not listed' },
  {
    term: 'Rating',
    detail: r.value.rating !== null && r.value.review_count > 0
      ? `${Number(r.value.rating).toFixed(1)} out of 5 from ${r.value.review_count.toLocaleString('en-US')} reviews`
      : 'No ratings yet',
  },
])

useSeoMeta({
  title: () => r.value.title,
  description: () => r.value.summary ?? `${r.value.title}: a keto recipe from ${sourceName.value}.`,
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="crumbs" />
    <article class="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
      <div class="flex flex-col">
        <div class="aspect-[4/5] overflow-hidden bg-stone">
          <img
            v-if="r.image_url"
            :src="r.image_url"
            alt=""
            width="1000"
            height="1250"
            fetchpriority="high"
            referrerpolicy="no-referrer"
            class="size-full object-cover"
          >
        </div>
        <NetCarbBadge :grams="r.net_carbs_g === null ? null : Number(r.net_carbs_g)" size="lg" class="relative -mt-14 self-start" />
      </div>

      <div class="lg:pt-4">
        <h1 class="text-[2.25rem] leading-[1.1] font-extrabold sm:text-h1">{{ r.title }}</h1>

        <p v-if="r.summary" class="mt-5 font-sans text-body">{{ r.summary }}</p>

        <dl class="mt-8 divide-y divide-stone border-y border-stone">
          <div v-for="f in facts" :key="f.term" class="grid grid-cols-[8rem_1fr] gap-4 py-3">
            <dt class="text-meta font-semibold text-iron/70">{{ f.term }}</dt>
            <dd>{{ f.detail }}</dd>
          </div>
          <div class="grid grid-cols-[8rem_1fr] gap-4 py-3">
            <dt class="text-meta font-semibold text-iron/70">Good for</dt>
            <dd class="flex flex-wrap gap-x-3">
              <NuxtLink v-for="m in meals" :key="m.slug" :to="`/recipes/${m.slug}`" class="text-avocado underline underline-offset-4">{{ m.plural }}</NuxtLink>
            </dd>
          </div>
          <div v-if="cuisine && cuisine.value !== 'other'" class="grid grid-cols-[8rem_1fr] gap-4 py-3">
            <dt class="text-meta font-semibold text-iron/70">Cuisine</dt>
            <dd><NuxtLink :to="`/cuisine/${cuisine.value}`" class="text-avocado underline underline-offset-4">{{ cuisine.label }}</NuxtLink></dd>
          </div>
        </dl>

        <div class="mt-8 flex flex-wrap items-center gap-3">
          <a
            v-if="recipeUrl"
            :href="recipeUrl"
            target="_blank"
            rel="noopener"
            class="inline-flex items-center gap-2 border-2 border-avocado bg-avocado px-6 py-3 text-ui font-bold text-salt hover:border-iron hover:bg-iron"
          >
            Get the recipe at {{ sourceName }}<span class="sr-only"> (opens in a new tab)</span>
            <Icon name="heroicons:arrow-right-20-solid" class="size-5 shrink-0" />
          </a>
          <SaveButton :recipe-id="r.id" :title="r.title" variant="page" />
        </div>
        <p class="mt-4 max-w-md text-meta text-iron/70">
          <template v-if="r.author">Recipe by {{ r.author }}. </template>The ingredients and method are on {{ sourceName }}.
          We link to the original so the cook who wrote it gets the visit.
        </p>
      </div>
    </article>

    <section v-if="related?.length && cuisine" aria-labelledby="more" class="mt-24">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="more" class="text-h2 font-bold">More {{ cuisine.label }} recipes</h2>
        <NuxtLink :to="`/cuisine/${cuisine.value}`" class="font-semibold text-avocado underline underline-offset-4">
          See all {{ cuisine.label }} recipes
        </NuxtLink>
      </div>
      <RecipeGrid :recipes="related" :eager="0" class="mt-10" />
    </section>
  </div>
</template>
