<script setup lang="ts">
defineProps<{
  title: string
  dek?: string
}>()
</script>

<template>
  <div class="max-w-3xl">
    <h1 class="text-[2.25rem] leading-[1.1] font-extrabold sm:text-h1">{{ title }}</h1>
    <p v-if="dek" class="mt-4 font-sans text-[1.1875rem] leading-relaxed">{{ dek }}</p>
    <slot />
  </div>
</template>
