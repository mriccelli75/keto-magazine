<script setup lang="ts">
const route = useRoute()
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
</script>

<template>
  <header class="mx-auto flex w-full max-w-page items-center justify-between gap-3 px-5 pt-5 pb-8 sm:items-baseline sm:px-8 sm:pt-7 sm:pb-12">
    <NuxtLink to="/" class="font-display text-[2rem] leading-none font-black tracking-[-0.02em] sm:text-[2.5rem]">
      Keto Mag
    </NuxtLink>

    <div class="flex items-center gap-1 sm:gap-3">
      <nav aria-label="Main" class="hidden sm:block">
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

      <MobileMenu class="sm:hidden" />
    </div>

    <SearchPanel ref="panel" />
  </header>
</template>
