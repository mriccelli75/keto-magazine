import { InferSeoMetaPlugin } from '@unhead/vue/plugins'

// Link previews (og:title, og:description) follow each page's title and description,
// so pages only set those once. The site name is left off the preview title.
export default defineNuxtPlugin(() => {
  injectHead().use(InferSeoMetaPlugin({ ogTitle: title => (title ?? 'Keto Mag').replace(/ \| Keto Mag$/, '') }))
})
