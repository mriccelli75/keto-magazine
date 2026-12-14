<script setup lang="ts">
import { COLLECTION_LIMITS, slugify, type ArticleStatus } from '#shared/utils/admin'

/** A recipe as the editor shows it: enough to recognise it, plus whether it's hidden on the site. */
interface PickedRecipe {
  id: string
  slug: string
  title: string
  image_url: string | null
  net_carbs_g: number | null
  hidden: boolean
  source: { name: string } | null
}

interface Item {
  recipe: PickedRecipe
  note: string
}

const props = defineProps<{
  initial?: {
    id: string
    title: string
    slug: string
    dek: string | null
    intro_md: string
    ranked: boolean
    status: string
    published_at: string | null
    items: { note: string | null, recipe: PickedRecipe }[]
  }
}>()

const L = COLLECTION_LIMITS

const form = reactive({
  id: props.initial?.id ?? null as string | null,
  title: props.initial?.title ?? '',
  slug: props.initial?.slug ?? '',
  dek: props.initial?.dek ?? '',
  intro_md: props.initial?.intro_md ?? '',
  ranked: props.initial?.ranked ?? false,
  status: (props.initial?.status === 'published' ? 'published' : 'draft') as ArticleStatus,
  items: (props.initial?.items ?? []).map(i => ({ recipe: i.recipe, note: i.note ?? '' })) as Item[],
})

// The web address follows the title until you edit it yourself (or the collection has been saved).
const slugTouched = ref(Boolean(form.id))
watch(() => form.title, (t) => {
  if (!slugTouched.value) form.slug = slugify(t)
})

const introTab = ref<'write' | 'preview'>('write')
const introPreview = computed(() => renderMarkdown(form.intro_md || '_No intro yet._'))

// Finding recipes to add ------------------------------------------------------------------

const q = ref('')
const qDebounced = refDebounced(q, 300)
const { data: found, status: searchStatus } = useAsyncData(
  () => `admin:collection-search:${qDebounced.value}`,
  () => adminApi.searchRecipes(qDebounced.value),
  { server: false, watch: [qDebounced] },
)
// A problem with the list is out of date once the list changes.
watch(() => form.items.length, () => {
  if (errors.value.items) errors.value = { ...errors.value, items: '' }
})

const inList = computed(() => new Set(form.items.map(i => i.recipe.id)))
const full = computed(() => form.items.length >= L.items)

function add(r: PickedRecipe) {
  if (inList.value.has(r.id) || full.value) return
  form.items.push({ recipe: r, note: '' })
  announce(`Added “${r.title}”. ${form.items.length} in the collection.`)
}

function move(index: number, by: -1 | 1) {
  const to = index + by
  if (to < 0 || to >= form.items.length) return
  const [item] = form.items.splice(index, 1)
  form.items.splice(to, 0, item!)
  announce(`Moved “${item!.recipe.title}” to number ${to + 1}.`)
  // Keep focus on the same button of the moved item, so it can be pressed again.
  void nextTick(() => document.getElementById(`move-${by < 0 ? 'up' : 'down'}-${item!.recipe.id}`)?.focus())
}

function removeItem(index: number) {
  const [item] = form.items.splice(index, 1)
  announce(`Removed “${item!.recipe.title}”.`)
}

const listStatus = ref('')
function announce(text: string) {
  listStatus.value = text
}

// Saving ------------------------------------------------------------------------------------

const errors = ref<Record<string, string>>({})
const message = ref<{ text: string, tone: 'ok' | 'bad' } | null>(null)
const busy = ref<null | 'save' | 'publish' | 'unpublish' | 'delete'>(null)
const dirty = ref(false)
watch(form, () => (dirty.value = true), { deep: true })

function payload(status: ArticleStatus) {
  return {
    title: form.title,
    slug: form.slug,
    dek: form.dek || null,
    intro_md: form.intro_md,
    ranked: form.ranked,
    status,
    items: form.items.map(i => ({ recipe_id: i.recipe.id, note: i.note })),
  }
}

