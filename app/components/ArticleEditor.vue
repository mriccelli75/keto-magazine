<script setup lang="ts">
import { ARTICLE_LIMITS, IMAGE_MAX_BYTES, slugify, type ArticleStatus } from '#shared/utils/admin'

interface ArticleForm {
  id: string | null
  title: string
  slug: string
  dek: string
  body_md: string
  hero_image: string | null
  tags: string
  status: ArticleStatus
  published_at: string | null
}

const props = defineProps<{
  initial?: {
    id?: string
    title?: string
    slug?: string
    dek?: string | null
    body_md?: string
    hero_image?: string | null
    tags?: string[]
    status?: string
    published_at?: string | null
  }
}>()

const form = reactive<ArticleForm>({
  id: props.initial?.id ?? null,
  title: props.initial?.title ?? '',
  slug: props.initial?.slug ?? '',
  dek: props.initial?.dek ?? '',
  body_md: props.initial?.body_md ?? '',
  hero_image: props.initial?.hero_image ?? null,
  tags: (props.initial?.tags ?? []).join(', '),
  status: props.initial?.status === 'published' ? 'published' : 'draft',
  published_at: props.initial?.published_at ?? null,
})

// The web address follows the title until you edit it yourself (or the article has been saved).
const slugTouched = ref(Boolean(form.id))
watch(() => form.title, (t) => {
  if (!slugTouched.value) form.slug = slugify(t)
})

const tab = ref<'write' | 'preview'>('write')
const preview = computed(() => renderMarkdown(form.body_md || '_Nothing written yet._'))

const errors = ref<Record<string, string>>({})
const message = ref<{ text: string, tone: 'ok' | 'bad' } | null>(null)
const busy = ref<null | 'save' | 'publish' | 'unpublish' | 'delete' | 'upload'>(null)
const dirty = ref(false)
watch(form, () => (dirty.value = true), { deep: true })

function payload(status: ArticleStatus) {
  return {
    title: form.title,
    slug: form.slug,
    dek: form.dek || null,
    body_md: form.body_md,
    hero_image: form.hero_image,
    tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    status,
  }
}

async function save(status: ArticleStatus, action: 'save' | 'publish' | 'unpublish') {
  busy.value = action
  errors.value = {}
  message.value = null
  try {
    const saved = form.id
      ? await adminApi.saveArticle(form.id, payload(status))
      : await adminApi.createArticle(payload(status))
    const wasNew = !form.id
    form.id = saved.id
    form.status = saved.status as ArticleStatus
    form.published_at = saved.published_at
    slugTouched.value = true
    await nextTick()
    dirty.value = false
    message.value = {
      tone: 'ok',
      text: action === 'publish' ? 'Published.' : action === 'unpublish' ? 'Unpublished. It is a draft again.' : 'Draft saved.',
    }
    if (wasNew) await navigateTo(`/admin/articles/${saved.id}`, { replace: true })
  }
  catch (err) {
    const p = adminProblem(err)
    errors.value = p.fields
    message.value = { tone: 'bad', text: p.message }
  }
  finally {
    busy.value = null
  }
}

const confirmingDelete = ref(false)
async function remove() {
  if (!form.id) return
  if (!confirmingDelete.value) {
    confirmingDelete.value = true
    return
  }
  busy.value = 'delete'
  try {
    await adminApi.deleteArticle(form.id)
    dirty.value = false
    await navigateTo('/admin/articles')
  }
  catch (err) {
    message.value = { tone: 'bad', text: adminProblem(err).message }
    busy.value = null
  }
}

const fileInput = ref<HTMLInputElement | null>(null)
async function upload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  errors.value = { ...errors.value, hero_image: '' }
  if (file.size > IMAGE_MAX_BYTES) {
    errors.value = { ...errors.value, hero_image: 'Photos must be under 5 MB.' }
    return
  }
  busy.value = 'upload'
  try {
    const { url } = await adminApi.uploadImage(file)
    form.hero_image = url
  }
  catch (err) {
    errors.value = { ...errors.value, hero_image: adminProblem(err).message }
  }
  finally {
    busy.value = null
    if (fileInput.value) fileInput.value.value = ''
  }
}

