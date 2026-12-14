<script setup lang="ts">
import { decodeShare, encodeShare } from '#shared/utils/saved'

/*
 * The reader's saved recipes, or a list someone shared with them (?r=id,id,...).
 * Everything here comes from the browser (localStorage or the link), so the server renders an
 * empty shell and the page fills in after it mounts.
 */
useSeoMeta({
  title: 'Saved recipes',
  description: 'The recipes you saved on Keto Mag, kept in this browser.',
  robots: 'noindex',
})

const route = useRoute()
const saved = useSavedRecipes()

// Read ?r= only after mounting, so the first render matches the cached server HTML.
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const sharedIds = computed(() => (mounted.value ? decodeShare(route.query.r) : []))
const shared = computed(() => sharedIds.value.length > 0)

const myIds = computed(() => saved.items.value.map(i => i.id))

/*
 * The recipes to show: taken once when the list is ready (and again when switching between a
 * shared list and your own), not on every change. Unsaving a recipe here leaves its card in place
 * with an empty bookmark, so a slip of the finger can be undone; it's gone on the next visit.
 */
const ids = ref<string[]>([])
watch([mounted, () => saved.ready.value, sharedIds], () => {
  if (!mounted.value || !saved.ready.value) return
  ids.value = shared.value ? sharedIds.value : [...myIds.value]
}, { immediate: true })

const { data, status } = useRecipesByIds(ids)
const recipes = computed(() => data.value?.recipes ?? [])
// In your own list, once removed they stop being reported.
const missing = computed(() => (data.value?.missing ?? []).filter(id => shared.value || saved.isSaved(id)))
const loading = computed(() => !mounted.value || !saved.ready.value || (ids.value.length > 0 && status.value === 'pending' && !data.value))
const failed = computed(() => status.value === 'error')

const sharedNew = computed(() => sharedIds.value.filter(id => !saved.isSaved(id)).length)

async function saveAll() {
  saved.saveAll(recipes.value.map(r => r.id))
  await navigateTo('/saved')
}

// Copy link: the same list as a ?r= link, for another device or another person.
const copied = ref<'idle' | 'copied' | 'failed'>('idle')
const manualUrl = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

function shareUrl() {
  const url = new URL('/saved', window.location.origin)
  url.searchParams.set('r', encodeShare(myIds.value))
  return url.toString()
}

async function copy() {
  clearTimeout(timer)
  try {
    await navigator.clipboard.writeText(shareUrl())
    copied.value = 'copied'
    timer = setTimeout(() => (copied.value = 'idle'), 4000)
  }
  catch {
    // Clipboard blocked: show the link so it can be copied by hand.
    manualUrl.value = shareUrl()
    copied.value = 'failed'
  }
}
onBeforeUnmount(() => clearTimeout(timer))

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}
</script>

<template>
  <div>
    <PageIntro
      v-if="shared"
      title="Shared recipes"
      :dek="`${plural(sharedIds.length, 'recipe', 'recipes')} someone shared with you. Save them to keep them in this browser.`"
    >
      <div class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          v-if="sharedNew > 0 && recipes.length"
          type="button"
          class="bg-avocado px-5 py-3 text-ui font-bold text-salt hover:bg-iron"
          @click="saveAll"
        >
          Save all to my list
        </button>
        <p v-else-if="recipes.length" class="text-ui font-semibold text-avocado">You've saved all of these.</p>
        <NuxtLink to="/saved" class="text-ui font-semibold text-avocado underline underline-offset-4">See my saved recipes</NuxtLink>
      </div>
    </PageIntro>

    <PageIntro
      v-else
      title="Saved recipes"
      dek="Recipes you save are kept in this browser, so there's no account to make. To open your list on another device, copy its link."
    >
      <div v-if="!loading && myIds.length" class="mt-6">
        <button type="button" class="bg-avocado px-5 py-3 text-ui font-bold text-salt hover:bg-iron" @click="copy">
          Copy link to this list
        </button>
        <p class="mt-2 min-h-[1.4em] text-meta" role="status" aria-live="polite">
          <template v-if="copied === 'copied'">Link copied. Anyone with it can see this list.</template>
          <template v-else-if="copied === 'failed'">Your browser blocked copying. Copy the link below instead.</template>
        </p>
        <div v-if="copied === 'failed'" class="max-w-xl">
          <label for="share-url" class="sr-only">Link to this list</label>
          <input id="share-url" readonly :value="manualUrl" class="w-full border border-iron/40 bg-salt px-2 py-1.5 text-meta" @focus="($event.target as HTMLInputElement).select()">
        </div>
      </div>
    </PageIntro>

    <div class="mt-12">
      <p v-if="loading" class="text-ui text-iron/70">Loading recipes…</p>

      <p v-else-if="failed" class="text-ui">
        Your saved recipes could not be loaded. Check your connection and reload the page.
      </p>

      <div v-else-if="!ids.length" class="max-w-xl border-t-2 border-iron pt-6">
        <h2 class="text-h3 font-bold">Nothing saved yet</h2>
        <p class="mt-3 font-sans text-body">
          Tap the bookmark on any recipe and it will be kept here.
        </p>
        <NuxtLink to="/recipes" class="mt-6 inline-block bg-avocado px-5 py-3 text-ui font-bold text-salt hover:bg-iron">
          Browse recipes
        </NuxtLink>
      </div>

      <template v-else>
        <h2 class="sr-only">{{ shared ? 'Shared recipes' : 'Your saved recipes' }}</h2>
        <p class="mb-8 text-meta text-iron/70">{{ plural(recipes.length, 'recipe', 'recipes') }}{{ shared ? '' : ', newest saved first' }}</p>
        <RecipeGrid v-if="recipes.length" :recipes="recipes" :eager="4" heading-level="h3" />

        <p v-if="missing.length" class="mt-12 max-w-xl text-ui">
          {{ plural(missing.length, 'recipe is', 'recipes are') }} no longer on Keto Mag.
          <button
            v-if="!shared"
            type="button"
            class="font-semibold text-avocado underline underline-offset-4"
            @click="saved.removeMany(missing)"
          >
            Remove from my list
          </button>
        </p>
      </template>
    </div>
  </div>
</template>
