<script setup lang="ts">
import { NUTRIENT_KEYS, ZERO, type Ingredient, type Nutrients } from '#shared/utils/nutrition'
import { LIMITS } from '#shared/utils/share'

/** "Add your own food": macros for one serving, from a label, for foods the search doesn't have. */
const emit = defineEmits<{
  add: [food: Extract<Ingredient, { kind: 'custom' }>]
  cancel: []
}>()

const id = useId()
const name = ref('')
const servings = ref(1)
const values = reactive<Nutrients>({ ...ZERO })
const error = ref('')
const nameInput = ref<HTMLInputElement>()

const FIELDS: { key: keyof Nutrients, label: string, unit: string }[] = [
  { key: 'carbs', label: 'Total carbs', unit: 'g' },
  { key: 'fiber', label: 'Fibre', unit: 'g' },
  { key: 'sugarAlcohols', label: 'Sugar alcohols', unit: 'g' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'kcal', label: 'Calories', unit: 'kcal' },
]

onMounted(() => nameInput.value?.focus())

function submit() {
  const n = name.value.trim().slice(0, LIMITS.name)
  if (!n) {
    error.value = 'Give the food a name.'
    nameInput.value?.focus()
    return
  }
  const perServing = { ...ZERO }
  for (const k of NUTRIENT_KEYS) {
    const v = Number(values[k])
    perServing[k] = Number.isFinite(v) ? Math.min(Math.max(v, 0), LIMITS.nutrient) : 0
  }
  const s = Number(servings.value)
  emit('add', {
    kind: 'custom', name: n, perServing,
    servings: Number.isFinite(s) && s > 0 ? Math.min(s, LIMITS.customServings) : 1,
  })
}
</script>

<template>
  <form class="mt-4 border-l-4 border-avocado bg-stone/25 p-4 sm:p-5" novalidate @submit.prevent="submit">
    <p class="font-display text-[1.125rem] font-bold">Add your own food</p>
    <p class="mt-1 font-serif text-[1rem] leading-snug text-iron/80">Copy the numbers for one serving from the nutrition label.</p>

    <div class="mt-4 grid gap-4 sm:grid-cols-[1fr_8rem]">
      <div>
        <label :for="`${id}-name`" class="mb-1 block text-meta font-semibold">Food</label>
        <input
          :id="`${id}-name`"
          ref="nameInput"
          v-model="name"
          type="text"
          :maxlength="LIMITS.name"
          placeholder="e.g. Low-carb tortilla"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? `${id}-error` : undefined"
          class="w-full border border-iron/40 bg-salt px-3 py-2 text-ui placeholder:text-iron/55"
          @input="error = ''"
        >
        <p v-if="error" :id="`${id}-error`" class="mt-1 text-meta font-semibold text-chili">{{ error }}</p>
      </div>
      <div>
        <label :for="`${id}-servings`" class="mb-1 block text-meta font-semibold">Servings used</label>
        <input :id="`${id}-servings`" v-model.number="servings" type="number" inputmode="decimal" min="0" step="any" class="w-full border border-iron/40 bg-salt px-3 py-2 text-right text-ui tabular-nums">
      </div>
    </div>

    <fieldset class="mt-4">
      <legend class="mb-2 text-meta font-semibold">Per serving</legend>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div v-for="f in FIELDS" :key="f.key">
          <label :for="`${id}-${f.key}`" class="mb-1 block text-meta">{{ f.label }} ({{ f.unit }})</label>
          <input :id="`${id}-${f.key}`" v-model.number="values[f.key]" type="number" inputmode="decimal" min="0" step="any" class="w-full border border-iron/40 bg-salt px-3 py-2 text-right text-ui tabular-nums">
        </div>
      </div>
    </fieldset>

    <div class="mt-5 flex flex-wrap gap-3">
      <button type="submit" class="bg-avocado px-4 py-2 text-ui font-semibold text-salt hover:bg-iron">Add food</button>
      <button type="button" class="px-3 py-2 text-ui font-semibold underline-offset-4 hover:underline" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>
