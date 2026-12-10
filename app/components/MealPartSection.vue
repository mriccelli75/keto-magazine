<script setup lang="ts">
import { formatGrams, netCarbs, type FoodHit, type Ingredient } from '#shared/utils/nutrition'
import type { MealBuilder } from '~/composables/useMealBuilder'

/** One named part of the meal ("Crust", "Toppings"): its foods, a search box and a subtotal. */
const props = defineProps<{
  builder: MealBuilder
  index: number
}>()

const id = useId()
const adding = ref(false)
const b = props.builder
const part = computed(() => b.meal.value.parts[props.index]!)
const title = computed(() => part.value.name.trim() || `Part ${props.index + 1}`)
const subtotal = computed(() => b.partTotals.value[props.index])

function onPick(hit: FoodHit) {
  void b.addFood(props.index, hit)
}

function onCustom(food: Extract<Ingredient, { kind: 'custom' }>) {
  b.addCustom(props.index, food)
  adding.value = false
}

function onAmount(itemIndex: number, grams: number, measure: string | null) {
  const item = part.value.items[itemIndex]
  if (item?.kind === 'fdc') {
    item.grams = grams
    item.measure = measure
  }
}

function onServings(itemIndex: number, servings: number) {
  const item = part.value.items[itemIndex]
  if (item?.kind === 'custom') item.servings = servings
}

const itemKey = (item: Ingredient, i: number) => (item.kind === 'fdc' ? `${i}-${item.fdcId}` : `${i}-c-${item.name}`)
</script>

<template>
  <section :aria-labelledby="`${id}-title`" class="border-t-2 border-iron pt-5">
    <div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div class="min-w-0 flex-1">
        <h2 :id="`${id}-title`" class="sr-only">{{ title }}</h2>
        <label :for="`${id}-name`" class="mb-1 block text-meta font-semibold text-iron/70">Part name</label>
        <input
          :id="`${id}-name`"
          v-model="part.name"
          type="text"
          maxlength="40"
          :placeholder="`Part ${index + 1}, e.g. Crust`"
          class="w-full border-b border-dashed border-iron/40 bg-transparent pb-1 font-display text-h3 font-extrabold tracking-[-0.025em] placeholder:font-bold placeholder:text-iron/45 hover:border-iron focus:border-solid"
        >
      </div>
      <button
        v-if="b.meal.value.parts.length > 1"
        type="button"
        class="px-2 py-1 text-ui font-semibold text-iron/70 underline-offset-4 hover:text-iron hover:underline"
        @click="b.removePart(index)"
      >
        Remove {{ title }}
      </button>
    </div>

    <ul v-if="part.items.length" class="mt-2">
      <IngredientRow
        v-for="(item, i) in part.items"
        :key="itemKey(item, i)"
        :item="item"
        :food="item.kind === 'fdc' ? b.foods.value.get(item.fdcId) : undefined"
        :failed="item.kind === 'fdc' && b.failed.value.has(item.fdcId)"
        :nutrients="b.itemNutrients(item)"
        @amount="(g, m) => onAmount(i, g, m)"
        @servings="s => onServings(i, s)"
        @remove="b.removeItem(index, i)"
        @retry="item.kind === 'fdc' && b.retryFood(item.fdcId)"
      />
    </ul>

    <p v-if="part.items.length && subtotal" class="flex justify-between gap-4 py-3 font-display text-ui font-bold tabular-nums">
      <span>{{ title }}</span>
      <span>{{ formatGrams(netCarbs(subtotal)) }} g net carbs</span>
    </p>

    <div class="mt-4">
      <FoodSearch :label="`Add a food to ${title}`" :disabled="!b.canAddItem.value" @pick="onPick" />
      <p v-if="!b.canAddItem.value" class="text-meta text-iron/70">This meal has the most foods it can hold (30).</p>
      <button
        v-if="!adding && b.canAddItem.value"
        type="button"
        class="text-ui font-semibold text-avocado underline underline-offset-4 hover:text-iron"
        @click="adding = true"
      >
        Add your own food
      </button>
      <CustomFoodForm v-if="adding" @add="onCustom" @cancel="adding = false" />
    </div>
  </section>
</template>
