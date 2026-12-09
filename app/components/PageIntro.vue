<script setup lang="ts">
defineProps<{
  title: string
  dek?: string
}>()
</script>

<template>
  <div class="max-w-3xl">
    <h1 class="text-[2.5rem] leading-[1.05] font-extrabold sm:text-h1">{{ title }}</h1>
    <p v-if="dek" class="mt-4 font-serif text-[1.1875rem] leading-relaxed">{{ dek }}</p>
    <slot />
  </div>
</template>
