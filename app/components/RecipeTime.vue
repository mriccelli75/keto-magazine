<script setup lang="ts">
/**
 * A recipe's total time as a small bold line under its title: "45 min", or "No time listed" when
 * the source gave none. `inverse` is for Salt text on a Chili or Avocado band.
 */
const props = defineProps<{ minutes: number | null, inverse?: boolean }>()

const time = computed(() => formatMinutes(props.minutes))
</script>

<template>
  <p
    class="inline-flex items-center gap-1 text-meta font-bold"
    :class="inverse ? 'text-salt' : time ? 'text-iron' : 'text-iron/70'"
  >
    <Icon name="heroicons:clock-16-solid" class="size-4 shrink-0" aria-hidden="true" />
    <span><span class="sr-only">Total time: </span>{{ time ?? 'No time listed' }}</span>
  </p>
</template>
