<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Collections', meta: [{ name: 'robots', content: 'noindex' }] })

const { data: collections, status, error } = useAdminCollections()
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
</script>

<template>
  <div>
    <div class="flex flex-wrap items-baseline justify-between gap-4">
      <h1 class="text-h2 font-extrabold sm:text-h1">Collections</h1>
      <NuxtLink to="/admin/collections/new" class="bg-avocado px-5 py-2.5 text-ui font-semibold text-salt hover:bg-iron">New collection</NuxtLink>
    </div>
    <p class="mt-2 max-w-2xl text-ui text-iron/80">Roundups of recipes with your intro and a note on each, such as “Keto pizza crusts, ranked”.</p>

    <p v-if="status === 'pending'" class="mt-8 text-ui">Loading collections…</p>
    <p v-else-if="error" class="mt-8 text-ui font-semibold text-chili" role="alert">{{ adminProblem(error).message }}</p>
    <p v-else-if="!collections?.length" class="mt-8 max-w-xl text-body">No collections yet. Start with <NuxtLink to="/admin/collections/new" class="font-semibold underline underline-offset-4">New collection</NuxtLink>: you can save it as a draft and publish later.</p>
    <ul v-else class="mt-8 border-t-2 border-iron">
      <li v-for="c in collections" :key="c.id" class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone py-4">
        <NuxtLink :to="`/admin/collections/${c.id}`" class="font-display text-h3 font-bold underline-offset-4 hover:underline">{{ c.title }}</NuxtLink>
        <p class="flex gap-4 text-meta">
          <span class="text-iron/70">{{ c.count }} {{ c.count === 1 ? 'recipe' : 'recipes' }}</span>
          <span v-if="c.status === 'published'" class="font-semibold text-avocado">Published {{ date(c.published_at) }}</span>
          <span v-else class="font-semibold text-iron/70">Draft</span>
        </p>
      </li>
    </ul>
  </div>
</template>
