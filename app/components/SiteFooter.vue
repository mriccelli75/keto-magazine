<script setup lang="ts">
const year = new Date().getFullYear()
</script>

<template>
  <footer class="bg-avocado text-salt">
    <div class="mx-auto grid max-w-page gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1fr_auto]">
      <div class="max-w-md">
        <p class="font-display text-h3 font-black tracking-[-0.02em]">Keto Mag</p>
        <p class="mt-3 font-sans text-[1.0625rem] leading-relaxed">
          The best-rated keto recipes on the web, picked daily, plus our own. Every outside recipe links
          back to the cook who wrote it.
        </p>
      </div>

      <nav aria-label="Footer">
        <ul class="grid grid-cols-2 gap-x-10 gap-y-2 text-ui font-semibold">
          <li><NuxtLink to="/recipes" class="underline-offset-4 hover:underline">Recipes</NuxtLink></li>
          <li><NuxtLink to="/about" class="underline-offset-4 hover:underline">About</NuxtLink></li>
          <li><NuxtLink to="/takeout" class="underline-offset-4 hover:underline">Takeout</NuxtLink></li>
          <li><NuxtLink to="/about#sources" class="underline-offset-4 hover:underline">Our sources</NuxtLink></li>
          <li><NuxtLink to="/videos" class="underline-offset-4 hover:underline">Videos</NuxtLink></li>
          <li><NuxtLink to="/articles" class="underline-offset-4 hover:underline">Articles</NuxtLink></li>
          <li><NuxtLink to="/calculator" class="underline-offset-4 hover:underline">Carb calculator</NuxtLink></li>
          <li><NuxtLink to="/collections" class="underline-offset-4 hover:underline">Collections</NuxtLink></li>
        </ul>
      </nav>

      <p class="text-meta text-salt/80 md:col-span-2">© {{ year }} Keto Mag</p>
    </div>
  </footer>
</template>

<style scoped>
/* Focus ring in Salt so it shows on the Avocado band. */
footer :focus-visible {
  outline-color: var(--color-salt);
}
</style>
