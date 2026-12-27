import assert, { deepStrictEqual as assertEquals } from 'node:assert/strict'
import { netCarbs, parseGrams, parseIsoDuration, parseRecipe, tidyTitle } from './jsonld.ts'
import { classifyCuisine, classifyMeals, isRecipeVideo } from './classify.ts'
import { summarize, formatDuration } from './summary.ts'
import { looksLikeRecipeUrl, normalizeUrl, slugify, uniqueSlug } from './urls.ts'
import { isAllowed, parseRobots } from './robots.ts'

const page = (ld: unknown) =>
  `<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body></body></html>`

Deno.test('parseRecipe reads a Recipe inside @graph and ignores the recipe text', () => {
  const meta = parseRecipe(page({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: 'Not this' },
      {
        '@type': ['Recipe'],
        name: 'Keto Chicken Enchiladas &amp; Salsa',
        author: [{ '@type': 'Person', name: 'Jane Cook' }],
        image: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
        aggregateRating: { ratingValue: '4.85', ratingCount: '214' },
        nutrition: { carbohydrateContent: '9 g', fiberContent: '4.5 g' },
        totalTime: 'PT1H5M',
        recipeCategory: 'Main Course, Dinner',
        recipeCuisine: ['Mexican'],
        datePublished: '2021-03-04T10:00:00+00:00',
        recipeIngredient: ['secret ingredient'],
        recipeInstructions: [{ text: 'secret method' }],
      },
    ],
  }))
  assert(meta)
  assertEquals(meta.title, 'Keto Chicken Enchiladas & Salsa')
  assertEquals(meta.author, 'Jane Cook')
  assertEquals(meta.imageUrl, 'https://example.com/a.jpg')
  assertEquals(meta.rating, 4.85)
  assertEquals(meta.reviewCount, 214)
  assertEquals(meta.totalTimeMin, 65)
  assertEquals(meta.categories, ['Main Course', 'Dinner'])
  assertEquals(meta.cuisines, ['Mexican'])
  assertEquals(meta.publishedAt, '2021-03-04T10:00:00.000Z')
  assertEquals(netCarbs(meta, false), 4.5)
  assertEquals(netCarbs(meta, true), 9)
  assert(!JSON.stringify(meta).includes('secret'))
})

Deno.test('parseRecipe returns null for pages without a Recipe, and survives bad JSON', () => {
  assertEquals(parseRecipe('<script type="application/ld+json">{oops</script>'), null)
  assertEquals(parseRecipe(page({ '@type': 'Article', name: 'Ten keto tips' })), null)
})

Deno.test('parseRecipe drops ratings without a count and non-https images', () => {
  const meta = parseRecipe(page({ '@type': 'Recipe', name: 'X', aggregateRating: { ratingValue: 5 }, image: 'http://x/y.jpg' }))
  assert(meta)
  assertEquals(meta.rating, null)
  assertEquals(meta.reviewCount, 0)
  assertEquals(meta.imageUrl, null)
})

Deno.test('number parsing', () => {
  assertEquals(parseGrams('12.5 grams'), 12.5)
  assertEquals(parseGrams('3,2 g'), 3.2)
  assertEquals(parseGrams(undefined), null)
  assertEquals(parseIsoDuration('PT45M'), 45)
  assertEquals(parseIsoDuration('P0DT2H'), 120)
  assertEquals(parseIsoDuration('PT0M'), null)
  assertEquals(parseIsoDuration('soon'), null)
  assertEquals(tidyTitle('KETO PIZZA CRUST'), 'Keto pizza crust')
  assertEquals(tidyTitle('Keto Pizza Crust'), 'Keto Pizza Crust')
})

Deno.test('cuisine: Takeout keywords in the title beat a generic cuisine field', () => {
  assertEquals(classifyCuisine(['American'], 'Keto Taco Salad'), 'mexican')
  assertEquals(classifyCuisine([], 'Cauliflower Fried Rice'), 'chinese')
  assertEquals(classifyCuisine([], 'Low Carb Fettuccine Alfredo'), 'italian')
  assertEquals(classifyCuisine(['Thai'], 'Coconut Soup'), 'asian')
  assertEquals(classifyCuisine([], 'Greek Chicken Bowls'), 'mediterranean')
  assertEquals(classifyCuisine([], 'Keto Bread'), 'other')
})

