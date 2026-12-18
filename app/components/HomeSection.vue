<script setup lang="ts">
/**
 * One home-page section: an edge-to-edge band whose content sits in the page container. Sections
 * are spaced by their own top and bottom padding, never by margins, so bands meet with no gap.
 * Pass `band` for a solid colour band (with the colour, e.g. bg-chili, as a class); plain sections
 * stay on Salt, and two plain sections in a row are split by a Stone rule inside the container.
 * Other attributes (aria-labelledby, the band colour) go on the <section>.
 */
defineProps<{ band?: boolean }>()
</script>

<template>
  <section class="home-section full-bleed" :class="{ 'is-plain': !band }">
    <div class="mx-auto max-w-page px-5 sm:px-8">
      <div class="home-section__inner py-12 sm:py-16">
        <slot />
      </div>
    </div>
  </section>
</template>

<style scoped>
.home-section.is-plain + .home-section.is-plain .home-section__inner {
  border-top: 1px solid var(--color-stone);
}
</style>
