/**
 * Admin data access: thin wrappers over /api/admin/*. Every call is checked on the server
 * (requireAdmin), so these only shape requests and errors for the pages.
 */

export interface AdminProblem {
  message: string
  fields: Record<string, string>
}

/** A readable message, plus per-field messages when the server sent them (422/409). */
export function adminProblem(err: unknown): AdminProblem {
  const e = err as { statusCode?: number, statusMessage?: string, data?: { statusMessage?: string, data?: { errors?: Record<string, string> } } }
  const fields = e.data?.data?.errors ?? {}
  const message = e.data?.statusMessage ?? e.statusMessage ?? 'Something went wrong. Try again.'
  return { message: e.statusCode === 401 ? 'Your sign-in has expired. Sign in again.' : message, fields }
}

export function useAdminMe() {
  return useFetch('/api/admin/me', { key: 'admin:me', server: false })
}

export function useAdminHealth() {
  return useFetch('/api/admin/health', { key: 'admin:health', server: false })
}

export function useAdminCover() {
  return useFetch('/api/admin/cover', { key: 'admin:cover', server: false })
}

export function useAdminArticles() {
  return useFetch('/api/admin/articles', { key: 'admin:articles', server: false })
}

export function useAdminCollections() {
  return useFetch('/api/admin/collections', { key: 'admin:collections', server: false })
}

export function useAdminRecipes(q: Ref<string>) {
  return useFetch('/api/admin/recipes', { key: 'admin:recipes', query: { q: refDebounced(q, 300) }, server: false })
}

export function useAdminVideos(q: Ref<string>) {
  return useFetch('/api/admin/videos', { key: 'admin:videos', query: { q: refDebounced(q, 300) }, server: false })
}

export const adminApi = {
  getArticle: (id: string) => $fetch(`/api/admin/articles/${id}`),
  createArticle: (body: object) => $fetch('/api/admin/articles', { method: 'POST', body }),
  saveArticle: (id: string, body: object) => $fetch(`/api/admin/articles/${id}`, { method: 'PUT', body }),
  deleteArticle: (id: string) => $fetch(`/api/admin/articles/${id}`, { method: 'DELETE' }),
  uploadImage: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return $fetch<{ url: string }>('/api/admin/uploads', { method: 'POST', body: form })
  },
  getCollection: (id: string) => $fetch(`/api/admin/collections/${id}`),
  createCollection: (body: object) => $fetch('/api/admin/collections', { method: 'POST', body }),
  saveCollection: (id: string, body: object) => $fetch(`/api/admin/collections/${id}`, { method: 'PUT', body }),
  deleteCollection: (id: string) => $fetch(`/api/admin/collections/${id}`, { method: 'DELETE' }),
  searchRecipes: (q: string) => $fetch('/api/admin/recipes', { query: { q } }),
  setRecipeHidden: (id: string, hidden: boolean) => $fetch(`/api/admin/recipes/${id}`, { method: 'PATCH', body: { hidden } }),
  setVideoHidden: (id: string, hidden: boolean) => $fetch(`/api/admin/videos/${id}`, { method: 'PATCH', body: { hidden } }),
  pinCover: (recipeId: string) => $fetch('/api/admin/cover', { method: 'POST', body: { recipeId } }),
  unpinCover: () => $fetch('/api/admin/cover', { method: 'DELETE' }),
}
