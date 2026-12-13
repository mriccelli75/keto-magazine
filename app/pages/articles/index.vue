<script setup lang="ts">
const { data: articles, error } = await useArticles()
useFailOnError(error)

const lead = computed(() => articles.value?.[0] ?? null)
const rest = computed(() => articles.value?.slice(1) ?? [])

useSeoMeta({
  title: 'Articles',
  description: 'Guides and stories about cooking and eating keto.',
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Articles' }]" />
    <PageIntro title="Articles" dek="Our own guides and stories about cooking and eating keto." />

    <template v-if="lead">
      <article class="group relative mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
        <div class="aspect-[3/2] overflow-hidden bg-stone">
          <img v-if="lead.hero_image" :src="lead.hero_image" alt="" width="1200" height="800" fetchpriority="high" class="size-full object-cover">
        </div>
        <div>
          <h2 class="text-h1 font-extrabold">
            <NuxtLink :to="`/articles/${lead.slug}`" class="decoration-avocado decoration-[3px] underline-offset-[6px] group-hover:underline after:absolute after:inset-0">
              {{ lead.title }}
            </NuxtLink>
          </h2>
          <p v-if="lead.dek" class="mt-4 font-sans text-body">{{ lead.dek }}</p>
          <p v-if="lead.published_at" class="mt-4 text-meta text-iron/70">{{ formatDate(lead.published_at) }}</p>
        </div>
      </article>

      <ul v-if="rest.length" class="mt-16 divide-y divide-stone border-t border-stone">
        <li v-for="a in rest" :key="a.id" class="group relative grid gap-2 py-8 md:grid-cols-[1fr_12rem] md:gap-8">
          <div>
            <h2 class="text-h3 font-bold">
              <NuxtLink :to="`/articles/${a.slug}`" class="decoration-avocado decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0">
                {{ a.title }}
              </NuxtLink>
            </h2>
            <p v-if="a.dek" class="mt-2 max-w-prose font-sans">{{ a.dek }}</p>
          </div>
          <p v-if="a.published_at" class="text-meta text-iron/70 md:text-right">{{ formatDate(a.published_at) }}</p>
        </li>
      </ul>
    </template>

    <div v-else class="mt-12 max-w-prose border-l-4 border-yolk py-2 pl-5">
      <p class="font-display text-h3 font-bold">No articles published yet</p>
      <p class="mt-2">In the meantime, browse <NuxtLink to="/recipes" class="font-semibold text-avocado underline underline-offset-4">top-rated keto recipes</NuxtLink>.</p>
    </div>
  </div>
</template>
