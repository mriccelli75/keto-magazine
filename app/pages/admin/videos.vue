<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Videos', meta: [{ name: 'robots', content: 'noindex' }] })

const q = ref('')
const { data: videos, status, error, refresh } = useAdminVideos(q)
const busy = ref<string | null>(null)
const notice = ref<{ text: string, tone: 'ok' | 'bad' } | null>(null)

type Row = NonNullable<typeof videos.value>[number]
async function toggle(v: Row) {
  busy.value = v.id
  notice.value = null
  try {
    await adminApi.setVideoHidden(v.id, !v.hidden)
    await refresh()
    notice.value = { text: v.hidden ? `“${v.title}” is back on the site.` : `“${v.title}” is hidden from the site.`, tone: 'ok' }
  }
  catch (err) {
    notice.value = { text: adminProblem(err).message, tone: 'bad' }
  }
  finally {
    busy.value = null
  }
}
</script>

<template>
  <div>
    <h1 class="text-h2 font-extrabold sm:text-h1">Videos</h1>
    <p class="mt-2 max-w-2xl text-ui text-iron/80">Hide a video that isn't a recipe or doesn't fit. The daily fetch won't bring it back.</p>

    <div class="mt-6 max-w-xl">
      <label for="q" class="block text-ui font-semibold">Search videos</label>
      <input id="q" v-model="q" type="search" class="mt-2 w-full border border-iron/40 bg-salt px-3 py-2.5 text-ui" placeholder="e.g. bread">
    </div>

    <p class="mt-4 min-h-[1.4em] text-ui" :class="notice?.tone === 'bad' ? 'font-semibold text-chili' : 'text-avocado'" role="status" aria-live="polite">{{ notice?.text }}</p>

    <p v-if="error" class="mt-2 text-ui font-semibold text-chili" role="alert">{{ adminProblem(error).message }}</p>
    <p v-else-if="status !== 'pending' && !videos?.length" class="mt-2 text-ui">No videos match “{{ q }}”.</p>
    <ul v-else class="mt-2 border-t-2 border-iron" :aria-busy="status === 'pending'">
      <li v-for="v in videos" :key="v.id" class="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-stone py-3" :class="{ 'opacity-60': v.hidden }">
        <img v-if="v.thumbnail_url" :src="v.thumbnail_url" alt="" width="96" height="54" loading="lazy" class="h-[54px] w-[96px] shrink-0 object-cover">
        <div class="min-w-0 flex-1 basis-48">
          <p class="font-display text-[1.0625rem] leading-snug font-bold">
            <a :href="`https://www.youtube.com/watch?v=${v.youtube_id}`" target="_blank" rel="noopener" class="underline-offset-4 hover:underline">{{ v.title }}<span class="sr-only"> (opens YouTube in a new tab)</span></a>
          </p>
          <p class="mt-0.5 text-meta text-iron/70">
            {{ v.channel_title }}
            <strong v-if="v.hidden" class="ml-2 text-iron">Hidden</strong>
          </p>
        </div>
        <button type="button" class="text-ui font-semibold underline underline-offset-4" :disabled="busy === v.id" @click="toggle(v)">{{ v.hidden ? 'Show' : 'Hide' }}<span class="sr-only"> {{ v.title }}</span></button>
      </li>
    </ul>
  </div>
</template>
