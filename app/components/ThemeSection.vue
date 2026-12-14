<script setup lang="ts">
/** One section of the /theme page: heading and note on the left, live specimens on the right. */
defineProps<{
  id: string
  title: string
  note?: string
}>()
</script>

<template>
  <section :id="id" :aria-labelledby="`${id}-heading`" class="grid gap-6 border-t-2 border-iron pt-6 lg:grid-cols-[16rem_1fr] lg:gap-12">
    <div>
      <h2 :id="`${id}-heading`" class="text-h3 font-bold">{{ title }}</h2>
      <p v-if="note" class="mt-2 max-w-prose text-meta text-iron/70">{{ note }}</p>
    </div>
    <div class="min-w-0">
      <slot />
    </div>
  </section>
</template>
