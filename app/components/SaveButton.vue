<script setup lang="ts">
/**
 * Save or unsave a recipe in this browser's saved list.
 * card: a square bookmark on the photo's corner (icon only, named after the recipe).
 * page: a labelled button for the recipe page.
 */
const props = withDefaults(defineProps<{
  recipeId: string
  title: string
  variant?: 'card' | 'page'
}>(), { variant: 'card' })

const saved = useSavedRecipes()
const on = computed(() => saved.isSaved(props.recipeId))
</script>

<template>
  <button
    v-if="variant === 'card'"
    type="button"
    class="grid size-11 place-items-center"
    :class="on ? 'bg-avocado text-salt hover:bg-iron' : 'bg-salt text-iron hover:bg-stone'"
    :aria-label="`Save ${title}`"
    :aria-pressed="on"
    @click="saved.toggle(recipeId)"
  >
    <Icon :name="on ? 'heroicons:bookmark-20-solid' : 'heroicons:bookmark'" class="size-6" />
  </button>

  <button
    v-else
    type="button"
    class="inline-flex items-center gap-2 border-2 px-5 py-3 text-ui font-bold"
    :class="on ? 'border-avocado bg-avocado/10 text-avocado hover:bg-avocado/20' : 'border-iron text-iron hover:bg-stone/60'"
    :aria-pressed="on"
    @click="saved.toggle(recipeId)"
  >
    <Icon :name="on ? 'heroicons:bookmark-20-solid' : 'heroicons:bookmark'" class="size-5 shrink-0" />
    {{ on ? 'Saved' : 'Save recipe' }}
  </button>
</template>