Deno.test('meals: category fields first, then title keywords', () => {
  assertEquals(classifyMeals(['Breakfast'], 'Anything'), ['breakfast'])
  assertEquals(classifyMeals(['Main Course'], 'Anything'), ['dinner'])
  assertEquals(classifyMeals([], 'Keto Chocolate Chip Cookies'), ['dessert'])
  assertEquals(classifyMeals([], 'Fluffy Keto Pancakes'), ['breakfast'])
  assertEquals(classifyMeals([], 'Egg Roll in a Bowl'), ['lunch', 'dinner'])
  assertEquals(classifyMeals([], 'Garlic Butter Steak'), ['dinner'])
  assertEquals(classifyMeals([], 'Keto 5 Minute LOAF Bread!!!'), [])
  assertEquals(classifyMeals([], 'These High Protein Keto Sauces Are a GAME-CHANGER!'), [])
  assertEquals(classifyMeals([], 'Keto Milk Recipe: Rich, Creamy & Perfect for Coffee'), [])
  assertEquals(classifyMeals([], 'Crispy Keto Egg Rolls'), ['dinner'])
  assertEquals(classifyMeals([], 'Keto Breakfast Rolls'), ['breakfast'])
  assertEquals(classifyMeals([], 'Chocolate Muffins'), ['breakfast'])
  assertEquals(classifyMeals([], 'Ooey-gooey Keto Cinnamon Rolls!'), ['breakfast'])
  assertEquals(classifyMeals([], 'ZERO CARB CRUST PIZZA'), ['dinner'])
})

Deno.test('isRecipeVideo keeps dishes and drops vlogs', () => {
  assert(isRecipeVideo('5 Ingredient Keto Chicken Alfredo'))
  assert(isRecipeVideo('The BEST Carnitas'))
  assert(!isRecipeVideo('Family Vlog: our week in Florida'))
  assert(!isRecipeVideo('Why We Quit Keto'))
  assert(isRecipeVideo('Keto Dinner ROLLS!!!'))
  assert(isRecipeVideo('Panda Express Chow Mein I Keto I High Protein'))
  // Real titles from the seeded channels that aren't recipes
  assert(!isRecipeVideo('The real reason we never went back to keto...'))
  assert(!isRecipeVideo('She Lost 50lbs Eating Pizza!'))
  assert(!isRecipeVideo('The 3 Ingredient Snack I Ate Everyday to Lose 100lbs'))
  assert(!isRecipeVideo('Building Our Homestead - Step 1: Chicken Coop'))
  assert(!isRecipeVideo('Our Favorite Keto Dinner Ideas in 2022 | Day of Eating'))
  assert(!isRecipeVideo('Quick Snacks Will Help You Lose Weight!'))
  assert(!isRecipeVideo('Mayra Low Carb Love | Signed Copy | Casserole Demo'))
  assert(!isRecipeVideo('FINALLY! No More Keto Aftertaste!!!'))
  assert(!isRecipeVideo('Is Tagatose the BEST Keto Sweetener? My Honest Test!'))
  assert(!isRecipeVideo('Victoria’s Keto Flour Bakes Like REAL Flour! | Dare to Dream'))
  // Titles that got past the filter when we widened the search (December 2026)
  assert(!isRecipeVideo('What We Eat In a Day | Should You Give Out Candy on Halloween?'))
  assert(!isRecipeVideo('5 Tortillas To Stop Buying Now!'))
  assert(!isRecipeVideo('THE SOUP THAT HELPS YOU LOSE FAT! 👀'))
  assert(!isRecipeVideo('Let’s butcher and eat this chicken'))
  assert(!isRecipeVideo('Lions Mane Mushroom and my epilepsy "my experience"'))
  // ...while real recipes from the same run still pass
  assert(isRecipeVideo('About That "NEW" FATHEAD Dough 🍕 An "Accidental Discovery” in 2025?'))
  assert(isRecipeVideo('I FINALLY Made This VIRAL KETO PIZZA! 🥦🍕 Broccoli Crust Pizza'))
  assert(isRecipeVideo('Soft & Flexible Almond Flour Tortillas 🌮 Keto & Gluten-Free'))
  assert(isRecipeVideo('Keto Southern Biscuits! EASY! Plus, Sausage, Egg and Cheese Biscuits!'))
})

