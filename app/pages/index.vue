<script setup lang="ts">
definePageMeta({ flushFooter: true })

// The cover is the page; if videos or articles fail, those sections are left out.
const [{ data: cover, error: coverError }, { data: videos }, { data: articles }, { data: collections }] = await Promise.all([
  useCover(),
  useVideos({ limit: 8 }),
  useArticles(4),
  useCollectionList({ limit: 1, preview: 4, key: 'collections:home' }),
])
useFailOnError(coverError)

// The newest collection, with its first four recipes.
const collection = computed(() => collections.value?.[0] ?? null)

const story = computed(() => cover.value?.story ?? null)
const takeoutPicks = computed(() => cover.value?.takeout ?? [])

/**
 * Plain sections alternate between Salt and the wood-grain texture, counting only the sections
 * that render. The cover is first and stays plain; the Chili Takeout band isn't counted.
 */
const grain = computed(() => {
  const plain = [
    collection.value?.recipes.length ? 'collection' : null,
    videos.value?.length ? 'watch' : null,
    articles.value?.length ? 'reads' : null,
    cover.value?.more.length ? 'more' : null,
  ].filter(Boolean)
  return new Set(plain.filter((_, i) => i % 2 === 0))
})

useSeoMeta({
  title: '',
  description: 'The best-rated keto recipes on the web, picked daily, with net carbs up front. Plus Takeout, Made Keto: Chinese, Italian and Mexican favourites.',
})
</script>

<template>
  <div>
    <!-- Cover story and today's picks -->
    <div class="grid grid-cols-1 gap-12 pb-12 sm:pb-16 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-14">
      <article v-if="story" class="group relative flex flex-col">
        <div class="aspect-[4/3] overflow-hidden bg-stone">
          <img
            v-if="story.image_url"
            :src="story.image_url"
            alt=""
            width="1200"
            height="900"
            fetchpriority="high"
            referrerpolicy="no-referrer"
            class="size-full object-cover"
          >
        </div>
        <NetCarbBadge :grams="story.net_carbs_g" size="lg" class="relative -mt-14 self-start" />
        <h1 class="animate-cover-in mt-5 text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.015em] sm:text-[3.75rem] xl:text-cover">
          <NuxtLink :to="`/recipes/r/${story.slug}`" class="decoration-avocado decoration-4 underline-offset-8 group-hover:underline after:absolute after:inset-0">
            {{ story.title }}
          </NuxtLink>
        </h1>
        <p v-if="story.summary" class="mt-5 max-w-2xl font-sans text-body">{{ story.summary }}</p>
        <p v-if="story.source" class="mt-4 text-meta text-iron/70">From {{ story.source.name }}</p>
      </article>

      <MealPicks v-if="cover?.picks.length" :picks="cover.picks" class="lg:pt-2" />
    </div>

    <!-- Takeout, made keto: full-bleed Chili band -->
    <HomeSection v-if="takeoutPicks.length" aria-labelledby="takeout-heading" class="bg-chili text-salt">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="takeout-heading" class="text-[2.25rem] leading-none font-extrabold sm:text-h1">Takeout, made keto</h2>
        <NuxtLink to="/takeout" class="font-semibold underline underline-offset-4">See all takeout recipes</NuxtLink>
      </div>
      <ul class="mt-10 grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 lg:grid-cols-3">
        <li v-for="t in takeoutPicks" :key="t.cuisine">
          <p class="mb-3 font-display text-h3 font-bold">{{ cuisineByValue(t.cuisine)!.label }}</p>
          <RecipeCard :recipe="t.recipe" tone="inverse" />
        </li>
      </ul>
    </HomeSection>

    <!-- The newest collection -->
    <HomeSection v-if="collection?.recipes.length" :grain="grain.has('collection')" aria-labelledby="collection-heading">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="collection-heading" class="text-h2 font-bold">
          <NuxtLink :to="`/collections/${collection.slug}`" class="decoration-avocado decoration-[3px] underline-offset-[6px] hover:underline">{{ collection.title }}</NuxtLink>
        </h2>
        <NuxtLink to="/collections" class="font-semibold text-avocado underline underline-offset-4">See all collections</NuxtLink>
      </div>
      <p v-if="collection.dek" class="mt-3 max-w-measure font-sans text-body">{{ collection.dek }}</p>
      <RecipeGrid :recipes="collection.recipes" :eager="0" class="mt-10" />
      <NuxtLink
        v-if="collection.count > collection.recipes.length"
        :to="`/collections/${collection.slug}`"
        class="mt-12 inline-block border-2 border-iron px-5 py-3 text-ui font-bold hover:bg-iron hover:text-salt"
      >
        See all {{ collection.count }} in this collection
      </NuxtLink>
    </HomeSection>

    <!-- Video rail -->
    <HomeSection v-if="videos?.length" :grain="grain.has('watch')" aria-labelledby="watch-heading">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="watch-heading" class="text-h2 font-bold">Watch</h2>
        <NuxtLink to="/videos" class="font-semibold text-avocado underline underline-offset-4">See all videos</NuxtLink>
      </div>
      <ul class="-mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-6 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8">
        <li v-for="v in videos" :key="v.id" class="w-72 shrink-0 snap-start sm:w-80">
          <VideoCard :video="v" />
        </li>
      </ul>
    </HomeSection>

    <!-- Our articles, when there are any -->
    <HomeSection v-if="articles?.length" :grain="grain.has('reads')" aria-labelledby="reads-heading">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="reads-heading" class="text-h2 font-bold">From Keto Mag</h2>
        <NuxtLink to="/articles" class="font-semibold text-avocado underline underline-offset-4">See all articles</NuxtLink>
      </div>
      <ul class="mt-8 grid gap-10 md:grid-cols-2">
        <li v-for="a in articles" :key="a.id" class="group relative">
          <h3 class="text-h3 font-bold">
            <NuxtLink :to="`/articles/${a.slug}`" class="decoration-avocado decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0">{{ a.title }}</NuxtLink>
          </h3>
          <p v-if="a.dek" class="mt-2 font-sans">{{ a.dek }}</p>
        </li>
      </ul>
    </HomeSection>

    <!-- More recipes -->
    <HomeSection v-if="cover?.more.length" :grain="grain.has('more')" aria-labelledby="more-heading">
      <div class="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="more-heading" class="text-h2 font-bold">More top-rated recipes</h2>
        <NuxtLink to="/recipes" class="font-semibold text-avocado underline underline-offset-4">See all recipes</NuxtLink>
      </div>
      <RecipeGrid :recipes="cover.more" :eager="0" class="mt-10" />
    </HomeSection>
  </div>
</template>