// Warn before leaving with unsaved changes.
onBeforeRouteLeave(() => {
  if (dirty.value && !busy.value) return window.confirm('Leave without saving your changes?')
})
useEventListener('beforeunload', (e: BeforeUnloadEvent) => {
  if (dirty.value) e.preventDefault()
})

const field = 'w-full border border-iron/40 bg-salt px-3 py-2 text-ui'
</script>

<template>
  <form novalidate @submit.prevent="save(form.status, 'save')">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b-2 border-iron pb-4">
      <p class="text-ui">
        <span v-if="form.status === 'published'" class="font-semibold text-avocado">Published</span>
        <span v-else class="font-semibold text-iron/70">{{ form.id ? 'Draft' : 'New draft' }}</span>
        <NuxtLink
          v-if="form.id && form.status === 'published'"
          :to="`/articles/${form.slug}`"
          target="_blank"
          class="ml-3 font-semibold underline underline-offset-4"
        >
          View on site<span class="sr-only"> (opens in a new tab)</span>
        </NuxtLink>
      </p>
      <div class="flex flex-wrap items-center gap-3">
        <button type="submit" class="border border-iron px-4 py-2 text-ui font-semibold hover:bg-iron hover:text-salt" :disabled="!!busy">
          {{ busy === 'save' ? 'Saving…' : form.status === 'published' ? 'Save changes' : 'Save draft' }}
        </button>
        <button
          v-if="form.status !== 'published'"
          type="button"
          class="bg-avocado px-4 py-2 text-ui font-semibold text-salt hover:bg-iron"
          :disabled="!!busy"
          @click="save('published', 'publish')"
        >
          {{ busy === 'publish' ? 'Publishing…' : 'Publish' }}
        </button>
        <button v-else type="button" class="px-2 py-2 text-ui font-semibold underline underline-offset-4" :disabled="!!busy" @click="save('draft', 'unpublish')">
          {{ busy === 'unpublish' ? 'Unpublishing…' : 'Unpublish' }}
        </button>
      </div>
    </div>
    <p class="mt-3 min-h-[1.4em] text-ui" :class="message?.tone === 'bad' ? 'font-semibold text-chili' : 'text-avocado'" role="status" aria-live="polite">
      {{ message?.text }}
    </p>

    <div class="mt-4 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div class="min-w-0 space-y-6">
        <div>
          <label for="title" class="block text-ui font-semibold">Title</label>
          <!-- A one-line textarea that grows, so long titles wrap instead of scrolling sideways. -->
          <textarea
            id="title"
            v-model="form.title"
            rows="1"
            :maxlength="ARTICLE_LIMITS.title"
            class="mt-2 w-full resize-none border-b-2 border-iron/40 bg-transparent pb-1 font-display text-[1.75rem] leading-tight font-extrabold [field-sizing:content] focus:border-iron sm:text-h2"
            placeholder="What the article is about"
            :aria-invalid="errors.title ? 'true' : undefined"
            aria-describedby="title-error"
            @keydown.enter.prevent
          />
          <p id="title-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.title }}</p>
        </div>

        <div>
          <label for="dek" class="block text-ui font-semibold">Standfirst <span class="font-normal text-iron/70">(optional)</span></label>
          <textarea
            id="dek"
            v-model="form.dek"
            rows="2"
            :maxlength="ARTICLE_LIMITS.dek"
            :class="field"
            class="mt-2 text-body"
            placeholder="One or two sentences shown under the title and in link previews"
            aria-describedby="dek-error"
          />
          <p id="dek-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.dek }}</p>
        </div>

        <div>
          <div class="flex items-end justify-between gap-4">
            <label for="body" class="block text-ui font-semibold">Article</label>
            <div role="group" aria-label="Editor view" class="flex text-meta font-semibold">
              <button type="button" class="px-3 py-1.5" :class="tab === 'write' ? 'bg-iron text-salt' : 'underline underline-offset-4'" :aria-pressed="tab === 'write'" @click="tab = 'write'">Write</button>
              <button type="button" class="px-3 py-1.5" :class="tab === 'preview' ? 'bg-iron text-salt' : 'underline underline-offset-4'" :aria-pressed="tab === 'preview'" @click="tab = 'preview'">Preview</button>
            </div>
          </div>
          <textarea
            v-show="tab === 'write'"
            id="body"
            v-model="form.body_md"
            rows="22"
            :maxlength="ARTICLE_LIMITS.body"
            :class="field"
            class="mt-2 font-sans text-body leading-relaxed"
            placeholder="Write in Markdown. ## for a heading, **bold**, *italic*, - for a list, [link text](https://…)"
            :aria-invalid="errors.body_md ? 'true' : undefined"
            aria-describedby="body-help body-error"
          />
          <!-- renderMarkdown runs with raw HTML off and unsafe links dropped (app/utils/markdown.ts). -->
          <div
            v-show="tab === 'preview'"
            class="prose prose-lg mt-2 min-h-[24rem] max-w-measure border-t border-stone pt-4"
            v-html="preview"
          />
          <p id="body-help" class="mt-1 text-meta text-iron/70">Markdown. HTML is shown as plain text.</p>
          <p id="body-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.body_md }}</p>
        </div>
      </div>

      <aside class="space-y-8 lg:border-l lg:border-stone lg:pl-8">
        <div>
          <p id="photo-label" class="text-ui font-semibold">Photo</p>
          <img v-if="form.hero_image" :src="form.hero_image" alt="Article photo" class="mt-2 aspect-[4/3] w-full object-cover">
          <p v-else class="mt-2 text-meta text-iron/70">No photo. JPEG, PNG or WebP, under 5 MB.</p>
          <div class="mt-3 flex flex-wrap gap-4">
            <label class="cursor-pointer text-ui font-semibold underline underline-offset-4 focus-within:outline focus-within:outline-3 focus-within:outline-avocado">
              {{ busy === 'upload' ? 'Uploading…' : form.hero_image ? 'Replace photo' : 'Upload photo' }}
              <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" aria-labelledby="photo-label" :disabled="!!busy" @change="upload">
            </label>
            <button v-if="form.hero_image" type="button" class="text-ui font-semibold underline underline-offset-4" @click="form.hero_image = null">Remove photo</button>
          </div>
          <p class="mt-1 text-meta font-semibold text-chili" role="alert">{{ errors.hero_image }}</p>
        </div>

        <div>
          <label for="slug" class="block text-ui font-semibold">Web address</label>
          <div class="mt-2 flex items-center border border-iron/40 bg-salt text-ui">
            <span class="pl-3 text-iron/70" aria-hidden="true">/articles/</span>
            <input
              id="slug"
              v-model="form.slug"
              :maxlength="ARTICLE_LIMITS.slug"
              class="min-w-0 flex-1 bg-transparent py-2 pr-3"
              aria-describedby="slug-help slug-error"
              :aria-invalid="errors.slug ? 'true' : undefined"
              @input="slugTouched = true"
            >
          </div>
          <p id="slug-help" class="mt-1 text-meta text-iron/70">Changing it after publishing breaks old links.</p>
          <p id="slug-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.slug }}</p>
        </div>

        <div>
          <label for="tags" class="block text-ui font-semibold">Tags <span class="font-normal text-iron/70">(optional)</span></label>
          <input id="tags" v-model="form.tags" :class="field" class="mt-2" placeholder="takeout, pizza" aria-describedby="tags-help tags-error">
          <p id="tags-help" class="mt-1 text-meta text-iron/70">Separate with commas. Up to {{ ARTICLE_LIMITS.tags }}.</p>
          <p id="tags-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.tags }}</p>
        </div>

        <div v-if="form.id" class="border-t border-stone pt-6">
          <button type="button" class="text-ui font-semibold text-chili underline underline-offset-4" :disabled="busy === 'delete'" @click="remove" @blur="confirmingDelete = false">
            {{ confirmingDelete ? 'Press again to delete for good' : 'Delete article' }}
          </button>
        </div>
      </aside>
    </div>
  </form>
</template>
