<script setup lang="ts">
const route = useRoute()
const supabase = useSupabaseClient()
const { data: me } = useAdminMe()

const links = [
  { to: '/admin', label: 'Overview', exact: true },
  { to: '/admin/articles', label: 'Articles' },
  { to: '/admin/collections', label: 'Collections' },
  { to: '/admin/recipes', label: 'Recipes' },
  { to: '/admin/videos', label: 'Videos' },
]

function active(link: { to: string, exact?: boolean }) {
  return link.exact ? route.path === link.to : route.path === link.to || route.path.startsWith(`${link.to}/`)
}

const signingOut = ref(false)
async function signOut() {
  signingOut.value = true
  await supabase.auth.signOut()
  await navigateTo('/login')
}
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:bg-salt focus:px-4 focus:py-2 focus:text-iron"
    >
      Skip to content
    </a>
    <header class="bg-iron text-salt [&_:focus-visible]:outline-yolk">
      <div class="mx-auto flex w-full max-w-page flex-wrap items-baseline gap-x-8 gap-y-2 px-5 py-4 sm:px-8">
        <NuxtLink to="/admin" class="font-display text-[1.375rem] font-black tracking-[-0.01em]">Keto Mag admin</NuxtLink>
        <nav aria-label="Admin" class="order-3 w-full sm:order-none sm:w-auto">
          <ul class="-mx-2 flex flex-wrap">
            <li v-for="link in links" :key="link.to">
              <NuxtLink
                :to="link.to"
                class="block px-2 py-1.5 text-ui font-semibold decoration-yolk decoration-[3px] underline-offset-[6px] hover:underline"
                :class="{ underline: active(link) }"
                :aria-current="active(link) ? 'page' : undefined"
              >
                {{ link.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>
        <div class="ml-auto flex items-baseline gap-4 text-meta">
          <span v-if="me?.email" class="hidden text-salt/75 md:inline">{{ me.email }}</span>
          <NuxtLink to="/" class="font-semibold underline underline-offset-4">View site</NuxtLink>
          <button type="button" class="font-semibold underline underline-offset-4" :disabled="signingOut" @click="signOut">Sign out</button>
        </div>
      </div>
    </header>
    <main id="main" class="mx-auto w-full max-w-page flex-1 px-5 pt-10 pb-20 sm:px-8">
      <slot />
    </main>
  </div>
</template>
