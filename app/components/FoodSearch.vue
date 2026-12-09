<script setup lang="ts">
import type { FoodHit } from '#shared/utils/nutrition'

/**
 * Search box with suggestions (ARIA 1.2 combobox). Arrow keys move through the list, Enter picks,
 * Escape closes. Basic foods are listed before branded products.
 */
const props = defineProps<{
  label: string
  disabled?: boolean
}>()
const emit = defineEmits<{ pick: [hit: FoodHit] }>()

const id = useId()
const query = ref('')
const open = ref(false)
const active = ref(-1)
const input = ref<HTMLInputElement>()
const { basic, branded, status } = useFoodSearch(query)

const options = computed(() => [...basic.value, ...branded.value])
const optionId = (i: number) => `${id}-opt-${i}`

watch(options, () => {
  active.value = -1
})

const message = computed(() => {
  if (query.value.trim().length < 2) return ''
  if (status.value === 'loading') return 'Searching…'
  if (status.value === 'error') return 'Food search isn’t working right now. Try again in a minute, or add your own food.'
  if (status.value === 'done' && options.value.length === 0) return `No foods match “${query.value.trim()}”. Try one simple word, like “cheese”.`
  if (status.value === 'done') return `${options.value.length} foods found. Use the arrow keys to choose.`
  return ''
})

function pick(hit: FoodHit) {
  emit('pick', hit)
  query.value = ''
  open.value = false
  input.value?.focus()
}

function onKeydown(e: KeyboardEvent) {
  const n = options.value.length
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    open.value = true
    if (n) active.value = (active.value + 1) % n
  }
  else if (e.key === 'ArrowUp') {
    e.preventDefault()
    open.value = true
    if (n) active.value = active.value <= 0 ? n - 1 : active.value - 1
  }
  else if (e.key === 'Enter' && open.value && active.value >= 0) {
    e.preventDefault()
    pick(options.value[active.value]!)
  }
  else if (e.key === 'Escape') {
    if (open.value) open.value = false
    else query.value = ''
  }
}

watch(active, (i) => {
  if (i >= 0 && import.meta.client) document.getElementById(optionId(i))?.scrollIntoView({ block: 'nearest' })
})

const showList = computed(() => open.value && options.value.length > 0)
</script>

<template>
  <div class="relative">
    <label :for="`${id}-input`" class="mb-1.5 block text-meta font-semibold text-iron/70">{{ props.label }}</label>
    <input
      :id="`${id}-input`"
      ref="input"
      v-model="query"
      type="text"
      role="combobox"
      autocomplete="off"
      spellcheck="false"
      enterkeyhint="search"
      maxlength="80"
      placeholder="Search foods, e.g. mozzarella"
      :disabled="disabled"
      aria-autocomplete="list"
      :aria-expanded="showList"
      :aria-controls="`${id}-list`"
      :aria-activedescendant="showList && active >= 0 ? optionId(active) : undefined"
      class="w-full border border-iron/40 bg-salt px-3 py-2.5 text-ui placeholder:text-iron/55 disabled:bg-stone/40"
      @input="open = true"
      @focus="open = true"
      @keydown="onKeydown"
      @blur="open = false"
    >

    <!-- mousedown.prevent keeps focus in the input, so a click doesn't close the list first. -->
    <ul
      v-show="showList"
      :id="`${id}-list`"
      role="listbox"
      :aria-label="`Foods matching ${query}`"
      class="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto border border-iron bg-salt"
      @mousedown.prevent
    >
      <li v-if="basic.length" role="presentation" class="px-3 pt-3 pb-1 text-meta font-semibold text-iron/70">Basic foods</li>
      <li
        v-for="(hit, i) in basic"
        :id="optionId(i)"
        :key="hit.fdcId"
        role="option"
        :aria-selected="active === i"
        class="cursor-pointer px-3 py-2 text-ui"
        :class="active === i ? 'bg-iron text-salt' : 'hover:bg-stone/50'"
        @click="pick(hit)"
        @mousemove="active = i"
      >
        {{ hit.name }}
      </li>
      <li v-if="branded.length" role="presentation" class="border-t border-stone px-3 pt-3 pb-1 text-meta font-semibold text-iron/70">Brands</li>
      <li
        v-for="(hit, j) in branded"
        :id="optionId(basic.length + j)"
        :key="hit.fdcId"
        role="option"
        :aria-selected="active === basic.length + j"
        class="cursor-pointer px-3 py-2 text-ui"
        :class="active === basic.length + j ? 'bg-iron text-salt' : 'hover:bg-stone/50'"
        @click="pick(hit)"
        @mousemove="active = basic.length + j"
      >
        {{ hit.name }}<span v-if="hit.brand" class="block text-meta opacity-75">{{ hit.brand }}</span>
      </li>
    </ul>

    <p class="mt-1.5 min-h-[1.4em] text-meta text-iron/70" role="status" aria-live="polite">{{ message }}</p>
  </div>
</template>
