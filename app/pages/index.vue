<script setup lang="ts">
// Temporary home page until the cover is built in phase 4.
const { data: recipes } = await useRecipeList({ limit: 12 })
</script>

<template>
  <div>
    <h1 class="text-h1 font-extrabold">Top-rated keto recipes</h1>
    <ul class="mt-10 grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 lg:grid-cols-4">
      <li v-for="(r, i) in recipes" :key="r.id">
        <RecipeCard :recipe="r" :eager="i < 4" />
      </li>
    </ul>
  </div>
</template>
