<script setup lang="ts">
import {
  GRAMS_PER_OUNCE, formatGrams, netCarbs, type Food, type Ingredient, type Nutrients,
} from '#shared/utils/nutrition'
import { LIMITS } from '#shared/utils/share'
import { OUNCES } from '~/composables/useMealBuilder'

/** One food in a meal part: name, amount and unit, its net carbs and the other macros. */
const props = defineProps<{
  item: Ingredient
  food?: Food
  failed: boolean
  nutrients: Nutrients | null
}>()
const emit = defineEmits<{
  amount: [grams: number, measure: string | null]
  servings: [servings: number]
  remove: []
  retry: []
}>()

const id = useId()
const GRAMS = 'g'

const name = computed(() => {
  if (props.item.kind === 'custom') return props.item.name
  if (props.food) return props.food.name
  return props.failed ? 'Food details missing' : 'Loading food…'
})
const brand = computed(() => (props.item.kind === 'fdc' ? props.food?.brand ?? null : 'Your own food'))

function gramsPer(unit: string | null): number {
  if (unit === null) return 1
  if (unit === OUNCES) return GRAMS_PER_OUNCE
  return props.food?.measures.find(m => m.label === unit)?.grams ?? 1
}

const unit = computed(() => (props.item.kind === 'fdc' ? props.item.measure : null))
const amount = computed(() => {
  if (props.item.kind === 'custom') return props.item.servings
  return Math.round((props.item.grams / gramsPer(unit.value)) * 100) / 100
})

function onAmount(e: Event) {
  const v = Number.parseFloat((e.target as HTMLInputElement).value)
  if (!Number.isFinite(v) || v < 0) return
  if (props.item.kind === 'custom') emit('servings', Math.min(v, 50))
  else emit('amount', Math.min(v * gramsPer(unit.value), LIMITS.grams), unit.value)
}

function onUnit(e: Event) {
  if (props.item.kind !== 'fdc') return
  const raw = (e.target as HTMLSelectElement).value
  const next = raw === GRAMS ? null : raw
  // Grams and ounces keep the same weight; a household measure starts at one of it.
  if (next === null || next === OUNCES) emit('amount', props.item.grams, next)
  else emit('amount', gramsPer(next), next)
}

const net = computed(() => (props.nutrients ? formatGrams(netCarbs(props.nutrients)) : null))
</script>

<template>
  <li class="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 border-b border-stone py-4 sm:grid-cols-[1fr_auto_5.5rem_auto]">
    <div class="min-w-0">
      <p :id="`${id}-name`" class="font-display text-[1.125rem] leading-tight font-bold">{{ name }}</p>
      <p v-if="brand" class="text-meta text-iron/70">{{ brand }}</p>
      <p v-if="failed" class="mt-1 text-meta text-chili">
        <span class="font-semibold">The USDA lookup didn’t answer.</span>
        <button type="button" class="ml-1 font-semibold text-iron underline underline-offset-4" @click="emit('retry')">Try again</button>
      </p>
      <p v-else-if="nutrients" class="mt-1 flex flex-wrap gap-x-4 text-meta text-iron/70 tabular-nums">
        <span>Protein {{ formatGrams(nutrients.protein) }} g</span>
        <span>Fibre {{ formatGrams(nutrients.fiber) }} g</span>
        <span>Fat {{ formatGrams(nutrients.fat) }} g</span>
        <span>{{ Math.round(nutrients.kcal) }} kcal</span>
      </p>
    </div>

    <div class="flex items-center gap-2">
      <label :for="`${id}-amount`" class="sr-only">Amount of {{ name }}</label>
      <input
        :id="`${id}-amount`"
        type="number"
        inputmode="decimal"
        min="0"
        step="any"
        :value="amount"
        class="w-20 border border-iron/40 bg-salt px-2 py-1.5 text-right text-ui tabular-nums"
        @change="onAmount"
      >
      <template v-if="item.kind === 'fdc'">
        <label :for="`${id}-unit`" class="sr-only">Unit for {{ name }}</label>
        <select
          :id="`${id}-unit`"
          :value="unit ?? GRAMS"
          class="max-w-40 border border-iron/40 bg-salt px-2 py-1.5 text-ui"
          @change="onUnit"
        >
          <option :value="GRAMS">g</option>
          <option :value="OUNCES">oz</option>
          <option v-for="m in food?.measures ?? []" :key="m.label" :value="m.label">{{ m.label }} ({{ formatGrams(m.grams) }} g)</option>
        </select>
      </template>
      <span v-else class="text-ui">{{ amount === 1 ? 'serving' : 'servings' }}</span>
    </div>

    <p class="self-center text-right font-display text-[1.125rem] font-bold tabular-nums sm:self-start sm:pt-1.5">
      <template v-if="net !== null">{{ net }} g<span class="block text-meta font-semibold text-iron/70">net carbs</span></template>
      <span v-else class="text-iron/70">–</span>
    </p>

    <button
      type="button"
      class="col-start-2 row-start-1 -mt-1 -mr-2 justify-self-end px-2 py-1 text-ui font-semibold text-iron/70 underline-offset-4 hover:text-iron hover:underline sm:col-start-4"
      :aria-describedby="`${id}-name`"
      @click="emit('remove')"
    >
      Remove
    </button>
  </li>
</template>
