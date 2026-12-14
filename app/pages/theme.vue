<script setup lang="ts">
import type { RecipeCardData } from '~/composables/useRecipes'
import type { Crumb } from '~/utils/breadcrumbs'

/**
 * The design system, as it actually renders: tokens from app/assets/css/main.css and the real
 * components. Public so it can be checked on the live site and on previews, but kept out of
 * search results (noindex here and an X-Robots-Tag header in nuxt.config.ts) and the sitemap.
 */
useSeoMeta({
  title: 'Theme',
  description: 'The Keto Mag design system: colour, type, the net-carb badge and components.',
  robots: 'noindex, nofollow',
})

const { data: recipes, error: recipesError } = await useRecipeList({ limit: 5, key: 'theme:recipes' })
const { data: videos, error: videosError } = await useVideos({ limit: 2 })

const SECTIONS = [
  { id: 'colour', title: 'Colour' },
  { id: 'type', title: 'Type' },
  { id: 'badge', title: 'Net-carb badge' },
  { id: 'actions', title: 'Links and buttons' },
  { id: 'fields', title: 'Form fields' },
  { id: 'filters', title: 'Filters' },
  { id: 'cards', title: 'Cards' },
  { id: 'furniture', title: 'Page furniture' },
  { id: 'icons', title: 'Icons' },
  { id: 'layout', title: 'Layout and motion' },
]

const PALETTE = [
  { name: 'Salt', token: 'salt', hex: '#FBFBF8', use: 'Page background', swatch: 'bg-salt', contrast: 'Background for everything' },
  { name: 'Cast Iron', token: 'iron', hex: '#1E2321', use: 'Text and nav', swatch: 'bg-iron', contrast: '15.4:1 on Salt' },
  { name: 'Avocado', token: 'avocado', hex: '#3E5B2E', use: 'Brand, links, buttons, section bands', swatch: 'bg-avocado', contrast: '7.4:1 on Salt' },
  { name: 'Yolk', token: 'yolk', hex: '#F2B33D', use: 'Net-carb badge only', swatch: 'bg-yolk', contrast: 'Cast Iron on Yolk is 8.6:1' },
  { name: 'Chili', token: 'chili', hex: '#C23B2A', use: 'Takeout, made keto. Use sparingly', swatch: 'bg-chili', contrast: '5.1:1 on Salt' },
  { name: 'Stone', token: 'stone', hex: '#D9DCD6', use: 'Dividers, inactive filters, empty images', swatch: 'bg-stone', contrast: 'Not for text' },
]

const SCALE = [
  { token: 'text-cover', size: '72px', leading: '1.05', cls: 'font-display text-cover font-extrabold', sample: 'Orange chicken, minus the sugar' },
  { token: 'text-h1', size: '48px', leading: '1.1', cls: 'font-display text-h1 font-extrabold', sample: 'Takeout, made keto' },
  { token: 'text-h2', size: '36px', leading: '1.15', cls: 'font-display text-h2 font-bold', sample: 'Dinner tonight' },
  { token: 'text-h3', size: '24px', leading: '1.25', cls: 'font-display text-h3 font-bold', sample: 'Watch before you cook' },
  { token: 'text-card', size: '21px', leading: '1.25', cls: 'font-display text-card font-bold', sample: 'Keto egg roll in a bowl' },
  { token: 'text-body', size: '19px', leading: '1.55', cls: 'font-sans text-body', sample: 'Fried rice is mostly about the wok and the leftovers. Cauliflower rice holds more water, so it needs a hotter pan and less time than you think.' },
  { token: 'text-ui', size: '16px', leading: '1.4', cls: 'font-sans text-ui font-semibold', sample: 'Get the recipe' },
  { token: 'text-meta', size: '14px', leading: '1.4', cls: 'font-sans text-meta text-iron/70', sample: 'Diet Doctor, 30 min, 4.8 (65 reviews)' },
]

const WEIGHTS = {
  display: [300, 400, 700, 900],
  sans: [200, 400, 600, 800],
}

