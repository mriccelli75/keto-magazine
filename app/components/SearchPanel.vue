<script setup lang="ts">
import { cleanSearchQuery } from '#shared/utils/search'

/**
 * The search panel: drops down from the top of the page like a mega menu when the header's
 * search button is pressed. Before typing it offers popular searches; while typing it suggests
 * matching recipes. Enter (or "See all results") opens the results page.
 *
 * Built on a modal <dialog>, so the browser keeps focus inside it, closes it on Escape and hands
 * focus back to the search button. Clicking the dimmed page below also closes it.
 */
const route = useRoute()
const dialog = ref<HTMLDialogElement | null>(null)
const box = ref<{ focus: () => void } | null>(null)
const list = ref<HTMLElement | null>(null)
const open = ref(false)
const q = ref('')

const { recipes, status } = useSearchSuggestions(q)
const typed = computed(() => cleanSearchQuery(q.value))
const showSuggestions = computed(() => typed.value.length >= 2)

/** The food the magazine is built around. */
const POPULAR = ['pizza', 'lo mein', 'carbonara', 'burrito bowl', 'orange chicken', 'egg roll in a bowl', 'tacos', 'alfredo']

const message = computed(() => {
  if (!showSuggestions.value) return ''
  if (status.value === 'error') return 'Suggestions aren’t working right now. Press Search to see all results.'
  if (status.value === 'done' && recipes.value.length === 0) return `No recipe titles match “${typed.value}”. Press Search to look through articles and videos too.`
  return ''
})

function show() {
  // Start from the current search on the results page, or empty anywhere else.
  q.value = route.path === '/search' ? cleanSearchQuery(route.query.q) : ''
  dialog.value?.showModal()
  open.value = true
  nextTick(() => box.value?.focus())
}

function close() {
  dialog.value?.close()
}

defineExpose({ show, close, open })

async function onSubmit(query: string) {
  close()
  await navigateTo({ path: '/search', query: { q: query } })
}

// Any navigation (a suggestion, a popular search, the results page) closes the panel.
watch(() => route.fullPath, close)

// Stop the page behind from scrolling while the panel is open.
watch(open, (isOpen) => {
  document.documentElement.style.overflow = isOpen ? 'hidden' : ''
})
onBeforeUnmount(() => {
  document.documentElement.style.overflow = ''
})

/** A click on the dialog itself (not its contents) is a click on the dimmed backdrop. */
function onDialogClick(e: MouseEvent) {
  if (e.target === dialog.value) close()
}

// Arrow keys move between the field and the links below it.
function links() {
  return Array.from(list.value?.querySelectorAll<HTMLAnchorElement>('a') ?? [])
}
function focusFirst() {
  links()[0]?.focus()
}
function onListKeydown(e: KeyboardEvent) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  const all = links()
  const i = all.indexOf(document.activeElement as HTMLAnchorElement)
  if (i < 0) return
  e.preventDefault()
  if (e.key === 'ArrowDown') all[Math.min(i + 1, all.length - 1)]?.focus()
  else if (i === 0) box.value?.focus()
  else all[i - 1]?.focus()
}
</script>

<template>
  <dialog
    id="search-panel"
    ref="dialog"
    aria-label="Search"
    class="search-panel m-0 max-h-dvh w-full max-w-none overflow-y-auto border-b border-stone bg-salt text-iron"
    @close="open = false"
    @click="onDialogClick"
  >
    <div class="mx-auto max-w-page px-5 pt-5 pb-10 sm:px-8 sm:pt-7 sm:pb-14">
      <div class="flex items-center justify-between gap-3">
        <span class="font-display text-[2rem] leading-none font-black tracking-[-0.02em] sm:text-[2.5rem]" aria-hidden="true">Keto Mag</span>
        <button type="button" class="-mr-2 inline-flex items-center gap-1 px-2 py-2 text-ui font-semibold hover:underline decoration-avocado decoration-[3px] underline-offset-[6px]" @click="close">
          Close
        </button>
      </div>

      <SearchBox
        ref="box"
        v-model="q"
        label="Search recipes, articles and videos"
        class="mt-8 max-w-4xl sm:mt-10"
        @submit="onSubmit"
        @down="focusFirst"
      />

      <div ref="list" class="mt-8 max-w-4xl" @keydown="onListKeydown">
        <template v-if="!showSuggestions">
          <h2 class="font-sans text-meta font-semibold tracking-normal text-iron/70">Popular searches</h2>
          <ul class="-mx-2 mt-1 flex flex-wrap">
            <li v-for="s in POPULAR" :key="s">
              <NuxtLink
                :to="{ path: '/search', query: { q: s } }"
                class="block px-2 py-2 text-ui font-semibold text-avocado underline decoration-2 underline-offset-4 hover:decoration-[3px]"
              >
                {{ s }}
              </NuxtLink>
            </li>
          </ul>
        </template>

        <template v-else>
          <h2 class="font-sans text-meta font-semibold tracking-normal text-iron/70">Recipes</h2>
          <ul v-if="recipes.length" class="mt-2 divide-y divide-stone border-y border-stone">
            <li v-for="r in recipes" :key="r.id">
              <NuxtLink :to="`/recipes/r/${r.slug}`" class="group flex items-center gap-4 py-3">
                <span class="size-14 shrink-0 overflow-hidden bg-stone">
                  <img v-if="r.image_url" :src="r.image_url" alt="" width="56" height="56" loading="lazy" class="size-full object-cover">
                </span>
                <span class="min-w-0 flex-1 font-display text-[1.125rem] leading-snug font-bold decoration-avocado decoration-2 underline-offset-4 group-hover:underline">
                  {{ r.title }}
                </span>
                <NetCarbBadge :grams="r.net_carbs_g" size="sm" class="shrink-0" />
              </NuxtLink>
            </li>
          </ul>
          <p class="mt-3 min-h-[1.4em] font-sans" aria-live="polite">{{ message }}</p>
          <NuxtLink
            :to="{ path: '/search', query: { q: typed } }"
            class="mt-2 inline-flex items-center gap-1.5 py-2 text-ui font-semibold text-avocado underline decoration-2 underline-offset-4 hover:decoration-[3px]"
          >
            See all results for “{{ typed }}”
          </NuxtLink>
        </template>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.search-panel {
  inset: 0 0 auto 0;
  height: auto;
}

.search-panel::backdrop {
  background: color-mix(in srgb, var(--color-iron) 45%, transparent);
}

/* Drops down from the top, the way the menu opens. The global reduced-motion rule removes the slide. */
.search-panel[open] {
  animation: drop 200ms ease-out;
}

@keyframes drop {
  from {
    transform: translateY(-24px);
    opacity: 0;
  }
}
</style>
