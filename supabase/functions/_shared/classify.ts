/**
 * Meal type and cuisine for a recipe or video, from the site's own category fields where it has
 * them and from keywords in the title otherwise (PLAN.md §6.1 step 3). A savoury dish with no
 * meal keyword counts as dinner; breads, sauces and drinks get no meal at all.
 *
 * Takeout cuisines (Chinese, Italian, Mexican) are matched on the title first: sites often tag a
 * taco bowl as "American", and these three drive the cover and the Takeout column.
 */
import type { Enums } from './database.types.ts'

export type MealType = Enums<'meal_type'>
export type Cuisine = Enums<'cuisine'>

const words = (list: string) => new RegExp(`\\b(?:${list})\\b`, 'i')

const TAKEOUT: [Cuisine, RegExp][] = [
  ['chinese', words('fried rice|lo mein|chow mein|kung pao|egg rolls?|orange chicken|general tso\'?s?|sesame chicken|mongolian beef|szechuan|sichuan|dumplings?|wontons?|chinese|sweet and sour|moo shu|hot and sour|beef and broccoli|cashew chicken|char siu|pot ?stickers?|egg foo young|bang bang')],
  ['mexican', words('tacos?|enchiladas?|burritos?|quesadillas?|fajitas?|carnitas|barbacoa|chipotle|guacamole|guac|salsa|tortillas?|nachos|chimichangas?|mexican|pozole|chile relleno|chiles rellenos|elote|churros?|tamales?|carne asada|al pastor|taquitos?|tostadas?|queso|chorizo|tex-mex|mole')],
  ['italian', words('pizzas?|pasta|alfredo|lasagnas?|lasagne|carbonara|spaghetti|fettuccine|ravioli|gnocchi|risotto|parmigiana|chicken parm|marinara|bolognese|tiramisu|panna cotta|italian|caprese|calzones?|stromboli|pesto|zuppa toscana|cannoli|bruschetta|piccata|marsala|cacciatore|ziti|manicotti|focaccia|garlic knots|meatballs marinara|tuscan|antipasto|minestrone|arancini|affogato|biscotti')],
]

const OTHER: [Cuisine, RegExp][] = [
  ['asian', words('thai|korean|japanese|vietnamese|indian|curry|teriyaki|sushi|ramen|pho|pad thai|bibimbap|bulgogi|tikka|masala|satay|filipino|adobo|asian|stir[ -]fry|katsu|tandoori|butter chicken|gochujang|miso|laksa|larb|keema|biryani|dal|naan')],
  ['mediterranean', words('greek|mediterranean|gyros?|tzatziki|hummus|falafel|shawarma|moussaka|souvlaki|spanakopita|tabbouleh|middle eastern|turkish|kebabs?|shakshuka|feta|halloumi|za\'atar|lebanese|moroccan')],
  ['american', words('burgers?|bbq|barbecue|meatloaf|mac and cheese|buffalo|cheesesteak|biscuits|pot roast|cornbread|sloppy joes?|coleslaw|pancakes?|chocolate chip|brownies?|cheesecake|casserole|chili|cobbler|jambalaya|gumbo|cajun|southern|pulled pork|corn dogs?|clam chowder|philly')],
]

const CUISINE_FIELD: Record<string, Cuisine> = {
  chinese: 'chinese', italian: 'italian', mexican: 'mexican', 'tex-mex': 'mexican',
  american: 'american', southern: 'american', cajun: 'american',
  mediterranean: 'mediterranean', greek: 'mediterranean', 'middle eastern': 'mediterranean', turkish: 'mediterranean', lebanese: 'mediterranean',
  asian: 'asian', thai: 'asian', korean: 'asian', japanese: 'asian', indian: 'asian', vietnamese: 'asian', filipino: 'asian',
}

export function classifyCuisine(cuisineFields: string[], title: string): Cuisine {
  for (const [cuisine, re] of TAKEOUT) if (re.test(title)) return cuisine
  for (const field of cuisineFields) {
    const c = CUISINE_FIELD[field.toLowerCase().trim()]
    if (c) return c
  }
  for (const [cuisine, re] of OTHER) if (re.test(title)) return cuisine
  return 'other'
}

const MEAL_FIELD: [RegExp, MealType][] = [
  [/breakfast|brunch/i, 'breakfast'],
  [/lunch|soup|salad|sandwich/i, 'lunch'],
  [/dinner|main|entr[ée]e|side/i, 'dinner'],
  [/snack|appeti[sz]er|starter|finger food|party food|dip/i, 'snack'],
  [/dessert|baking|sweet|cookie|cake|candy|treat/i, 'dessert'],
]

