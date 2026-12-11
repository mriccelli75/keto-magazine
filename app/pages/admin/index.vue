<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Admin', meta: [{ name: 'robots', content: 'noindex' }] })

const { data: health, status: healthStatus, error: healthError } = useAdminHealth()
const { data: cover, refresh: refreshCover } = useAdminCover()

const JOBS: Record<string, string> = {
  'scrape-blogs': 'Recipes from blogs',
  'fetch-youtube': 'YouTube videos',
  'rank-and-feature': 'Ranking and cover',
}

const STATUS: Record<string, { label: string, cls: string }> = {
  ok: { label: 'OK', cls: 'text-avocado' },
  running: { label: 'Running', cls: 'text-iron' },
  errors: { label: 'Errors', cls: 'text-chili' },
  crashed: { label: 'Didn’t finish', cls: 'text-chili' },
}

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC'

const problemRuns = computed(() => (health.value ?? []).filter(r => r.status === 'errors' || r.status === 'crashed').length)

const unpinning = ref(false)
const coverProblem = ref('')
async function unpin() {
  unpinning.value = true
  coverProblem.value = ''
  try {
    await adminApi.unpinCover()
    await refreshCover()
  }
  catch (err) {
    coverProblem.value = adminProblem(err).message
  }
  finally {
    unpinning.value = false
  }
}
</script>

<template>
  <div class="space-y-16">
    <section aria-labelledby="cover-title">
      <h1 id="cover-title" class="text-h2 font-extrabold">Cover story</h1>
      <div v-if="cover?.recipe" class="mt-5 flex flex-wrap items-start gap-5 border-y border-stone py-5">
        <img v-if="cover.recipe.image_url" :src="cover.recipe.image_url" alt="" width="120" height="90" referrerpolicy="no-referrer" class="h-[90px] w-[120px] object-cover">
        <div class="min-w-0 flex-1">
          <p class="font-display text-h3 font-bold">
            <NuxtLink :to="`/recipes/r/${cover.recipe.slug}`" class="underline-offset-4 hover:underline">{{ cover.recipe.title }}</NuxtLink>
          </p>
          <p class="mt-1 text-meta text-iron/70">
            {{ cover.pinned ? 'Pinned by you. It stays until you unpin it or pin another recipe.' : 'Picked by the ranker this morning. It changes after tomorrow’s run.' }}
          </p>
          <p v-if="coverProblem" class="mt-2 text-meta font-semibold text-chili" role="alert">{{ coverProblem }}</p>
        </div>
        <div class="flex gap-4">
          <button v-if="cover.pinned" type="button" class="text-ui font-semibold underline underline-offset-4" :disabled="unpinning" @click="unpin">Unpin cover</button>
          <NuxtLink to="/admin/recipes" class="text-ui font-semibold underline underline-offset-4">Pin a different recipe</NuxtLink>
        </div>
      </div>
      <p v-else class="mt-5 text-ui">No cover is set today, so the site shows the best-rated takeout recipe. <NuxtLink to="/admin/recipes" class="font-semibold underline underline-offset-4">Pin a recipe</NuxtLink></p>
    </section>

    <section aria-labelledby="health-title">
      <h2 id="health-title" class="text-h2 font-extrabold">Daily scrapers</h2>
      <p class="mt-2 max-w-2xl text-ui text-iron/80">
        The scrapers run every morning between 06:00 and 06:40 UTC. Last 7 days:
        <strong v-if="health?.length">{{ problemRuns ? `${problemRuns} run${problemRuns === 1 ? '' : 's'} need a look.` : 'every run finished cleanly.' }}</strong>
      </p>
      <p v-if="healthStatus === 'pending'" class="mt-6 text-ui">Loading runs…</p>
      <p v-else-if="healthError" class="mt-6 text-ui font-semibold text-chili" role="alert">{{ adminProblem(healthError).message }}</p>
      <div v-else class="mt-6 overflow-x-auto">
        <table class="w-full min-w-[40rem] text-left tabular-nums">
          <thead>
            <tr class="border-b-2 border-iron text-meta">
              <th scope="col" class="py-2 pr-4 font-semibold">Started</th>
              <th scope="col" class="py-2 pr-4 font-semibold">Job</th>
              <th scope="col" class="py-2 pr-4 font-semibold">Result</th>
              <th scope="col" class="py-2 pr-4 text-right font-semibold">Found</th>
              <th scope="col" class="py-2 pr-4 text-right font-semibold">Saved</th>
              <th scope="col" class="py-2 font-semibold">First error</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in health" :key="`${run.job}-${run.started_at}`" class="border-b border-stone align-top text-ui">
              <td class="py-2 pr-4 whitespace-nowrap">{{ when(run.started_at) }}</td>
              <td class="py-2 pr-4">{{ JOBS[run.job ?? ''] ?? run.job }}</td>
              <td class="py-2 pr-4 font-semibold" :class="STATUS[run.status ?? '']?.cls">{{ STATUS[run.status ?? '']?.label ?? run.status }}</td>
              <td class="py-2 pr-4 text-right">{{ run.items_found ?? '–' }}</td>
              <td class="py-2 pr-4 text-right">{{ run.items_upserted ?? '–' }}</td>
              <td class="py-2 text-meta break-words">{{ run.first_error ?? '' }}</td>
            </tr>
            <tr v-if="!health?.length">
              <td colspan="6" class="py-4 text-ui">No runs in the last 7 days. Check the cron jobs in Supabase.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
