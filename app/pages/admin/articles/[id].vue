<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const route = useRoute()
const id = computed(() => String(route.params.id))
const { data: article, error, status } = useAsyncData(() => `admin:article:${id.value}`, () => adminApi.getArticle(id.value), { server: false })

useHead({ title: () => (article.value ? `Edit: ${article.value.title}` : 'Edit article'), meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <div>
    <NuxtLink to="/admin/articles" class="text-meta font-semibold underline underline-offset-4">All articles</NuxtLink>
    <h1 class="sr-only">Edit article</h1>
    <p v-if="status === 'pending'" class="mt-6 text-ui">Loading the article…</p>
    <p v-else-if="error" class="mt-6 text-ui font-semibold text-chili" role="alert">{{ adminProblem(error).message }}</p>
    <ArticleEditor v-else-if="article" :key="article.id" class="mt-4" :initial="article" />
  </div>
</template>
