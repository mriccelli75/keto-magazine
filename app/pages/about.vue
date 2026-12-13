<script setup lang="ts">
const { data: sources, error } = await useSources()
useFailOnError(error)

const blogs = computed(() => (sources.value ?? []).filter(s => s.kind === 'blog'))
const channels = computed(() => (sources.value ?? []).filter(s => s.kind === 'youtube'))

useSeoMeta({
  title: 'About',
  description: 'How Keto Mag picks recipes, and the cooks and sites we feature.',
})
</script>

<template>
  <div class="max-w-measure">
    <SiteBreadcrumbs :items="[{ label: 'About' }]" />
    <PageIntro title="About Keto Mag" />

    <div class="prose-reading mt-8 space-y-5">
      <p>
        Keto Mag collects the best-rated keto recipes and videos on the web every morning and puts them in one place,
        with net carbs shown first. We also publish our own recipes and articles.
      </p>

      <h2 class="pt-6 font-display text-h3 font-bold">How we pick recipes</h2>
      <p>
        We rank recipes by their ratings, weighted by how many people rated them. A recipe rated 4.8 by 2,000 cooks ranks
        above one rated 5.0 by three. Newer recipes get a small boost, and so do Chinese, Italian and Mexican dishes,
        because takeout is what most people miss on keto.
      </p>

      <h2 class="pt-6 font-display text-h3 font-bold">We link, we don't copy</h2>
      <p>
        For recipes from other sites, we show the title, photo, rating, net carbs and time, plus a short summary we write
        ourselves. The ingredients and method stay on the cook's own site, and every recipe links there. Videos play
        through YouTube's own player.
      </p>
    </div>

    <section id="sources" aria-labelledby="sources-heading" class="mt-16 scroll-mt-8">
      <h2 id="sources-heading" class="text-h2 font-bold">Our sources</h2>
      <div class="mt-8 grid gap-10 sm:grid-cols-2">
        <div v-if="blogs.length">
          <h3 class="text-ui font-bold">Recipe sites</h3>
          <ul class="mt-3 space-y-2">
            <li v-for="s in blogs" :key="s.id">
              <a v-if="safeExternalUrl(s.base_url)" :href="safeExternalUrl(s.base_url)!" rel="noopener" class="text-avocado underline underline-offset-4">{{ s.name }}</a>
              <span v-else>{{ s.name }}</span>
            </li>
          </ul>
        </div>
        <div v-if="channels.length">
          <h3 class="text-ui font-bold">YouTube channels</h3>
          <ul class="mt-3 space-y-2">
            <li v-for="s in channels" :key="s.id">
              <a v-if="safeExternalUrl(s.base_url)" :href="safeExternalUrl(s.base_url)!" rel="noopener" class="text-avocado underline underline-offset-4">{{ s.name }}</a>
              <span v-else>{{ s.name }}</span>
            </li>
          </ul>
        </div>
      </div>
      <p class="mt-10 text-meta text-iron/70">
        If you run one of these sites and want your recipes removed, contact us and we'll stop featuring them within a day.
      </p>
    </section>
  </div>
</template>
