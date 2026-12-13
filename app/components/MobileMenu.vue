<script setup lang="ts">
/**
 * Phone-width menu: a hamburger button that opens a full-screen sheet.
 * Built on a modal <dialog>, so the browser keeps focus inside it, closes it on Escape
 * and hands focus back to the button.
 */
const route = useRoute()
const router = useRouter()
const dialog = ref<HTMLDialogElement | null>(null)
const open = ref(false)

/** Matches the .menu-line::after transition, so the border finishes drawing before the sheet closes. */
const DRAW_MS = 220

/** The link just tapped: its border draws in and stays until the next page is ready. */
const pending = ref<string | null>(null)
let tappedAt = 0

function show() {
  dialog.value?.showModal()
  open.value = true
}

function close() {
  dialog.value?.close()
}

/** Fires however the dialog closes: the close button, Escape, or close() above. */
function onClose() {
  open.value = false
  pending.value = null
}

/** Tapping the page you're on just closes the sheet; any other link marks itself and navigates. */
function onLinkClick(to: string) {
  if (route.path === to) {
    close()
    return
  }
  pending.value = to
  tappedAt = performance.now()
}

// Stop the page behind the sheet from scrolling while it's open.
watch(open, (isOpen) => {
  document.documentElement.style.overflow = isOpen ? 'hidden' : ''
})

let wide: MediaQueryList | undefined
let reducedMotion: MediaQueryList | undefined
let closeTimer: ReturnType<typeof setTimeout> | undefined
let removeAfterEach: (() => void) | undefined

// The sheet is phone-only: close it if the window grows past the sm breakpoint.
function onWide(e: MediaQueryListEvent) {
  if (e.matches) close()
}

onMounted(() => {
  wide = window.matchMedia('(min-width: 40rem)')
  wide.addEventListener('change', onWide)
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  // After a navigation, close the sheet once the tapped link's border has drawn in.
  // If the navigation failed or was cancelled, stay open and clear the mark.
  removeAfterEach = router.afterEach((_to, _from, failure) => {
    if (!open.value) return
    if (failure) {
      pending.value = null
      return
    }
    const wait = reducedMotion?.matches ? 0 : Math.max(0, DRAW_MS - (performance.now() - tappedAt))
    clearTimeout(closeTimer)
    closeTimer = setTimeout(close, wait)
  })
})

onBeforeUnmount(() => {
  wide?.removeEventListener('change', onWide)
  removeAfterEach?.()
  clearTimeout(closeTimer)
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
          <NuxtLink to="/" class="font-display text-[2rem] leading-none font-black tracking-[-0.02em]" @click="onLinkClick('/')">
            Keto Mag
          </NuxtLink>
          <button type="button" class="-mr-2.5 grid size-11 place-items-center" aria-label="Close menu" @click="close">
            <svg viewBox="0 0 24 24" class="size-7" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="square" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>

        <SiteSearch tone="sheet" class="mt-10" @search="close" />

        <nav aria-label="Main" class="mt-10">
          <ul>
            <li v-for="link in MAIN_LINKS" :key="link.to">
              <NuxtLink
                :to="link.to"
                class="menu-link block py-2 font-display text-h2 font-black"
                :class="{ 'is-pending': pending === link.to }"
                :aria-current="inSection(route.path, link.section) ? 'page' : undefined"
                @click="onLinkClick(link.to)"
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
                :class="{ 'is-pending': pending === `/recipes/${meal.slug}` }"
                :aria-current="route.path === `/recipes/${meal.slug}` ? 'page' : undefined"
                @click="onLinkClick(`/recipes/${meal.slug}`)"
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
 * A bottom border under each link's text. It draws in from the left on hover and when a link
 * is tapped (.is-pending, which holds until the next page is ready), and is always shown for
 * the page you're on. Hover only where there's a real pointer, so a tap doesn't leave it stuck
 * on. The global reduced-motion rule makes it appear without the slide.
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

.menu-link[aria-current="page"] .menu-line::after,
.menu-link.is-pending .menu-line::after {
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
