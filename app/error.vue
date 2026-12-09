<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)

useHead({ title: () => (notFound.value ? 'Page not found' : 'Something went wrong') })

function retry() {
  clearError({ redirect: useRoute().fullPath })
}
</script>

<template>
  <NuxtLayout>
    <div class="max-w-2xl py-8">
      <template v-if="notFound">
        <h1 class="text-h1 font-extrabold">We couldn't find that page</h1>
        <p class="mt-4 font-serif text-body">The link may be old, or the recipe may have been removed.</p>
        <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-ui font-semibold">
          <li><NuxtLink to="/recipes" class="text-avocado underline underline-offset-4" @click="clearError()">Browse recipes</NuxtLink></li>
          <li><NuxtLink to="/" class="text-avocado underline underline-offset-4" @click="clearError()">Go to the home page</NuxtLink></li>
        </ul>
      </template>
      <template v-else>
        <h1 class="text-h1 font-extrabold">This page didn't load</h1>
        <p class="mt-4 font-serif text-body">{{ error.statusMessage || 'Something went wrong on our side.' }} Try again in a moment.</p>
        <button type="button" class="mt-8 bg-avocado px-6 py-3.5 text-ui font-bold text-salt hover:bg-iron" @click="retry">
          Try again
        </button>
      </template>
    </div>
  </NuxtLayout>
</template>
