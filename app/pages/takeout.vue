<script setup lang="ts">
const { data: sections, error } = await useTakeout(4)
useFailOnError(error)

useSeoMeta({
  title: 'Takeout, made keto',
  description: 'Chinese, Italian and Mexican takeout favourites rebuilt for keto: fried rice, orange chicken, pizza, alfredo, enchiladas and more.',
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Takeout, made keto' }]" />
    <!-- Full-bleed Chili band: the column's one colour. -->
    <div class="full-bleed bg-chili text-salt">
      <div class="mx-auto max-w-page px-5 py-14 sm:px-8 sm:py-20">
        <h1 class="max-w-4xl text-[2.5rem] leading-[1.05] font-extrabold sm:text-cover">Takeout, made keto</h1>
        <p class="mt-5 max-w-2xl font-sans text-body">
          Fried rice, orange chicken, pizza, alfredo, enchiladas and burrito bowls, rebuilt with a fraction of the carbs.
        </p>
      </div>
    </div>

    <section
      v-for="(s, i) in sections"
      :key="s.cuisine"
      :aria-labelledby="`takeout-${s.cuisine}`"
      class="mt-20"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 :id="`takeout-${s.cuisine}`" class="text-h2 font-bold">{{ cuisineByValue(s.cuisine)!.label }}</h2>
        <NuxtLink :to="`/cuisine/${s.cuisine}`" class="font-semibold text-avocado underline underline-offset-4">
          See all {{ cuisineByValue(s.cuisine)!.label }} recipes
        </NuxtLink>
      </div>
      <RecipeGrid v-if="s.recipes.length" :recipes="s.recipes" :eager="i === 0 ? 4 : 0" class="mt-10" />
      <p v-else class="mt-6 text-iron/70">No {{ cuisineByValue(s.cuisine)!.label }} recipes yet. New ones are added every morning.</p>
    </section>
  </div>
</template>
