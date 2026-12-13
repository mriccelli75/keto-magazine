<script setup lang="ts">
const route = useRoute()
const { data: article, error } = await useArticle(() => String(route.params.slug))
// A failed load shows the error page; only a missing article is a 404.
useFailOnError(error)

if (!article.value) {
  throw createError({ statusCode: 404, statusMessage: 'Article not found', fatal: true })
}

const a = computed(() => article.value!)
// Our own content, rendered with raw HTML disabled (see utils/markdown.ts).
const body = computed(() => renderMarkdown(a.value.body_md))

useSeoMeta({
  title: () => a.value.title,
  description: () => a.value.dek ?? undefined,
  ogType: 'article',
  ogImage: () => a.value.hero_image ?? undefined,
})

useHead({
  script: [{
    type: 'application/ld+json',
    // Escape "<" so a closing script tag in a title cannot end this JSON-LD block.
    innerHTML: () => JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Article',
      'headline': a.value.title,
      'description': a.value.dek ?? undefined,
      'image': a.value.hero_image ?? undefined,
      'datePublished': a.value.published_at ?? undefined,
    }).replace(/</g, '\\u003c'),
  }],
})
</script>

<template>
  <article>
    <SiteBreadcrumbs :items="[{ label: 'Articles', to: '/articles' }, { label: a.title }]" />
    <header class="max-w-4xl">
      <h1 class="text-[2.25rem] leading-[1.1] font-extrabold sm:text-h1 lg:text-[3.75rem]">{{ a.title }}</h1>
      <p v-if="a.dek" class="mt-5 max-w-measure font-sans text-[1.375rem] leading-snug">{{ a.dek }}</p>
      <p v-if="a.published_at" class="mt-5 text-meta text-iron/70">{{ formatDate(a.published_at) }}</p>
    </header>

    <div v-if="a.hero_image" class="mt-10 aspect-[3/2] overflow-hidden bg-stone">
      <img :src="a.hero_image" alt="" width="1600" height="1067" fetchpriority="high" class="size-full object-cover">
    </div>

    <!-- eslint-disable-next-line vue/no-v-html -- our own Markdown, rendered with raw HTML disabled -->
    <div class="article-body prose prose-lg mt-12 max-w-measure font-sans" v-html="body" />
  </article>
</template>

<style scoped>
/* Typography plugin, tuned to the tokens: Bricolage body, Merriweather headings, Avocado links. */
.article-body {
  --tw-prose-body: var(--color-iron);
  --tw-prose-headings: var(--color-iron);
  --tw-prose-links: var(--color-avocado);
  --tw-prose-bold: var(--color-iron);
  --tw-prose-quotes: var(--color-iron);
  --tw-prose-quote-borders: var(--color-yolk);
  --tw-prose-bullets: var(--color-avocado);
  --tw-prose-counters: var(--color-avocado);
  --tw-prose-hr: var(--color-stone);
  font-size: var(--text-body);
  line-height: var(--text-body--line-height);
}

.article-body :deep(:where(h2, h3, h4)) {
  font-family: var(--font-display);
  letter-spacing: var(--tracking-display);
}
</style>
