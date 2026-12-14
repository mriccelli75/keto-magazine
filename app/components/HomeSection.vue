<script setup lang="ts">
/**
 * A plain home-page section. With `paper`, it becomes an edge-to-edge band with the paper-grain
 * texture, and its content sits in the page container. Attributes (aria-labelledby, margins) go on
 * the <section>.
 */
defineProps<{ paper?: boolean }>()
</script>

<template>
  <section :class="paper && 'full-bleed bg-paper'">
    <div :class="paper && 'mx-auto max-w-page px-5 py-16 sm:px-8 sm:py-20'">
      <slot />
    </div>
  </section>
</template>
