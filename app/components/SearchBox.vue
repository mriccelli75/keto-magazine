<script setup lang="ts">
import { cleanSearchQuery, SEARCH_MAX_LENGTH } from '#shared/utils/search'

/**
 * The big search field used in the search panel and on the results page: the input, an
 * x that clears it, and a Search button. A plain GET form to /search, so it works before
 * JavaScript loads; with JavaScript the parent handles `submit`.
 */
const model = defineModel<string>({ required: true })
const props = defineProps<{
  /** Visible label above the field. */
  label: string
}>()
const emit = defineEmits<{
  submit: [q: string]
  clear: []
  /** ArrowDown in the field: the panel moves focus into its suggestions. */
  down: []
}>()

const id = useId()
const input = ref<HTMLInputElement | null>(null)

function onSubmit() {
  const q = cleanSearchQuery(model.value)
  if (!q) {
    input.value?.focus()
    return
  }
  emit('submit', q)
}

function clear() {
  model.value = ''
  emit('clear')
  input.value?.focus()
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    emit('down')
  }
}

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <form role="search" action="/search" method="get" @submit.prevent="onSubmit">
    <label :for="id" class="block text-meta font-semibold text-iron/70">{{ props.label }}</label>
    <div class="mt-2 flex items-end gap-2 border-b-[3px] border-avocado sm:gap-3">
      <input
        :id="id"
        ref="input"
        v-model="model"
        type="search"
        name="q"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="search"
        :maxlength="SEARCH_MAX_LENGTH"
        placeholder="e.g. pizza crust"
        class="min-w-0 flex-1 appearance-none bg-transparent pb-3 font-display text-[1.75rem] leading-tight font-extrabold tracking-display placeholder:font-bold placeholder:text-iron/60 sm:text-h1 [&::-webkit-search-cancel-button]:appearance-none"
        @keydown="onKeydown"
      >
      <button
        v-if="model"
        type="button"
        class="mb-2.5 grid size-11 shrink-0 place-items-center text-iron/70 hover:text-iron"
        aria-label="Clear search"
        @click="clear"
      >
        <Icon name="heroicons:x-mark-20-solid" class="size-7" />
      </button>
      <button
        type="submit"
        class="mb-3 shrink-0 bg-avocado px-4 py-2.5 text-ui font-semibold text-salt hover:bg-iron sm:px-5"
      >
        Search
      </button>
    </div>
  </form>
</template>
