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
    <ul class="flex min-w-0 flex-wrap gap-2">
      <li v-for="o in options" :key="o.label">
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
