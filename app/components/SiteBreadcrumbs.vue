<script setup lang="ts">
import type { Crumb } from '~/utils/breadcrumbs'

/** The trail after Home. The last item is the current page. */
const props = defineProps<{ items: Crumb[] }>()

const trail = computed<Crumb[]>(() => [{ label: 'Home', to: '/' }, ...props.items])

// Search engines show the trail in results.
const siteUrl = useSiteUrl()
useHead({
  script: [{
    key: 'breadcrumbs',
    type: 'application/ld+json',
    // Escape "<" so a closing script tag in a title cannot end this JSON-LD block.
    innerHTML: () => JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': trail.value.map((c, i) => ({
        '@type': 'ListItem',
        'position': i + 1,
        'name': c.label,
        'item': c.to ? `${siteUrl}${c.to}` : undefined,
      })),
    }).replace(/</g, '\\u003c'),
  }],
})
</script>

<template>
  <nav aria-label="Breadcrumb" class="mb-6 sm:mb-8">
    <ol class="flex flex-wrap items-baseline gap-y-1 text-meta">
      <li v-for="(c, i) in trail" :key="i" class="flex min-w-0 items-baseline">
        <span v-if="i > 0" aria-hidden="true" class="px-2 text-iron/50">/</span>
        <NuxtLink
          v-if="c.to && i < trail.length - 1"
          :to="c.to"
          class="font-semibold text-avocado decoration-2 underline-offset-4 hover:underline"
        >
          {{ c.label }}
        </NuxtLink>
        <span v-else aria-current="page" class="text-iron/75">{{ c.label }}</span>
      </li>
    </ol>
  </nav>
</template>
