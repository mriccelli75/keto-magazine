<script setup lang="ts">
/**
 * Fixed "Back to top" button in the lower right. It appears while the reader scrolls back up
 * (once they're past the first screen) and goes away when they scroll down again or reach the top.
 */
const MIN_DISTANCE = 40 // px moved in one direction before it reacts, so small jitters don't flicker it

const { y } = useWindowScroll()
const button = useTemplateRef<HTMLButtonElement>('button')
const visible = ref(false)

let goingUp = false
let turnedAt = 0 // scroll position where the current direction started

watch(y, (now, before) => {
  const up = now < before
  if (up !== goingUp) {
    goingUp = up
    turnedAt = before
  }
  // Never pull the button away from someone who has tabbed to it.
  if (document.activeElement === button.value) return

  if (now < window.innerHeight) visible.value = false
  else if (goingUp && turnedAt - now > MIN_DISTANCE) visible.value = true
  else if (!goingUp && now - turnedAt > MIN_DISTANCE) visible.value = false
})

/** Scroll up and put focus on the page heading, so the next Tab carries on from the top. */
function backToTop() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  const heading = document.querySelector<HTMLElement>('main h1')
  if (heading) {
    heading.setAttribute('tabindex', '-1')
    heading.focus({ preventScroll: true })
  }
  visible.value = false
}
</script>

<template>
  <Transition name="back-to-top">
    <button
      v-show="visible"
      ref="button"
      type="button"
      class="back-to-top fixed z-20 flex items-center gap-2 bg-iron px-4 py-3 text-ui font-semibold text-salt ring-2 ring-salt hover:bg-avocado"
      @click="backToTop"
    >
      <Icon name="heroicons:arrow-up-20-solid" class="size-5" aria-hidden="true" />
      Back to top
    </button>
  </Transition>
</template>

<style scoped>
.back-to-top {
  right: max(1.25rem, env(safe-area-inset-right));
  bottom: max(1.25rem, env(safe-area-inset-bottom));
}

@media (min-width: 40rem) {
  .back-to-top {
    right: 2rem;
    bottom: 2rem;
  }
}

/* Slides up from the corner. The global reduced-motion rule removes the movement. */
.back-to-top-enter-active,
.back-to-top-leave-active {
  transition: transform 180ms ease-out, opacity 180ms ease-out;
}

.back-to-top-enter-from,
.back-to-top-leave-to {
  transform: translateY(1rem);
  opacity: 0;
}
</style>
