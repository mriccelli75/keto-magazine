<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

defineProps<{
  label: string
  options: { label: string, to: RouteLocationRaw, active: boolean }[]
}>()
</script>

<template>
  <div class="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-4">
    <h2 class="w-24 shrink-0 font-sans text-meta font-semibold tracking-normal text-iron/70">{{ label }}</h2>
    <!-- One scrolling row on small screens; wraps on wider ones. -->
    <ul class="-mx-5 flex scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
      <li v-for="o in options" :key="o.label" class="shrink-0">
        <NuxtLink
          :to="o.to"
          :aria-current="o.active ? 'true' : undefined"
          class="block border px-3 py-1.5 text-ui font-semibold whitespace-nowrap"
          :class="o.active ? 'border-iron bg-iron text-salt' : 'border-stone hover:border-iron'"
        >
          {{ o.label }}
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
