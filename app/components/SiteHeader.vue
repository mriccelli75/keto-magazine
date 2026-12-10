<script setup lang="ts">
const route = useRoute()

const links = [
  { to: '/recipes', label: 'Recipes', section: ['/recipes'] },
  { to: '/takeout', label: 'Takeout', section: ['/takeout', '/cuisine'] },
  { to: '/videos', label: 'Videos', section: ['/videos'] },
  { to: '/articles', label: 'Articles', section: ['/articles'] },
  { to: '/calculator', label: 'Calculator', section: ['/calculator'] },
]

/** Underline the section you're in, not only the exact page. */
function inSection(prefixes: string[]) {
  return prefixes.some(p => route.path === p || route.path.startsWith(`${p}/`))
}
</script>

<template>
  <header class="mx-auto flex w-full max-w-page flex-col gap-3 px-5 pt-5 pb-8 sm:flex-row sm:items-baseline sm:justify-between sm:px-8 sm:pt-7 sm:pb-12">
    <NuxtLink to="/" class="font-display text-[2rem] leading-none font-extrabold tracking-[-0.045em] sm:text-[2.5rem]">
      Keto Mag
    </NuxtLink>

    <nav aria-label="Main">
      <ul class="-mx-2 flex flex-wrap">
        <li v-for="link in links" :key="link.to">
          <NuxtLink
            :to="link.to"
            class="block px-2 py-2 text-ui font-semibold decoration-avocado decoration-[3px] underline-offset-[6px] hover:underline"
            :class="{ underline: inSection(link.section) }"
          >
            {{ link.label }}
          </NuxtLink>
        </li>
      </ul>
    </nav>
  </header>
</template>
