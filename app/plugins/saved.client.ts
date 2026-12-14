import { SAVED_STORAGE_KEY } from '#shared/utils/saved'

/**
 * Load the reader's saved recipes from localStorage once the page has fully hydrated, and keep
 * tabs in step: saving in one tab updates the bookmarks in the others.
 * Not app:mounted: async pages can still be hydrating then, and a filled bookmark would not match
 * the server HTML. onNuxtReady waits until hydration is done.
 */
export default defineNuxtPlugin(() => {
  const saved = useSavedRecipes()

  onNuxtReady(() => {
    saved.load()
    window.addEventListener('storage', (e) => {
      if (e.key === SAVED_STORAGE_KEY || e.key === null) saved.load()
    })
  })
})
