<script setup lang="ts">
import { formatGrams, netCarbs, type Nutrients } from '#shared/utils/nutrition'
import type { MealBuilder } from '~/composables/useMealBuilder'

/**
 * The reading: net carbs per serving as the large badge, then every total for one serving and
 * for the whole meal, and the copy-link and start-over actions.
 */
const props = defineProps<{ builder: MealBuilder }>()
const b = props.builder

const empty = computed(() => b.itemCount.value === 0)
const netEach = computed(() => (empty.value ? null : Math.round(netCarbs(b.each.value) * 10) / 10))
const many = computed(() => b.meal.value.servings > 1)

const ROWS: { label: string, value: (n: Nutrients) => string, strong?: boolean }[] = [
  { label: 'Total carbs', value: n => `${formatGrams(n.carbs)} g` },
  { label: 'Fibre', value: n => `${formatGrams(n.fiber)} g` },
  { label: 'Sugar alcohols', value: n => `${formatGrams(n.sugarAlcohols)} g` },
  { label: 'Net carbs', value: n => `${formatGrams(netCarbs(n))} g`, strong: true },
  { label: 'Protein', value: n => `${formatGrams(n.protein)} g` },
  { label: 'Fat', value: n => `${formatGrams(n.fat)} g` },
  { label: 'Calories', value: n => `${Math.round(n.kcal)}` },
]

const copied = ref<'idle' | 'copied' | 'failed'>('idle')
const manualUrl = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  clearTimeout(timer)
  if (await b.copyLink()) {
    copied.value = 'copied'
    timer = setTimeout(() => (copied.value = 'idle'), 4000)
  }
  else {
    // Clipboard blocked: show the link so it can be copied by hand.
    manualUrl.value = b.shareUrl()
    copied.value = 'failed'
  }
}

const confirming = ref(false)
function startOver() {
  if (!confirming.value) {
    confirming.value = true
    return
  }
  b.startOver()
  confirming.value = false
}
</script>

<template>
  <section id="totals" aria-labelledby="totals-title" class="scroll-mt-6">
    <h2 id="totals-title" class="font-sans text-ui font-semibold tracking-normal">{{ many ? 'Per serving' : 'Whole meal' }}</h2>
    <div class="mt-2" aria-live="polite">
      <NetCarbBadge :grams="netEach" size="lg" />
    </div>
    <p v-if="empty" class="mt-3 font-serif text-[1rem] leading-snug text-iron/80">Search for a food to start your meal.</p>
    <p v-else-if="b.loading.value" class="mt-3 text-meta text-iron/70">Loading nutrition details…</p>

    <table class="mt-6 w-full text-left tabular-nums">
      <caption class="sr-only">Nutrition totals{{ many ? ' per serving and for the whole meal' : '' }}</caption>
      <thead>
        <tr class="border-b-2 border-iron text-meta">
          <th scope="col" class="py-1.5 font-semibold"><span class="sr-only">Nutrient</span></th>
          <th v-if="many" scope="col" class="py-1.5 text-right font-semibold">Each</th>
          <th scope="col" class="py-1.5 text-right font-semibold">{{ many ? `All ${b.meal.value.servings}` : 'Total' }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in ROWS" :key="row.label" class="border-b border-stone" :class="row.strong ? 'font-bold' : ''">
          <th scope="row" class="py-2 text-ui" :class="row.strong ? 'font-bold' : 'font-normal'">{{ row.label }}</th>
          <td v-if="many" class="py-2 text-right text-ui">{{ row.value(b.each.value) }}</td>
          <td class="py-2 text-right text-ui">{{ row.value(b.total.value) }}</td>
        </tr>
      </tbody>
    </table>

    <div class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        class="bg-avocado px-4 py-2.5 text-ui font-semibold text-salt hover:bg-iron disabled:bg-stone disabled:text-iron/60"
        :disabled="empty"
        @click="copy"
      >
        Copy link to this meal
      </button>
      <button type="button" class="py-2 text-ui font-semibold underline-offset-4 hover:underline" @click="startOver" @blur="confirming = false">
        {{ confirming ? 'Clear this meal' : 'Start over' }}
      </button>
    </div>
    <p class="mt-2 min-h-[1.4em] text-meta" role="status" aria-live="polite">
      <template v-if="copied === 'copied'">Link copied. Anyone with it sees this meal.</template>
      <template v-else-if="copied === 'failed'">Your browser blocked copying. Copy the link below instead.</template>
      <template v-else-if="confirming">Press again to clear every part and food.</template>
    </p>
    <div v-if="copied === 'failed'">
      <label for="share-url" class="sr-only">Link to this meal</label>
      <input id="share-url" readonly :value="manualUrl" class="w-full border border-iron/40 bg-salt px-2 py-1.5 text-meta" @focus="($event.target as HTMLInputElement).select()">
    </div>
  </section>
</template>