const BUTTONS = [
  { label: 'Save recipe', note: 'Primary button', cls: 'bg-avocado px-4 py-2.5 text-ui font-semibold text-salt hover:bg-iron' },
  { label: 'Add a part', note: 'Secondary button', cls: 'border border-iron px-4 py-2.5 text-ui font-semibold hover:bg-iron hover:text-salt' },
  { label: 'Save recipe', note: 'Disabled', cls: 'bg-avocado px-4 py-2.5 text-ui font-semibold text-salt disabled:bg-stone disabled:text-iron/60', disabled: true },
]

const ICONS = [
  { name: 'heroicons:magnifying-glass-20-solid', use: 'Search' },
  { name: 'heroicons:x-mark-20-solid', use: 'Clear search' },
  { name: 'heroicons:clock-16-solid', use: 'Recipe time' },
  { name: 'heroicons:star-16-solid', use: 'Rating' },
  { name: 'heroicons:arrow-right-20-solid', use: 'Get the recipe' },
]

const searchQuery = ref('')
async function onSearch(q: string) {
  await navigateTo({ path: '/search', query: { q } })
}

const filterOptions = [
  { label: 'Any', to: '/theme#filters', active: false },
  { label: 'Under 5g', to: '/theme#filters', active: true },
  { label: 'Under 10g', to: '/theme#filters', active: false },
]

const crumbs: Crumb[] = [{ label: 'Recipes', to: '/recipes' }, { label: 'Keto egg roll in a bowl' }]

// Edge cases built from the first real recipe.
const edgeCases = computed<{ label: string, recipe: RecipeCardData }[]>(() => {
  const base = recipes.value?.[0]
  if (!base) return []
  return [
    { label: 'No photo', recipe: { ...base, id: 'edge-photo', image_url: null } },
    { label: 'No rating yet', recipe: { ...base, id: 'edge-rating', rating: null, review_count: 0 } },
    { label: 'Long title, no time', recipe: { ...base, id: 'edge-title', total_time_min: null, title: 'Slow cooker beef barbacoa burrito bowls with cilantro lime cauliflower rice and quick pickled onions' } },
    { label: 'Net carbs unknown', recipe: { ...base, id: 'edge-carbs', net_carbs_g: null } },
  ]
})

const picks = computed(() =>
  (recipes.value ?? []).slice(0, MEALS.length).map((recipe, i) => ({ meal: MEALS[i]!.value, recipe })),
)

// Remounting the headline restarts its animation.
const replays = ref(0)
</script>