async function save(status: ArticleStatus, action: 'save' | 'publish' | 'unpublish') {
  busy.value = action
  errors.value = {}
  message.value = null
  try {
    const saved = form.id
      ? await adminApi.saveCollection(form.id, payload(status))
      : await adminApi.createCollection(payload(status))
    const wasNew = !form.id
    form.id = saved.id
    form.status = saved.status as ArticleStatus
    slugTouched.value = true
    await nextTick()
    dirty.value = false
    message.value = {
      tone: 'ok',
      text: action === 'publish' ? 'Published.' : action === 'unpublish' ? 'Unpublished. It is a draft again.' : 'Saved.',
    }
    if (wasNew) await navigateTo(`/admin/collections/${saved.id}`, { replace: true })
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
    await adminApi.deleteCollection(form.id)
    dirty.value = false
    await navigateTo('/admin/collections')
  }
  catch (err) {
    message.value = { tone: 'bad', text: adminProblem(err).message }
    busy.value = null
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
const link = 'underline underline-offset-4 disabled:text-iron/40 disabled:no-underline'
</script>

<template>
  <form novalidate @submit.prevent="save(form.status, 'save')">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b-2 border-iron pb-4">
      <p class="text-ui">
        <span v-if="form.status === 'published'" class="font-semibold text-avocado">Published</span>
        <span v-else class="font-semibold text-iron/70">{{ form.id ? 'Draft' : 'New draft' }}</span>
        <NuxtLink
          v-if="form.id && form.status === 'published'"
          :to="`/collections/${form.slug}`"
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
          <textarea
            id="title"
            v-model="form.title"
            rows="1"
            :maxlength="L.title"
            class="mt-2 w-full resize-none border-b-2 border-iron/40 bg-transparent pb-1 font-display text-[1.75rem] leading-tight font-extrabold [field-sizing:content] focus:border-iron sm:text-h2"
            placeholder="e.g. Keto pizza crusts, ranked"
            :aria-invalid="errors.title ? 'true' : undefined"
            aria-describedby="title-error"
            @keydown.enter.prevent
          />
          <p id="title-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.title }}</p>
        </div>

        <div>
          <label for="dek" class="block text-ui font-semibold">Standfirst <span class="font-normal text-iron/70">(optional)</span></label>
          <textarea id="dek" v-model="form.dek" rows="2" :maxlength="L.dek" :class="field" class="mt-2 text-body" placeholder="One or two sentences shown under the title and in link previews" aria-describedby="dek-error" />
          <p id="dek-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.dek }}</p>
        </div>

        <div>
          <div class="flex items-end justify-between gap-4">
            <label for="intro" class="block text-ui font-semibold">Intro <span class="font-normal text-iron/70">(optional)</span></label>
            <div role="group" aria-label="Intro view" class="flex text-meta font-semibold">
              <button type="button" class="px-3 py-1.5" :class="introTab === 'write' ? 'bg-iron text-salt' : 'underline underline-offset-4'" :aria-pressed="introTab === 'write'" @click="introTab = 'write'">Write</button>
              <button type="button" class="px-3 py-1.5" :class="introTab === 'preview' ? 'bg-iron text-salt' : 'underline underline-offset-4'" :aria-pressed="introTab === 'preview'" @click="introTab = 'preview'">Preview</button>
            </div>
          </div>
          <textarea
            v-show="introTab === 'write'"
            id="intro"
            v-model="form.intro_md"
            rows="6"
            :maxlength="L.intro"
            :class="field"
            class="mt-2 font-sans text-body leading-relaxed"
            placeholder="What these recipes have in common and how you picked them. Markdown."
            aria-describedby="intro-error"
          />
          <!-- renderMarkdown runs with raw HTML off and unsafe links dropped (app/utils/markdown.ts). -->
          <div v-show="introTab === 'preview'" class="prose prose-lg mt-2 min-h-[10rem] max-w-measure border-t border-stone pt-4" v-html="introPreview" />
          <p id="intro-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.intro_md }}</p>
        </div>

        <!-- The recipes, in order -->
        <fieldset>
          <legend class="font-display text-h3 font-bold">Recipes <span class="font-sans text-ui font-normal text-iron/70">({{ form.items.length }} of up to {{ L.items }})</span></legend>
          <p class="mt-1 text-meta text-iron/70">
            Add at least {{ L.minPublished }} to publish. Write each note in your own words: why it's here, what makes it good.
          </p>
          <p id="items-error" class="mt-2 text-ui font-semibold text-chili" role="alert">{{ errors.items }}</p>
          <p class="sr-only" role="status" aria-live="polite">{{ listStatus }}</p>

          <p v-if="!form.items.length" class="mt-4 border-y border-stone py-6 text-ui text-iron/70">No recipes yet. Search for one below and add it.</p>
          <ol v-else class="mt-4 border-t-2 border-iron">
            <li v-for="(item, i) in form.items" :key="item.recipe.id" class="grid grid-cols-[2.5rem_72px_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-stone py-4">
              <span class="font-display text-h3 leading-none font-black tabular-nums" :class="form.ranked ? 'text-iron' : 'text-iron/30'" aria-hidden="true">{{ i + 1 }}</span>
              <img v-if="item.recipe.image_url" :src="item.recipe.image_url" alt="" width="72" height="90" loading="lazy" referrerpolicy="no-referrer" class="h-[90px] w-[72px] object-cover">
              <div v-else class="h-[90px] w-[72px] bg-stone" />
              <div class="min-w-0">
                <p class="font-display text-[1.0625rem] leading-snug font-bold">{{ item.recipe.title }}</p>
                <p class="mt-0.5 text-meta text-iron/70">
                  {{ item.recipe.source?.name ?? 'Unknown source' }}<template v-if="item.recipe.net_carbs_g !== null">, {{ Number(item.recipe.net_carbs_g) }}g net carbs</template>
                  <strong v-if="item.recipe.hidden" class="ml-2 text-chili">Hidden: readers won't see it</strong>
                </p>
                <label :for="`note-${item.recipe.id}`" class="mt-3 block text-meta font-semibold">Note</label>
                <textarea
                  :id="`note-${item.recipe.id}`"
                  v-model="item.note"
                  rows="2"
                  :maxlength="L.note"
                  :class="field"
                  class="mt-1"
                  placeholder="e.g. The crispiest base here, and it holds up to a full load of toppings."
                />
                <p class="mt-1 text-meta text-iron/70">{{ item.note.length }} / {{ L.note }}</p>
                <div class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-meta font-semibold">
                  <button :id="`move-up-${item.recipe.id}`" type="button" :class="link" :disabled="i === 0" @click="move(i, -1)">Move up<span class="sr-only">: {{ item.recipe.title }}</span></button>
                  <button :id="`move-down-${item.recipe.id}`" type="button" :class="link" :disabled="i === form.items.length - 1" @click="move(i, 1)">Move down<span class="sr-only">: {{ item.recipe.title }}</span></button>
                  <button type="button" class="text-chili underline underline-offset-4" @click="removeItem(i)">Remove<span class="sr-only"> {{ item.recipe.title }}</span></button>
                </div>
              </div>
            </li>
          </ol>

          <div class="mt-8">
            <label for="recipe-search" class="block text-ui font-semibold">Add a recipe</label>
            <input id="recipe-search" v-model="q" type="search" :class="field" class="mt-2 max-w-xl" placeholder="Search by title, e.g. pizza" :disabled="full">
            <p v-if="full" class="mt-2 text-meta">The collection is full. Remove a recipe to add another.</p>
            <ul v-else class="mt-3 max-h-[28rem] overflow-y-auto border-t border-stone" :aria-busy="searchStatus === 'pending'">
              <li v-for="r in found ?? []" :key="r.id" class="flex items-center gap-4 border-b border-stone py-2.5" :class="{ 'opacity-60': r.hidden }">
                <img v-if="r.image_url" :src="r.image_url" alt="" width="48" height="60" loading="lazy" referrerpolicy="no-referrer" class="h-[60px] w-[48px] shrink-0 object-cover">
                <div v-else class="h-[60px] w-[48px] shrink-0 bg-stone" />
                <div class="min-w-0 flex-1">
                  <p class="text-ui leading-snug font-semibold">{{ r.title }}</p>
                  <p class="text-meta text-iron/70">
                    {{ r.source?.name ?? 'Unknown source' }}<template v-if="r.net_carbs_g !== null">, {{ Number(r.net_carbs_g) }}g net carbs</template>
                    <strong v-if="r.hidden" class="ml-2 text-iron">Hidden</strong>
                  </p>
                </div>
                <span v-if="inList.has(r.id)" class="text-meta font-semibold text-avocado">Added</span>
                <button v-else type="button" class="shrink-0 border border-iron px-3 py-1.5 text-meta font-semibold hover:bg-iron hover:text-salt" @click="add(r)">
                  Add<span class="sr-only"> {{ r.title }}</span>
                </button>
              </li>
              <li v-if="searchStatus !== 'pending' && !found?.length" class="py-3 text-ui">No recipes match “{{ q }}”.</li>
            </ul>
          </div>
        </fieldset>
      </div>

      <aside class="space-y-8 lg:border-l lg:border-stone lg:pl-8">
        <div>
          <label class="flex items-start gap-3 text-ui">
            <input v-model="form.ranked" type="checkbox" class="mt-1 size-5 accent-avocado">
            <span><span class="font-semibold">Ranked list</span><br><span class="text-meta text-iron/70">Numbers the recipes 1, 2, 3 on the page. Leave off for a list in no particular order.</span></span>
          </label>
        </div>

        <div>
          <label for="slug" class="block text-ui font-semibold">Web address</label>
          <div class="mt-2 flex items-center border border-iron/40 bg-salt text-ui">
            <span class="pl-3 text-iron/70" aria-hidden="true">/collections/</span>
            <input
              id="slug"
              v-model="form.slug"
              :maxlength="L.slug"
              class="min-w-0 flex-1 bg-transparent py-2 pr-3"
              aria-describedby="slug-help slug-error"
              :aria-invalid="errors.slug ? 'true' : undefined"
              @input="slugTouched = true"
            >
          </div>
          <p id="slug-help" class="mt-1 text-meta text-iron/70">Changing it after publishing breaks old links.</p>
          <p id="slug-error" class="mt-1 text-meta font-semibold text-chili">{{ errors.slug }}</p>
        </div>

        <div v-if="form.id" class="border-t border-stone pt-6">
          <button type="button" class="text-ui font-semibold text-chili underline underline-offset-4" :disabled="busy === 'delete'" @click="remove" @blur="confirmingDelete = false">
            {{ confirmingDelete ? 'Press again to delete for good' : 'Delete collection' }}
          </button>
          <p class="mt-1 text-meta text-iron/70">The recipes stay on the site.</p>
        </div>
      </aside>
    </div>
  </form>
</template>
