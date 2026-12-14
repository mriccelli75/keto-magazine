<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'admin' })

const route = useRoute()
const id = computed(() => String(route.params.id))
const { data: collection, error, status } = useAsyncData(() => `admin:collection:${id.value}`, () => adminApi.getCollection(id.value), { server: false })

useHead({ title: () => (collection.value ? `Edit: ${collection.value.title}` : 'Edit collection'), meta: [{ name: 'robots', content: 'noindex' }] })
</script>

<template>
  <div>
    <NuxtLink to="/admin/collections" class="text-meta font-semibold underline underline-offset-4">All collections</NuxtLink>
    <h1 class="sr-only">Edit collection</h1>
    <p v-if="status === 'pending'" class="mt-6 text-ui">Loading the collection…</p>
    <p v-else-if="error" class="mt-6 text-ui font-semibold text-chili" role="alert">{{ adminProblem(error).message }}</p>
    <CollectionEditor v-else-if="collection" :key="collection.id" class="mt-4" :initial="collection" />
  </div>
</template>
