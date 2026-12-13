<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)

useHead({ title: () => (notFound.value ? 'Page not found' : 'Something went wrong') })

/** The data request that failed, e.g. "Recipes could not be loaded", without a trailing full stop. */
const detail = computed(() => (props.error.statusMessage || 'This page could not be loaded').replace(/\.$/, ''))

/** A full reload, so the page and its data are fetched fresh rather than from this tab's state. */
function reload() {
  window.location.reload()
}
</script>

<template>
  <NuxtLayout>
    <div class="max-w-2xl py-8">
      <template v-if="notFound">
        <h1 class="text-h1 font-extrabold">We couldn't find that page</h1>
        <p class="mt-4 font-sans text-body">The link may be old, or the recipe may have been removed.</p>
        <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-ui font-semibold">
          <li><NuxtLink to="/recipes" class="text-avocado underline underline-offset-4" @click="clearError()">Browse recipes</NuxtLink></li>
          <li><NuxtLink to="/" class="text-avocado underline underline-offset-4" @click="clearError()">Go to the home page</NuxtLink></li>
        </ul>
      </template>
      <template v-else>
        <h1 class="text-h1 font-extrabold">This page didn't load</h1>
        <p class="mt-4 font-sans text-body">
          {{ detail }}. Reload the page to try again. If it still doesn't load, come back in a few minutes.
        </p>
        <div class="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <button type="button" class="bg-avocado px-6 py-3.5 text-ui font-bold text-salt hover:bg-iron" @click="reload">
            Reload page
          </button>
          <a href="/" class="text-ui font-semibold text-avocado underline underline-offset-4">Go to the home page</a>
        </div>
      </template>
    </div>
  </NuxtLayout>
</template>