const MEAL_TITLE: [MealType, RegExp][] = [
  ['dessert', words('cookies?|cakes?|cupcakes?|brownies?|blondies?|cheesecakes?|mousse|ice cream|fudge|pies?|tiramisu|desserts?|truffles?|pudding|custard|panna cotta|cobbler|crumble|frosting|caramel|chocolate bark|candy|candies|macaroons?|donuts?|doughnuts?|churros?|cannoli|fat bombs?')],
  ['breakfast', words('breakfast|pancakes?|waffles?|omelett?es?|frittatas?|egg muffins?|egg cups?|granola|porridge|oatmeal|smoothies?|chaffles?|crepes?|french toast|shakshuka|bagels?|scrambled|hash browns?|quiche|eggs benedict|muffins?|cinnamon rolls?')],
  ['snack', words('snacks?|chips|crackers|crisps|dips?|bites|jerky|popcorn|nuts|deviled eggs|poppers|pretzels?|appeti[sz]ers?|wings|guacamole|salsa|hummus|pickles')],
  ['lunch', words('salads?|soups?|wraps?|sandwich(?:es)?|lettuce wraps|chowder|bisque|stews?|bowls?|tacos?|burgers?')],
]

// Breads, sauces and drinks you make to use in something else: no meal of their own. Checked
// after MEAL_TITLE, so "breakfast rolls" stays breakfast; "egg rolls" are a dish, not bread.
const NO_MEAL = words('breads?|loaf|loaves|buns?|(?<!egg )rolls?|tortillas?|naan|focaccia|biscuits?|flour|sauces?|dressings?|seasonings?|spice blends?|syrups?|milk|creamer|coffee|lattes?|mayo|mayonnaise|ketchup|condiments?|gravy|jams?')

export function classifyMeals(categoryFields: string[], title: string): MealType[] {
  const fromFields = new Set<MealType>()
  for (const field of categoryFields) {
    for (const [re, meal] of MEAL_FIELD) if (re.test(field)) fromFields.add(meal)
  }
  if (fromFields.size > 0) return [...fromFields]

  for (const [meal, re] of MEAL_TITLE) {
    if (re.test(title)) return meal === 'lunch' ? ['lunch', 'dinner'] : [meal]
  }
  if (NO_MEAL.test(title)) return []
  return ['dinner']
}

const DISH = words('recipes?|how to make|bread|rolls?|buns?|bagels?|muffins?|crusts?|dough|cabbage|casserole|chicken|beef|pork|steak|salmon|shrimp|fish|eggs?|cheese|sauces?|syrup|bars?|cinnamon rolls?|noodles|rice|chaffles?|cauliflower|zucchini|broccoli|bacon|sausage|meatballs?|meatloaf|wings|ribs|brisket|lamb|turkey|tuna|avocado|mushrooms?|spinach|ice cream|fudge|cookies?|cake|pie|brownies?|gummies|candy|cheesecake|smoothie|latte|coffee|soup|salad|stew|chili|curry|stir[ -]fry|skillet|sheet pan|air fryer|slow cooker|instant pot|crock ?pot|one pan|meal prep|dinner|lunch|breakfast|snacks?|dessert')

const NOT_A_RECIPE = words('vlog|q ?& ?a|haul|grocery|what i eat|weight loss|lose weight|los[et] \\d+ ?(?:lbs?|pounds|kg)|day of eating|homestead|chicken coop|garden tour|where have they gone|journey|story ?time|reacts?|reaction|update|announcement|live ?stream|podcast|giveaway|signed|book tour|#shorts|family|week in|day in the life|before and after|why we|we quit|we stopped|never went back|mukbang|sweeteners?|aftertaste|supplements?|tier list|ranking|unboxing|my honest|doctor|science|myths?|mistakes|what we eat|eat in a day|stop buying|brands to avoid|lose fat|burn fat|fat loss|butcher|my experience')

/**
 * True when a video title names a dish, rather than being a vlog, product promo, Q&A or
 * weight-loss story. "Keto" alone isn't enough: almost everything on a keto channel says keto.
 */
export function isRecipeVideo(title: string): boolean {
  if (NOT_A_RECIPE.test(title)) return false
  if (DISH.test(title) || classifyCuisine([], title) !== 'other') return true
  return MEAL_TITLE.some(([, re]) => re.test(title))
}
