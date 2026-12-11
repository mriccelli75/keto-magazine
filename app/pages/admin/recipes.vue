<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Recipes', meta: [{ name: 'robots', content: 'noindex' }] })

const q = ref('')
const { data: recipes, status, error, refresh } = useAdminRecipes(q)
const { data: cover, refresh: refreshCover } = useAdminCover()

const pinnedId = computed(() => (cover.value?.pinned ? cover.value.recipe?.id : null))
const busy = ref<string | null>(null)
const notice = ref<{ text: string, tone: 'ok' | 'bad' } | null>(null)

async function run(id: string, action: () => Promise<unknown>, done: string) {
  busy.value = id
  notice.value = null
  try {
    await action()
    await Promise.all([refresh(), refreshCover()])
    notice.value = { text: done, tone: 'ok' }
  }
  catch (err) {
    notice.value = { text: adminProblem(err).message, tone: 'bad' }
  }
  finally {
    busy.value = null
  }
}

type Row = NonNullable<typeof recipes.value>[number]
const toggle = (r: Row) => run(r.id, () => adminApi.setRecipeHidden(r.id, !r.hidden), r.hidden ? `“${r.title}” is back on the site.` : `“${r.title}” is hidden from the site.`)
const pin = (r: Row) => run(r.id, () => adminApi.pinCover(r.id), `“${r.title}” is now the cover story.`)
const unpin = (r: Row) => run(r.id, () => adminApi.unpinCover(), 'Cover unpinned. The ranker picks one tomorrow morning.')
</script>

<template>
  <div>
    <h1 class="text-h2 font-extrabold sm:text-h1">Recipes</h1>
    <p class="mt-2 max-w-2xl text-ui text-iron/80">Hide a recipe to take it off the site; the scrapers won't bring it back. Pin one to make it the cover story.</p>

    <div class="mt-6 max-w-xl">
      <label for="q" class="block text-ui font-semibold">Search recipes</label>
      <input id="q" v-model="q" type="search" class="mt-2 w-full border border-iron/40 bg-salt px-3 py-2.5 text-ui" placeholder="e.g. pizza">
    </div>

    <p class="mt-4 min-h-[1.4em] text-ui" :class="notice?.tone === 'bad' ? 'font-semibold text-chili' : 'text-avocado'" role="status" aria-live="polite">{{ notice?.text }}</p>

    <p v-if="error" class="mt-2 text-ui font-semibold text-chili" role="alert">{{ adminProblem(error).message }}</p>
    <p v-else-if="status !== 'pending' && !recipes?.length" class="mt-2 text-ui">No recipes match “{{ q }}”.</p>
    <ul v-else class="mt-2 border-t-2 border-iron" :aria-busy="status === 'pending'">
      <li v-for="r in recipes" :key="r.id" class="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-stone py-3" :class="{ 'opacity-60': r.hidden }">
        <img v-if="r.image_url" :src="r.image_url" alt="" width="72" height="54" loading="lazy" referrerpolicy="no-referrer" class="h-[54px] w-[72px] shrink-0 object-cover">
        <div v-else class="h-[54px] w-[72px] shrink-0 bg-stone" />
        <div class="min-w-0 flex-1 basis-48">
          <p class="font-display text-[1.0625rem] leading-snug font-bold">
            <NuxtLink v-if="!r.hidden" :to="`/recipes/r/${r.slug}`" class="underline-offset-4 hover:underline">{{ r.title }}</NuxtLink>
            <span v-else>{{ r.title }}</span>
          </p>
          <p class="mt-0.5 text-meta text-iron/70">
            {{ r.source?.name ?? 'Unknown source' }}<template v-if="r.net_carbs_g !== null">, {{ Number(r.net_carbs_g) }}g net carbs</template>
            <strong v-if="r.hidden" class="ml-2 text-iron">Hidden</strong>
            <strong v-if="pinnedId === r.id" class="ml-2 text-avocado">Pinned cover</strong>
          </p>
        </div>
        <div class="flex gap-4 text-ui font-semibold">
          <button v-if="pinnedId === r.id" type="button" class="underline underline-offset-4" :disabled="busy === r.id" @click="unpin(r)">Unpin cover</button>
          <button v-else-if="!r.hidden" type="button" class="underline underline-offset-4" :disabled="busy === r.id" @click="pin(r)">Pin as cover</button>
          <button type="button" class="underline underline-offset-4" :disabled="busy === r.id" @click="toggle(r)">{{ r.hidden ? 'Show' : 'Hide' }}<span class="sr-only"> {{ r.title }}</span></button>
        </div>
      </li>
    </ul>
  </div>
</template>
