<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <header class="mx-auto flex w-full max-w-page items-center justify-between gap-3 px-5 pt-5 pb-8 sm:items-baseline sm:px-8 sm:pt-7 sm:pb-12">
    <NuxtLink to="/" class="font-display text-[2rem] leading-none font-black tracking-[-0.02em] sm:text-[2.5rem]">
      Keto Mag
    </NuxtLink>

    <div class="flex items-center gap-1 sm:gap-4 lg:gap-6">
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

      <!-- Wide screens: the field itself. Narrower: a link to the search page. -->
      <SiteSearch shortcut class="hidden w-52 lg:block" />
      <NuxtLink
        to="/search"
        class="grid size-11 place-items-center lg:hidden"
        :aria-current="route.path === '/search' ? 'page' : undefined"
      >
        <Icon name="heroicons:magnifying-glass-20-solid" class="size-6" />
        <span class="sr-only">Search</span>
      </NuxtLink>

      <MobileMenu class="sm:hidden" />
    </div>
  </header>
</template>
