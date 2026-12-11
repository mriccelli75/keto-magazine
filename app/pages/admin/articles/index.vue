<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'Articles', meta: [{ name: 'robots', content: 'noindex' }] })

const { data: articles, status, error } = useAdminArticles()
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
</script>

<template>
  <div>
    <div class="flex flex-wrap items-baseline justify-between gap-4">
      <h1 class="text-h2 font-extrabold sm:text-h1">Articles</h1>
      <NuxtLink to="/admin/articles/new" class="bg-avocado px-5 py-2.5 text-ui font-semibold text-salt hover:bg-iron">New article</NuxtLink>
    </div>

    <p v-if="status === 'pending'" class="mt-8 text-ui">Loading articles…</p>
    <p v-else-if="error" class="mt-8 text-ui font-semibold text-chili" role="alert">{{ adminProblem(error).message }}</p>
    <p v-else-if="!articles?.length" class="mt-8 max-w-xl text-body">No articles yet. Start with <NuxtLink to="/admin/articles/new" class="font-semibold underline underline-offset-4">New article</NuxtLink>: you can save it as a draft and publish later.</p>
    <ul v-else class="mt-8 border-t-2 border-iron">
      <li v-for="a in articles" :key="a.id" class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone py-4">
        <NuxtLink :to="`/admin/articles/${a.id}`" class="font-display text-h3 font-bold underline-offset-4 hover:underline">{{ a.title }}</NuxtLink>
        <p class="text-meta">
          <span v-if="a.status === 'published'" class="font-semibold text-avocado">Published {{ date(a.published_at) }}</span>
          <span v-else class="font-semibold text-iron/70">Draft</span>
        </p>
      </li>
    </ul>
  </div>
</template>
