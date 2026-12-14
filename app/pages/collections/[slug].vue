<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))
const { data: collection, error } = await useCollection(slug)
// A failed load shows the error page; only a missing collection is a 404.
useFailOnError(error)

if (!collection.value) {
  throw createError({ statusCode: 404, statusMessage: 'Collection not found', fatal: true })
}

const { data: others } = await useCollectionList({ limit: 4, key: 'collections:others' })

const c = computed(() => collection.value!)
// Our own writing, rendered with raw HTML disabled (see utils/markdown.ts).
const intro = computed(() => (c.value.intro_md ? renderMarkdown(c.value.intro_md) : ''))
const more = computed(() => (others.value ?? []).filter(o => o.id !== c.value.id).slice(0, 3))
const count = computed(() => c.value.entries.length)

const siteUrl = useSiteUrl()
useSeoMeta({
  title: () => c.value.title,
  description: () => c.value.dek ?? `${count.value} keto recipes picked by Keto Mag, with net carbs on every one.`,
  ogImage: () => c.value.entries[0]?.recipe.image_url ?? undefined,
})
// An ItemList pointing at the cooks' own pages: the recipes are theirs, the list is ours.
useHead({
  script: [{
    type: 'application/ld+json',
    // Escape "<" so a closing script tag in a title cannot end this JSON-LD block.
    innerHTML: () => JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      'name': c.value.title,
      'url': `${siteUrl}/collections/${c.value.slug}`,
      'itemListOrder': c.value.ranked ? 'https://schema.org/ItemListOrderAscending' : 'https://schema.org/ItemListUnordered',
      'itemListElement': c.value.entries.map((e, i) => ({
        '@type': 'ListItem',
        'position': i + 1,
        'name': e.recipe.title,
        'url': safeExternalUrl(e.recipe.url) ?? `${siteUrl}/recipes/r/${e.recipe.slug}`,
      })),
    }).replace(/</g, '\\u003c'),
  }],
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Collections', to: '/collections' }, { label: c.title }]" />

    <header class="max-w-4xl">
      <h1 class="text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.015em] sm:text-[3.75rem]">{{ c.title }}</h1>
      <p v-if="c.dek" class="mt-5 max-w-measure font-sans text-[1.3125rem] leading-snug">{{ c.dek }}</p>
      <p class="mt-5 flex flex-wrap gap-x-4 text-meta text-iron/70">
        <span>{{ count }} {{ count === 1 ? 'recipe' : 'recipes' }}</span>
        <span v-if="c.updated_at">Updated {{ formatDate(c.updated_at) }}</span>
      </p>
    </header>

    <div v-if="intro" class="prose prose-lg mt-10 max-w-measure" v-html="intro" />

    <component :is="c.ranked ? 'ol' : 'ul'" class="mt-14" :aria-label="c.ranked ? `${c.title}, in ranked order` : c.title">
      <CollectionEntry
        v-for="(e, i) in c.entries"
        :key="e.recipe.id"
        :entry="e"
        :rank="c.ranked ? i + 1 : undefined"
        :eager="i < 2"
      />
    </component>

    <p class="max-w-measure border-t border-stone pt-6 text-meta text-iron/70">
      The ingredients and method for each recipe are on the cook's own site. We link to the original so they get the visit.
    </p>

    <section v-if="more.length" aria-labelledby="more-collections" class="mt-24">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="more-collections" class="text-h2 font-bold">More collections</h2>
        <NuxtLink to="/collections" class="font-semibold text-avocado underline underline-offset-4">See all collections</NuxtLink>
      </div>
      <CollectionGrid :collections="more" class="mt-10" />
    </section>
  </div>
</template>
