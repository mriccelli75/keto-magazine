<script setup lang="ts">
const { data: collections, error } = await useCollectionList()
useFailOnError(error)

useSeoMeta({
  title: 'Collections',
  description: 'Our roundups of the best keto recipes for one dish or craving, with a note on why each one made the list.',
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Collections' }]" />
    <PageIntro title="Collections" dek="Our roundups of the best keto recipes for one dish or craving, with a note on why each one made the list." />

    <CollectionGrid v-if="collections?.length" :collections="collections" heading-level="h2" :eager="3" class="mt-14" />

    <div v-else class="mt-12 max-w-prose border-l-4 border-yolk py-2 pl-5">
      <p class="font-display text-h3 font-bold">No collections published yet</p>
      <p class="mt-2">In the meantime, browse <NuxtLink to="/recipes" class="font-semibold text-avocado underline underline-offset-4">top-rated keto recipes</NuxtLink>.</p>
    </div>
  </div>
</template>
