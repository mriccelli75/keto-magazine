<script setup lang="ts">
/**
 * One home-page section: an edge-to-edge band whose content sits in the page container. Sections
 * are spaced by their own top and bottom padding, never by margins, so bands meet with no gap.
 * `grain` gives the band the wood-grain texture. Other attributes (aria-labelledby, a solid
 * background such as bg-chili) go on the <section>.
 */
defineProps<{ grain?: boolean }>()
</script>

<template>
  <section class="full-bleed" :class="grain && 'bg-grain'">
    <div class="mx-auto max-w-page px-5 py-12 sm:px-8 sm:py-16">
      <slot />
    </div>
  </section>
</template>
