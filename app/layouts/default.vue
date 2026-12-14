<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:bg-iron focus:px-4 focus:py-2 focus:text-salt"
    >
      Skip to content
    </a>
    <SiteHeader />
    <main id="main" class="mx-auto w-full max-w-page flex-1 px-5 sm:px-8" :class="route.meta.flushFooter ? '' : 'pb-24'">
      <slot />
    </main>
    <SiteFooter />
  </div>
</template>
