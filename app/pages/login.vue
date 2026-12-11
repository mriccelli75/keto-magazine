<script setup lang="ts">
const supabase = useSupabaseClient()
const route = useRoute()

const email = ref('')
const state = ref<'idle' | 'sending' | 'sent'>('idle')
const problem = ref('')

useHead({ title: 'Sign in', meta: [{ name: 'robots', content: 'noindex' }] })

async function send() {
  problem.value = ''
  const address = email.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    problem.value = 'Enter an email address, like name@example.com.'
    return
  }
  state.value = 'sending'
  const { error } = await supabase.auth.signInWithOtp({
    email: address,
    options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/confirm` },
  })
  // Same answer for every address, so this page doesn't reveal who can sign in.
  // Only a rate limit is worth reporting.
  if (error && error.status === 429) {
    state.value = 'idle'
    problem.value = 'Too many sign-in emails. Wait a minute, then try again.'
    return
  }
  state.value = 'sent'
}
</script>

<template>
  <div class="mx-auto max-w-md pt-6">
    <h1 class="text-[2.25rem] leading-[1.1] font-extrabold sm:text-h1">Sign in</h1>
    <p v-if="route.query.denied" class="mt-4 border-l-4 border-chili pl-4 text-ui" role="alert">
      That account can't open the admin area. Sign in with the admin email.
    </p>

    <template v-if="state === 'sent'">
      <p class="mt-6 text-body" role="status">If this address can sign in, a link is on its way. Open it on this device.</p>
      <button type="button" class="mt-6 text-ui font-semibold underline underline-offset-4" @click="state = 'idle'">Use a different email</button>
    </template>

    <form v-else class="mt-8" novalidate @submit.prevent="send">
      <label for="email" class="block text-ui font-semibold">Email</label>
      <input
        id="email"
        v-model="email"
        type="email"
        autocomplete="email"
        required
        class="mt-2 w-full border border-iron/40 bg-salt px-3 py-2.5 text-ui"
        :aria-invalid="problem ? 'true' : undefined"
        aria-describedby="email-help"
      >
      <p id="email-help" class="mt-2 min-h-[1.4em] text-meta" :class="problem ? 'font-semibold text-chili' : 'text-iron/70'">
        {{ problem || 'We email you a link. No password needed.' }}
      </p>
      <button
        type="submit"
        class="mt-4 bg-avocado px-5 py-2.5 text-ui font-semibold text-salt hover:bg-iron disabled:bg-stone disabled:text-iron/60"
        :disabled="state === 'sending'"
      >
        {{ state === 'sending' ? 'Sending…' : 'Send sign-in link' }}
      </button>
    </form>
  </div>
</template>
