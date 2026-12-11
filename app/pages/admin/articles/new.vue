<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'New article', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <div>
    <NuxtLink to="/admin/articles" class="text-meta font-semibold underline underline-offset-4">All articles</NuxtLink>
    <h1 class="sr-only">New article</h1>
    <ArticleEditor class="mt-4" />
  </div>
</template>
