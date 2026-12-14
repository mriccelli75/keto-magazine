<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })
useHead({ title: 'New collection', meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <div>
    <NuxtLink to="/admin/collections" class="text-meta font-semibold underline underline-offset-4">All collections</NuxtLink>
    <h1 class="sr-only">New collection</h1>
    <CollectionEditor class="mt-4" />
  </div>
</template>
