<script setup lang="ts">
// The sign-in link lands here. @nuxtjs/supabase finishes the session; once there's a user,
// go to the admin area. A stale or reused link never produces a user, so say so after a moment.
const user = useSupabaseUser()
const stuck = ref(false)

useHead({ title: 'Signing in', meta: [{ name: 'robots', content: 'noindex' }] })

watch(user, (u) => {
  if (u) navigateTo('/admin', { replace: true })
}, { immediate: true })

onMounted(() => {
  setTimeout(() => (stuck.value = !user.value), 6000)
})
</script>

<template>
  <div class="mx-auto max-w-md pt-6">
    <h1 class="text-[2.25rem] leading-[1.1] font-extrabold sm:text-h1">Signing in</h1>
    <p v-if="!stuck" class="mt-6 text-body" role="status">Checking your link…</p>
    <template v-else>
      <p class="mt-6 text-body" role="alert">This link didn't work. It may have expired or been used already.</p>
      <NuxtLink to="/login" class="mt-6 inline-block bg-avocado px-5 py-2.5 text-ui font-semibold text-salt hover:bg-iron">Send a new link</NuxtLink>
    </template>
  </div>
</template>
