<script setup lang="ts">
/**
 * The signature element: net carbs as a large Yolk numeral.
 * sm: inline lists (cover meal list). md: recipe cards. lg: featured story and recipe page.
 */
const props = withDefaults(defineProps<{
  grams: number | null
  size?: 'sm' | 'md' | 'lg'
}>(), { size: 'md' })

const display = computed(() => {
  if (props.grams === null) return null  // unknown: shown as a dash on Stone
  // 2.75 -> "2.8", 4.0 -> "4"
  return Number.isInteger(props.grams) ? String(props.grams) : props.grams.toFixed(1)
})

const sizes = {
  sm: { box: 'min-w-10 px-1.5 py-1', num: 'text-xl', label: 'text-[0.6875rem]' },
  md: { box: 'min-w-16 px-2.5 pt-1.5 pb-2', num: 'text-[2.5rem]', label: 'text-xs' },
  lg: { box: 'min-w-24 px-3.5 pt-2 pb-3', num: 'text-[4rem]', label: 'text-sm' },
} as const
</script>

<template>
  <div
    class="inline-flex flex-col items-start text-iron"
    :class="[sizes[size].box, display ? 'bg-yolk' : 'bg-stone']"
  >
    <span class="sr-only">{{ display ? `${display} grams net carbs` : 'Net carbs not listed' }}</span>
    <span aria-hidden="true" class="font-display font-extrabold leading-none tracking-[-0.04em] tabular-nums" :class="sizes[size].num">{{ display ? `${display}g` : '–' }}</span>
    <span v-if="size !== 'sm'" aria-hidden="true" class="mt-1 font-sans font-semibold leading-none" :class="sizes[size].label">net carbs</span>
  </div>
</template>
