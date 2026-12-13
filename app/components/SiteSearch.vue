<script setup lang="ts">
import { cleanSearchQuery, SEARCH_MAX_LENGTH } from '#shared/utils/search'

/**
 * The search field in the header and in the phone menu. A plain GET form to /search, so it
 * works before JavaScript loads. With JavaScript it navigates in the app instead.
 * In the header, pressing "/" anywhere on the page focuses the field.
 */
const props = withDefaults(defineProps<{
  /** header: on Salt, ink lines. sheet: on the Avocado phone menu, Salt lines. */
  tone?: 'header' | 'sheet'
  /** Listen for the "/" shortcut. Only one field on the page should. */
  shortcut?: boolean
}>(), { tone: 'header', shortcut: false })

const emit = defineEmits<{ search: [q: string] }>()

const id = useId()
const route = useRoute()
const input = ref<HTMLInputElement | null>(null)
const q = ref('')

// Show the current search while on the results page; clear it elsewhere.
watch(() => route.path === '/search' ? cleanSearchQuery(route.query.q) : '', (v) => {
  q.value = v
}, { immediate: true })

async function onSubmit() {
  const query = cleanSearchQuery(q.value)
  if (!query) {
    input.value?.focus()
    return
  }
  emit('search', query)
  await navigateTo({ path: '/search', query: { q: query } })
}

function isTyping(el: EventTarget | null) {
  return el instanceof HTMLElement
    && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
  // Only when the field is on screen (it's hidden below the lg breakpoint).
  if (!input.value?.offsetParent) return
  e.preventDefault()
  input.value.focus()
  input.value.select()
}

if (props.shortcut) useEventListener('keydown', onKeydown)
</script>

<template>
  <form role="search" action="/search" method="get" class="relative" @submit.prevent="onSubmit">
    <label :for="id" class="sr-only">Search recipes, articles and videos</label>
    <Icon
      name="heroicons:magnifying-glass-20-solid"
      class="pointer-events-none absolute top-1/2 left-0 size-5 -translate-y-1/2"
      :class="tone === 'sheet' ? 'text-salt' : 'text-iron/70'"
    />
    <input
      :id="id"
      ref="input"
      v-model="q"
      type="search"
      name="q"
      autocomplete="off"
      enterkeyhint="search"
      :maxlength="SEARCH_MAX_LENGTH"
      placeholder="Search recipes"
      class="w-full appearance-none border-0 border-b-2 bg-transparent py-2 pr-1 pl-7 font-sans text-ui [&::-webkit-search-cancel-button]:appearance-none"
      :class="tone === 'sheet'
        ? 'border-salt/70 text-salt placeholder:text-salt/80 focus:border-salt'
        : 'border-iron/60 text-iron placeholder:text-iron/70 hover:border-iron focus:border-avocado'"
    >
  </form>
</template>
