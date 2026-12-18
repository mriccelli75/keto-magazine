<script setup lang="ts">
const route = useRoute()
const saved = useSavedRecipes()
const panel = ref<{ show: () => void, open: boolean } | null>(null)

function isTyping(el: EventTarget | null) {
  return el instanceof HTMLElement
    && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

// Pressing "/" anywhere on the page opens search.
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || panel.value?.open) return
  e.preventDefault()
  panel.value?.show()
})

/*
 * Sticky header. The full masthead sits in the page flow. Once it has scrolled out of view,
 * a slimmer bar slides down from the top edge and stays fixed. The wrapper keeps the masthead's
 * height while the bar is fixed, so the page below doesn't jump.
 */
const header = ref<HTMLElement | null>(null)
const mastheadHeight = ref(0)
const { y } = useWindowScroll()
const stuck = computed(() => mastheadHeight.value > 0 && y.value > mastheadHeight.value)

// Measure the masthead only while it's in the flow; once fixed it's the slim bar.
useResizeObserver(header, () => {
  if (!stuck.value && header.value) mastheadHeight.value = header.value.offsetHeight
})
</script>

<template>
  <div :style="stuck ? { height: `${mastheadHeight}px` } : undefined">
    <header ref="header" class="site-header w-full" :class="{ 'is-stuck': stuck }">
      <div
        class="mx-auto flex w-full max-w-page items-center justify-between gap-3 px-5 sm:px-8"
        :class="stuck ? 'py-2' : 'pt-5 pb-8 sm:items-baseline sm:pt-7 sm:pb-12'"
      >
        <NuxtLink
          to="/"
          class="font-display leading-none font-black tracking-[-0.02em] whitespace-nowrap"
          :class="stuck ? 'text-[1.5rem] sm:text-[1.75rem]' : 'text-[2rem] sm:text-[2.5rem]'"
        >
          Keto Mag
        </NuxtLink>

        <div class="flex items-center gap-0.5 sm:gap-3">
          <nav aria-label="Main" class="hidden lg:block">
            <ul class="-mx-2 flex flex-wrap">
              <li v-for="link in MAIN_LINKS" :key="link.to">
                <NuxtLink
                  :to="link.to"
                  class="block px-2 py-2 text-ui font-semibold decoration-avocado decoration-[3px] underline-offset-[6px] hover:underline"
                  :class="{ underline: inSection(route.path, link.section) }"
                  :aria-current="inSection(route.path, link.section) ? 'page' : undefined"
                >
                  {{ link.label }}
                </NuxtLink>
              </li>
            </ul>
          </nav>

          <!-- Outside the main nav so it shows at every width. Reads as "Saved recipes (3)". -->
          <NuxtLink
            to="/saved"
            class="group flex items-center gap-1.5 px-1 py-2 text-ui font-semibold sm:px-2"
            :aria-current="route.path === '/saved' ? 'page' : undefined"
          >
            <span
              class="decoration-avocado decoration-[3px] underline-offset-[6px] group-hover:underline"
              :class="{ underline: route.path === '/saved' }"
            >Saved<span class="sr-only"> recipes</span></span>
            <span
              v-if="saved.count.value"
              class="min-w-5 bg-avocado px-1 text-center text-[0.75rem] leading-5 font-bold text-salt tabular-nums"
            ><span class="sr-only">(</span>{{ saved.count.value }}<span class="sr-only">)</span></span>
          </NuxtLink>

          <button
            type="button"
            class="grid size-11 place-items-center self-center hover:text-avocado"
            aria-label="Search"
            aria-haspopup="dialog"
            aria-controls="search-panel"
            :aria-expanded="panel?.open ?? false"
            @click="panel?.show()"
          >
            <Icon name="heroicons:magnifying-glass-20-solid" class="size-6" />
          </button>

          <MobileMenu class="lg:hidden" />
        </div>
      </div>

      <SearchPanel ref="panel" />
    </header>
  </div>
</template>

<style scoped>
/* The slim bar: fixed to the top, sliding down into place. The global reduced-motion rule removes the slide. */
.site-header.is-stuck {
  position: fixed;
  inset: 0 0 auto;
  z-index: 30;
  background-color: var(--color-salt);
  border-bottom: 1px solid var(--color-stone);
  animation: header-in 220ms ease-out;
}

@keyframes header-in {
  from {
    transform: translateY(-100%);
  }
}
</style>
