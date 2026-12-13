<script setup lang="ts">
import { netCarbs } from '#shared/utils/nutrition'
import { LIMITS } from '#shared/utils/share'

const builder = useMealBuilder()
const { meal, each, itemCount, canAddPart, restoredFromLink } = builder

const netEach = computed(() => (itemCount.value === 0 ? null : Math.round(netCarbs(each.value) * 10) / 10))

function onServings(e: Event) {
  builder.setServings(Number((e.target as HTMLInputElement).value))
}

// Room under the footer for the fixed reading bar on phones.
useHead({ bodyAttrs: { class: 'pb-16 lg:pb-0' } })

useSeoMeta({
  title: 'Keto carb calculator',
  description: 'Build a meal from real foods, split it into parts like crust, sauce and toppings, and see the net carbs per serving.',
})
</script>

<template>
  <div>
    <SiteBreadcrumbs :items="[{ label: 'Calculator' }]" />
    <PageIntro
      title="Carb calculator"
      dek="Build a meal from real foods, split it into parts, and see the net carbs in each serving."
    />

    <p v-if="restoredFromLink" class="mt-6 border-l-4 border-avocado pl-4 text-ui" role="status">
      This is a meal someone shared with you. Changes you make are saved in this browser only.
    </p>

    <div class="mt-10 grid grid-cols-1 gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-3 border-y border-stone py-4">
          <label for="servings" class="text-ui font-semibold">Makes</label>
          <input
            id="servings"
            type="number"
            inputmode="numeric"
            min="1"
            :max="LIMITS.servings"
            step="1"
            :value="meal.servings"
            class="w-20 border border-iron/40 bg-salt px-2 py-1.5 text-right text-ui tabular-nums"
            @change="onServings"
          >
          <span class="text-ui font-semibold">{{ meal.servings === 1 ? 'serving' : 'servings' }}</span>
        </div>

        <div class="mt-8 space-y-12">
          <MealPartSection v-for="(part, i) in meal.parts" :key="i" :builder="builder" :index="i" />
        </div>

        <button
          v-if="canAddPart"
          type="button"
          class="mt-10 border border-iron px-4 py-2.5 text-ui font-semibold hover:bg-iron hover:text-salt"
          @click="builder.addPart()"
        >
          Add a part
        </button>
        <p class="mt-2 max-w-xl text-meta text-iron/70">Split a dish into parts, such as crust, sauce and toppings, to see where the carbs come from.</p>
      </div>

      <aside class="lg:sticky lg:top-24 lg:self-start">
        <MealTotals :builder="builder" />
      </aside>
    </div>

    <div class="mt-16 max-w-2xl space-y-3 border-t border-stone pt-6 font-sans text-[1rem] leading-relaxed text-iron/80">
      <p>Net carbs are total carbs minus fibre and sugar alcohols. The numbers are estimates: real foods vary, so check labels for anything you eat often.</p>
      <p>
        Nutrition data:
        <a href="https://fdc.nal.usda.gov/" class="text-avocado underline underline-offset-4 hover:text-iron">USDA FoodData Central</a>.
        Values are per 100 g, scaled to the amount you enter.
      </p>
    </div>

    <!-- Phones: the reading stays in view while you add foods. -->
    <div class="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-iron bg-salt px-5 py-2.5 lg:hidden">
      <div class="flex items-center gap-3">
        <NetCarbBadge :grams="netEach" size="sm" />
        <span class="text-meta font-semibold leading-tight">net carbs<br>{{ meal.servings > 1 ? 'per serving' : 'in this meal' }}</span>
      </div>
      <a href="#totals" class="px-2 py-2 text-ui font-semibold underline underline-offset-4">See totals</a>
    </div>
  </div>
</template>