Deno.test('summaries are built from metadata', () => {
  assertEquals(
    summarize({ meals: ['dinner'], cuisine: 'italian', totalTimeMin: 95, rating: 4.84, reviewCount: 1203, sourceName: 'Low Carb Yum' }),
    'An Italian-style keto dinner, ready in 1 hour 35 minutes. Rated 4.8 out of 5 from 1,203 reviews at Low Carb Yum.',
  )
  assertEquals(
    summarize({ meals: ['lunch', 'dinner'], cuisine: 'other', totalTimeMin: null, rating: 5, reviewCount: 2, sourceName: 'Ruled.me' }),
    'A keto lunch or dinner. From Ruled.me.',
  )
  assertEquals(formatDuration(120), '2 hours')
})

Deno.test('URL filtering', () => {
  assertEquals(normalizeUrl('HTTPS://LowCarbYum.com/keto-taco/?utm=x#top'), 'https://lowcarbyum.com/keto-taco')
  assertEquals(normalizeUrl('javascript:alert(1)'), null)
  const base = 'https://www.dietdoctor.com'
  assert(looksLikeRecipeUrl('https://www.dietdoctor.com/recipes/keto-tiramisu', base))
  assert(looksLikeRecipeUrl('https://dietdoctor.com/keto-pizza', base))
  assert(!looksLikeRecipeUrl('https://www.dietdoctor.com/low-carb/keto/recipes', base))
  assert(!looksLikeRecipeUrl('https://evil.com/keto-pizza', base))
  assert(!looksLikeRecipeUrl('https://www.dietdoctor.com/30-easy-keto-dinners', base))
  assert(!looksLikeRecipeUrl('https://www.dietdoctor.com/keto-dinner-recipes', base))
  assert(!looksLikeRecipeUrl('https://www.dietdoctor.com/category/desserts', base))
  assert(!looksLikeRecipeUrl('https://www.dietdoctor.com/guide.pdf', base))
})

Deno.test('slugs', () => {
  assertEquals(slugify('Crème Brûlée & Berries'), 'creme-brulee-and-berries')
  assertEquals(slugify("General Tso's Chicken!"), 'general-tsos-chicken')
  assertEquals(uniqueSlug('taco', new Set(['taco', 'taco-2'])), 'taco-3')
})

Deno.test('robots.txt', () => {
  const robots = parseRobots([
    'User-agent: GPTBot', 'Disallow: /',
    '', 'User-agent: *', 'Disallow: /wp-admin/', 'Allow: /wp-admin/admin-ajax.php',
    'Disallow: */comment-page*', 'Disallow: /*.pdf$',
  ].join('\n'))
  assert(isAllowed(robots, 'https://x.com/keto-pizza'))
  assert(!isAllowed(robots, 'https://x.com/wp-admin/options'))
  assert(isAllowed(robots, 'https://x.com/wp-admin/admin-ajax.php'))
  assert(!isAllowed(robots, 'https://x.com/keto-pizza/comment-page-2'))
  assert(!isAllowed(robots, 'https://x.com/guide.pdf'))
  assert(isAllowed(robots, 'https://x.com/guide.pdf?x=1'))

  const blocksFirecrawl = parseRobots('User-agent: FirecrawlAgent\nDisallow: /\n\nUser-agent: *\nDisallow:')
  assert(!isAllowed(blocksFirecrawl, 'https://x.com/anything'))
})
