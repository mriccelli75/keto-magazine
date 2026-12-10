<script setup lang="ts">
const route = useRoute()
const site = useSiteUrl()

useHead({
  htmlAttrs: { lang: 'en' },
  titleTemplate: (title) => (title ? `${title} | Keto Mag` : 'Keto Mag'),
  // Canonical without the query string, so filter and share-link variants point at one page.
  link: [{ rel: 'canonical', href: () => `${site}${route.path === '/' ? '/' : route.path.replace(/\/+$/, '')}` }],
})

// Defaults for link previews. Pages set their own title and description; articles set their image.
useSeoMeta({
  ogSiteName: 'Keto Mag',
  ogType: 'website',
  ogUrl: () => `${site}${route.path}`,
  ogImage: `${site}/og.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'Keto Mag: keto recipes with net carbs up front',
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
