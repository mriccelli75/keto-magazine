<script setup lang="ts">
/**
 * Phone-width menu: a "Menu" button that opens a full-screen sheet.
 * Built on a modal <dialog>, so the browser keeps focus inside it, closes it on Escape
 * and hands focus back to the button.
 */
const route = useRoute()
const dialog = ref<HTMLDialogElement | null>(null)
const open = ref(false)

function show() {
  dialog.value?.showModal()
  open.value = true
}

function close() {
  dialog.value?.close()
}

/** Fires however the dialog closes: the Close button, Escape, or close() above. */
function onClose() {
  open.value = false
}

// Stop the page behind the sheet from scrolling while it's open.
watch(open, (isOpen) => {
  document.documentElement.style.overflow = isOpen ? 'hidden' : ''
})

// Following a link closes the sheet (tapping the page you're on is handled by @click).
watch(() => route.fullPath, close)

// The sheet is phone-only: close it if the window grows past the sm breakpoint.
let wide: MediaQueryList | undefined
function onWide(e: MediaQueryListEvent) {
  if (e.matches) close()
}
onMounted(() => {
  wide = window.matchMedia('(min-width: 40rem)')
  wide.addEventListener('change', onWide)
})
onBeforeUnmount(() => {
  wide?.removeEventListener('change', onWide)
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <div>
    <button
      type="button"
      class="-mr-2.5 grid size-11 place-items-center"
      aria-label="Open menu"
      aria-haspopup="dialog"
      :aria-expanded="open"
      aria-controls="mobile-menu"
      @click="show"
    >
      <svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="square" aria-hidden="true">
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    </button>

    <dialog
      id="mobile-menu"
      ref="dialog"
      aria-label="Menu"
      class="menu-sheet m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-avocado text-salt"
      @close="onClose"
    >
      <div class="flex min-h-full flex-col px-5 pt-5 pb-10">
        <div class="flex items-center justify-between">
          <NuxtLink to="/" class="font-display text-[2rem] leading-none font-black tracking-[-0.02em]" @click="close">
            Keto Mag
          </NuxtLink>
          <button type="button" class="-mr-2.5 grid size-11 place-items-center" aria-label="Close menu" @click="close">
            <svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="square" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>

        <nav aria-label="Main" class="mt-12">
          <ul>
            <li v-for="link in MAIN_LINKS" :key="link.to">
              <NuxtLink
                :to="link.to"
                class="menu-link block py-2 font-display text-h2 font-black"
                :aria-current="inSection(route.path, link.section) ? 'page' : undefined"
                @click="close"
              >
                <span class="menu-line [--line:3px]">{{ link.label }}</span>
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="menu-meals" class="mt-auto border-t border-salt/30 pt-6">
          <h2 id="menu-meals" class="font-sans text-meta font-semibold tracking-normal text-salt/85">
            Recipes by meal
          </h2>
          <ul class="-mx-2 mt-2 flex flex-wrap">
            <li v-for="meal in MEALS" :key="meal.slug">
              <NuxtLink
                :to="`/recipes/${meal.slug}`"
                class="menu-link block px-2 py-2.5 text-ui font-semibold"
                :aria-current="route.path === `/recipes/${meal.slug}` ? 'page' : undefined"
                @click="close"
              >
                <span class="menu-line [--line:2px]">{{ meal.plural }}</span>
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </div>
    </dialog>
  </div>
</template>

<style scoped>
.menu-sheet::backdrop {
  background: transparent;
}

/* Focus ring in Salt so it shows on the Avocado sheet. */
.menu-sheet :focus-visible {
  outline-color: var(--color-salt);
}

/*
 * A bottom border under each link's text. It draws in from the left on hover and is always
 * shown for the page you're on. Hover only where there's a real pointer, so a tap doesn't
 * leave it stuck on. The global reduced-motion rule makes it appear without the slide.
 */
.menu-line {
  position: relative;
  display: inline-block;
}

.menu-line::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -0.1em;
  height: var(--line);
  background-color: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 220ms ease-out;
}

.menu-link[aria-current="page"] .menu-line::after {
  transform: scaleX(1);
}

@media (hover: hover) {
  .menu-link:hover .menu-line::after {
    transform: scaleX(1);
  }
}

/* One short slide when the sheet opens; the global reduced-motion rule turns it off. */
.menu-sheet[open] {
  animation: menu-in 180ms ease-out;
}

@keyframes menu-in {
  from {
    opacity: 0;
    transform: translateY(-0.75rem);
  }
}
</style>