<template>
  <div class="space-y-20 pb-24 sm:space-y-28">
    <div class="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
      <PageIntro
        title="Theme"
        dek="The Keto Mag design system as it renders on the site: colour, type, the net-carb badge and the components built from them. Everything here is the real thing, not a picture of it."
      />
      <NetCarbBadge :grams="4" size="lg" class="shrink-0 self-start sm:self-end" />
    </div>

    <nav aria-label="On this page" class="-mt-8 sm:-mt-12">
      <ul class="-mx-2 flex flex-wrap">
        <li v-for="s in SECTIONS" :key="s.id">
          <a :href="`#${s.id}`" class="block px-2 py-2 text-ui font-semibold text-avocado underline underline-offset-4 hover:text-iron">{{ s.title }}</a>
        </li>
      </ul>
    </nav>

    <ThemeSection id="colour" title="Colour" note="Six colours, taken from the ingredients. Use the utilities (bg-avocado, text-iron …), never a hex value inline.">
      <ul class="grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 xl:grid-cols-3">
        <li v-for="c in PALETTE" :key="c.token">
          <div class="h-24 border border-stone" :class="c.swatch" />
          <p class="mt-3 font-bold">{{ c.name }}</p>
          <p class="text-meta text-iron/70">{{ c.hex }}, <code>{{ c.token }}</code></p>
          <p class="mt-1 text-meta">{{ c.use }}. {{ c.contrast }}.</p>
        </li>
      </ul>
      <p class="mt-10 max-w-prose">
        <span class="text-iron/70">Muted text is <code>text-iron/70</code>, 5.8:1 on Salt.</span>
        It's the only tint of Cast Iron used for text. Don't add a new grey.
      </p>
    </ThemeSection>

    <ThemeSection id="texture" title="Wood grain" note="A light texture of long, wavy grain lines, like a pale cutting board. On the home page, the plain sections alternate between Salt and wood grain. Solid colour bands like Takeout stay flat.">
      <div class="grid gap-6 min-[480px]:grid-cols-2">
        <div class="border border-stone p-6 py-16">
          <p class="font-bold">Salt</p>
          <p class="mt-1 text-meta text-iron/70"><code>bg-salt</code></p>
        </div>
        <div class="bg-grain border border-stone p-6 py-16">
          <p class="font-bold">Wood grain</p>
          <p class="mt-1 text-meta text-iron/70"><code>bg-grain</code></p>
        </div>
      </div>
      <p class="mt-6 max-w-prose">Use it on the home page only, through <code>&lt;HomeSection grain&gt;</code>. Home sections are full-width bands spaced by their own top and bottom padding, with no margins between them, so the bands meet edge to edge.</p>
    </ThemeSection>

    <ThemeSection id="type" title="Type" note="Merriweather for headings and the wordmark. Bricolage Grotesque for everything else, including the net-carb numerals.">
      <div class="grid gap-10 md:grid-cols-2">
        <div>
          <p class="text-meta text-iron/70"><code>font-display</code>, Merriweather</p>
          <ul class="mt-3 space-y-1 font-display text-h3">
            <li v-for="w in WEIGHTS.display" :key="w" :style="{ fontWeight: w }">Carnitas {{ w }}</li>
          </ul>
        </div>
        <div>
          <p class="text-meta text-iron/70"><code>font-sans</code>, Bricolage Grotesque</p>
          <ul class="mt-3 space-y-1 font-sans text-h3">
            <li v-for="w in WEIGHTS.sans" :key="w" :style="{ fontWeight: w }">Carnitas {{ w }}</li>
          </ul>
        </div>
      </div>

      <dl class="mt-12 divide-y divide-stone border-y border-stone">
        <div v-for="t in SCALE" :key="t.token" class="grid gap-2 py-6 md:grid-cols-[9rem_1fr] md:gap-6">
          <dt class="text-meta text-iron/70">
            <code class="text-iron">{{ t.token }}</code><br>{{ t.size }}, line-height {{ t.leading }}
          </dt>
          <dd class="min-w-0 break-words" :class="t.cls">{{ t.sample }}</dd>
        </div>
      </dl>

      <div class="mt-12">
        <p class="text-meta text-iron/70"><code>prose-reading</code>: article text, 19px, capped at 68 characters a line</p>
        <p class="prose-reading mt-3">
          Lo mein is a noodle dish, so the noodle matters most. Shirataki noodles need rinsing, a dry pan and a few minutes on their own before anything else goes in. Skip that and the sauce slides off. Do it and they take on the soy, sesame and garlic like the real thing.
        </p>
      </div>

      <div class="mt-12">
        <p class="text-meta text-iron/70">Wordmark</p>
        <p class="mt-3 font-display text-[2.5rem] leading-none font-black tracking-[-0.02em]">Keto Mag</p>
      </div>
    </ThemeSection>

    <ThemeSection id="badge" title="Net-carb badge" note="The signature element. Small in lists, medium on cards, large for the cover story. It's the only place Yolk appears.">
      <div class="flex flex-wrap items-end gap-8">
        <div v-for="b in [{ g: 1, size: 'sm' }, { g: 2.75, size: 'sm' }, { g: 4, size: 'md' }, { g: 15, size: 'md' }, { g: 7, size: 'lg' }] as const" :key="`${b.g}-${b.size}`">
          <NetCarbBadge :grams="b.g" :size="b.size" />
          <p class="mt-2 text-meta text-iron/70"><code>{{ b.size }}</code>, {{ b.g }}g</p>
        </div>
        <div>
          <NetCarbBadge :grams="null" />
          <p class="mt-2 text-meta text-iron/70">Unknown</p>
        </div>
      </div>
    </ThemeSection>

    <ThemeSection id="actions" title="Links and buttons" note="Buttons say exactly what they do. Press Tab to see the focus ring: 3px Avocado, everywhere.">
      <ul class="flex flex-wrap items-start gap-x-10 gap-y-8">
        <li v-for="b in BUTTONS" :key="b.note">
          <button type="button" :class="b.cls" :disabled="b.disabled">{{ b.label }}</button>
          <p class="mt-2 text-meta text-iron/70">{{ b.note }}</p>
        </li>
        <li>
          <a href="#actions" class="inline-flex items-center gap-2 bg-avocado px-6 py-3.5 text-ui font-bold text-salt hover:bg-iron">
            Get the recipe at Diet Doctor
            <Icon name="heroicons:arrow-right-20-solid" class="size-5 shrink-0" />
          </a>
          <p class="mt-2 text-meta text-iron/70">Link out to a recipe's source</p>
        </li>
      </ul>

      <dl class="mt-12 grid gap-8 sm:grid-cols-3">
        <div>
          <dt class="text-meta text-iron/70">Text link</dt>
          <dd class="mt-2">Read the <a href="#actions" class="text-avocado underline underline-offset-4">full method</a> on the source site.</dd>
        </div>
        <div>
          <dt class="text-meta text-iron/70">Nav link</dt>
          <dd class="mt-1">
            <a href="#actions" class="-mx-2 inline-block px-2 py-2 text-ui font-semibold decoration-avocado decoration-[3px] underline-offset-[6px] hover:underline">Videos</a>
          </dd>
        </div>
        <div>
          <dt class="text-meta text-iron/70">Nav link, current page</dt>
          <dd class="mt-1">
            <a href="#actions" aria-current="page" class="-mx-2 inline-block px-2 py-2 text-ui font-semibold underline decoration-avocado decoration-[3px] underline-offset-[6px]">Recipes</a>
          </dd>
        </div>
      </dl>
    </ThemeSection>

    <ThemeSection id="fields" title="Form fields" note="The search box is the one big field. Everything else is a plain box with a Cast Iron border at 40%.">
      <SearchBox v-model="searchQuery" label="Search recipes, articles and videos" class="max-w-3xl" @submit="onSearch" />

      <div class="mt-12 grid max-w-3xl gap-6 sm:grid-cols-3">
        <label class="block">
          <span class="text-meta font-semibold">Food</span>
          <input type="text" placeholder="e.g. almond flour" class="mt-2 w-full border border-iron/40 bg-salt px-3 py-2.5 text-ui placeholder:text-iron/55">
        </label>
        <label class="block">
          <span class="text-meta font-semibold">Grams</span>
          <input type="number" value="120" class="mt-2 w-full border border-iron/40 bg-salt px-3 py-2.5 text-right text-ui tabular-nums">
        </label>
        <label class="block">
          <span class="text-meta font-semibold">Disabled</span>
          <input type="text" value="Not editable" disabled class="mt-2 w-full border border-iron/40 bg-salt px-3 py-2.5 text-ui disabled:bg-stone/40">
        </label>
      </div>
    </ThemeSection>

    <ThemeSection id="filters" title="Filters" note="Recipe filters are links, so every filtered page has its own address. The active one is filled with Cast Iron.">
      <FilterGroup label="Net carbs" :options="filterOptions" />
    </ThemeSection>

    <ThemeSection id="cards" title="Cards" note="Real recipes and videos from the database. Photos are square-cornered, with no shadows.">
      <p v-if="recipesError" class="border-l-4 border-chili pl-4">
        Recipes couldn't be loaded, so the recipe cards aren't shown. Reload the page to try again.
      </p>
      <template v-else-if="recipes?.length">
        <RecipeGrid :recipes="recipes.slice(0, 4)" heading-level="h3" />

        <div class="mt-16 bg-chili px-5 py-10 text-salt sm:px-8">
          <p class="text-meta font-semibold">On a Chili or Avocado band: <code>tone="inverse"</code></p>
          <ul class="mt-6 grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 lg:grid-cols-3">
            <li v-for="r in recipes.slice(0, 3)" :key="r.id">
              <RecipeCard :recipe="r" tone="inverse" />
            </li>
          </ul>
        </div>

        <h3 class="mt-16 text-h3 font-bold">Edge cases</h3>
        <ul class="mt-6 grid grid-cols-1 gap-x-6 gap-y-14 min-[480px]:grid-cols-2 xl:grid-cols-4">
          <li v-for="e in edgeCases" :key="e.recipe.id">
            <p class="mb-3 text-meta text-iron/70">{{ e.label }}</p>
            <RecipeCard :recipe="e.recipe" />
          </li>
        </ul>

        <div class="mt-16 max-w-md">
          <MealPicks :picks="picks" />
        </div>
      </template>

      <h3 class="mt-16 text-h3 font-bold">Videos</h3>
      <p v-if="videosError" class="mt-6 border-l-4 border-chili pl-4">
        Videos couldn't be loaded. Reload the page to try again.
      </p>
      <ul v-else class="mt-6 grid grid-cols-1 gap-x-6 gap-y-14 md:grid-cols-2">
        <li v-for="v in videos" :key="v.id">
          <VideoCard :video="v" />
        </li>
      </ul>
    </ThemeSection>

    <ThemeSection id="furniture" title="Page furniture" note="The header and footer on this page are the real ones. Scroll down to see the header bar slide in.">
      <SiteBreadcrumbs :items="crumbs" />
      <div class="mt-10">
        <PageIntro title="Takeout, made keto" dek="Chinese, Italian and Mexican favourites, rebuilt with net carbs you can live with." />
        <p class="mt-3 text-meta text-iron/70"><code>PageIntro</code>: page title and one-line description</p>
      </div>
    </ThemeSection>

    <ThemeSection id="icons" title="Icons" note="Heroicons, solid set, bundled with the site. Add new ones from the same set.">
      <ul class="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
        <li v-for="i in ICONS" :key="i.name">
          <Icon :name="i.name" class="size-8" />
          <p class="mt-2 font-semibold">{{ i.use }}</p>
          <p class="text-meta text-iron/70"><code>{{ i.name.replace('heroicons:', '') }}</code></p>
        </li>
      </ul>
    </ThemeSection>

    <ThemeSection id="layout" title="Layout and motion" note="Text is left-aligned. Motion only answers something the reader did, apart from the cover headline.">
      <dl class="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        <div>
          <dt class="text-meta text-iron/70">Page width</dt>
          <dd class="mt-1"><code>max-w-page</code>, 1280px</dd>
        </div>
        <div>
          <dt class="text-meta text-iron/70">Reading width</dt>
          <dd class="mt-1"><code>max-w-measure</code>, 68 characters</dd>
        </div>
        <div>
          <dt class="text-meta text-iron/70">Side margins</dt>
          <dd class="mt-1">20px on phones, 32px from 640px</dd>
        </div>
        <div>
          <dt class="text-meta text-iron/70">Breakpoints</dt>
          <dd class="mt-1">640, 768, 1024 and 1280px. Works down to 360px</dd>
        </div>
      </dl>

      <h3 class="mt-12 text-h3 font-bold">Motion</h3>
      <ul class="mt-4 max-w-prose list-disc space-y-2 pl-5">
        <li>The cover headline settles into place once when the home page loads.</li>
        <li>The header bar slides down when the masthead scrolls out of view.</li>
        <li>The menu and search panel drop down when opened.</li>
      </ul>
      <p class="mt-4 max-w-prose text-iron/70">All three are switched off when the reader's device is set to reduce motion.</p>

      <div class="mt-10 border-t border-stone pt-8">
        <p :key="replays" class="animate-cover-in text-[2.5rem] leading-[1.05] font-extrabold tracking-[-0.015em] font-display sm:text-[3.75rem]">
          Burrito bowls without the rice
        </p>
        <button type="button" class="mt-6 border border-iron px-4 py-2.5 text-ui font-semibold hover:bg-iron hover:text-salt" @click="replays++">
          Replay the headline
        </button>
      </div>
    </ThemeSection>
  </div>
</template>
